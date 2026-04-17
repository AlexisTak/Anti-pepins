import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isAdminRequest } from "@/lib/supabase/auth";

const addQuestionSchema = z.object({
  question_text: z.string().min(1),
  explanation: z.string().optional(),
  question_order: z.number().int().min(1).max(10),
  answers: z.array(
    z.object({
      answer_text: z.string().min(1),
      is_correct: z.boolean(),
      answer_order: z.number().int().min(1).max(4),
    })
  ).min(4).max(4),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check admin access
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized - admin access required" },
        { status: 403 }
      );
    }

    // Rate limit
    await checkRateLimit(getClientIp(req), {
      max: 20,
      windowMs: 60 * 1000,
    });

    const contentType = req.headers.get("content-type");
    if (!contentType?.includes("application/json")) {
      return NextResponse.json(
        { error: "Content-Type must be application/json" },
        { status: 400 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const validated = addQuestionSchema.parse(body);

    const supabase = createServerSupabaseClient();

    // Create question
    const { data: questionData, error: questionError } = await supabase
      .from("quiz_questions")
      .insert({
        quiz_id: id,
        question_text: validated.question_text,
        explanation: validated.explanation,
        question_order: validated.question_order,
      })
      .select()
      .single();

    if (questionError) throw questionError;

    // Create answers
    const answersData = validated.answers.map((answer) => ({
      question_id: questionData.id,
      answer_text: answer.answer_text,
      is_correct: answer.is_correct,
      answer_order: answer.answer_order,
    }));

    const { data: answers, error: answersError } = await supabase
      .from("quiz_answers")
      .insert(answersData)
      .select();

    if (answersError) throw answersError;

    return NextResponse.json(
      { data: { ...questionData, answers } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/quiz/[id]/questions:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to add question",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
