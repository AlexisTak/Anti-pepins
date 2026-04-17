import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  try {
    // Rate limit
    await checkRateLimit(getClientIp(req), {
      max: 50,
      windowMs: 60 * 1000,
    });

    const supabase = createServerSupabaseClient();

    // Get user session
    const { data: { user } } = await supabase.auth.getUser();
    const userId = user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized - user session required" },
        { status: 401 }
      );
    }

    // Fetch user's results
    const { data, error } = await supabase
      .from("quiz_results")
      .select(
        `
        *,
        quiz:quizzes(
          id,
          title,
          category:quiz_categories(name)
        )
      `
      )
      .eq("user_id", userId)
      .order("completed_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/quiz/results:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch results",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
