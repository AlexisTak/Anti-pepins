import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isAdminRequest } from "@/lib/supabase/auth";
import type { Quiz } from "@/types";

const createQuizSchema = z.object({
  category_id: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const rl = await checkRateLimit(getClientIp(req), {
      max: 100,
      windowMs: 60 * 1000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) } },
      );
    }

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
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/quiz:", error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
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
    const rl2 = await checkRateLimit(getClientIp(req), {
      max: 10,
      windowMs: 60 * 1000,
    });
    if (!rl2.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl2.resetAt - Date.now()) / 1000)) } },
      );
    }

    const contentType = req.headers.get("content-type");
    if (!contentType?.includes("application/json")) {
      return NextResponse.json(
        { error: "Content-Type must be application/json" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const validated = createQuizSchema.parse(body);

    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from("quizzes")
      .insert({
        category_id: validated.category_id,
        title: validated.title,
        description: validated.description,
        difficulty: validated.difficulty || "beginner",
        questions_count: 10,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error("POST /api/quiz:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
