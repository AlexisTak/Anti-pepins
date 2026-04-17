import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const submitQuizSchema = z.object({
  answers: z.record(z.string(), z.string()), // question_id -> answer_id
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Rate limit
    await checkRateLimit(getClientIp(req), {
      max: 50,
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
    const validated = submitQuizSchema.parse(body);

    const supabase = createServerSupabaseClient();

    // Get quiz
    const { data: quiz, error: quizError } = await supabase
      .from("quizzes")
      .select(
        `
        id,
        questions_count,
        questions:quiz_questions(
          id,
          question_order,
          answers:quiz_answers(id, is_correct)
        )
      `
      )
      .eq("id", id)
      .single();

    if (quizError) throw quizError;
    if (!quiz) {
      return NextResponse.json(
        { error: "Quiz not found" },
        { status: 404 }
      );
    }

    // Calculate score
    let correctAnswers = 0;
    for (const question of quiz.questions) {
      const userAnswerId = validated.answers[question.id];
      if (userAnswerId) {
        const correctAnswer = question.answers.find((a: any) => a.is_correct);
        if (correctAnswer && correctAnswer.id === userAnswerId) {
          correctAnswers++;
        }
      }
    }

    const score = Math.round(
      (correctAnswers / (quiz.questions_count ?? quiz.questions.length)) * 100
    );

    // Get user session
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id;

    // Save result
    const totalQuestions = quiz.questions_count ?? quiz.questions.length;
    const { data: result, error: resultError } = await supabase
      .from("quiz_results")
      .insert({
        user_id: userId || null,
        quiz_id: id,
        score,
        total_questions: totalQuestions,
        correct_answers: correctAnswers,
      })
      .select()
      .single();

    if (resultError) throw resultError;

    return NextResponse.json({
      success: true,
      result: {
        ...result,
        percentage: score,
      },
    });
  } catch (error) {
    console.error("POST /api/quiz/[id]/submit:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to submit quiz",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
