import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isAdminRequest } from "@/lib/supabase/auth";

const updateQuizSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  category_id: z.string().uuid().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await checkRateLimit(getClientIp(req), {
      max: 100,
      windowMs: 60 * 1000,
    });

    const { id } = await params;

    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from("quizzes")
      .select(
        `
        *,
        category:quiz_categories(*),
        questions:quiz_questions(
          *,
          answers:quiz_answers(*)
        )
      `
      )
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!data) {
      return NextResponse.json(
        { error: "Quiz not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/quiz/[id]:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch quiz",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
      max: 10,
      windowMs: 60 * 1000,
    });

    const { id } = await params;

    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from("quizzes").delete().eq("id", id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/quiz/[id]:", error);
    return NextResponse.json(
      {
        error: "Failed to delete quiz",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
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
      max: 10,
      windowMs: 60 * 1000,
    });

    const { id } = await params;
    const body = await req.json();
    const validatedData = updateQuizSchema.parse(body);

    const supabase = createServerSupabaseClient();

    const { data, error } = await supabase
      .from("quizzes")
      .update(validatedData)
      .eq("id", id)
      .select(
        `
        *,
        category:quiz_categories(*),
        questions:quiz_questions(
          *,
          answers:quiz_answers(*)
        )
      `
      )
      .single();

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error) {
    console.error("PATCH /api/quiz/[id]:", error);
    return NextResponse.json(
      {
        error: "Failed to update quiz",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
