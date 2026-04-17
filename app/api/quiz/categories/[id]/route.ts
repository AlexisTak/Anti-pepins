import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isAdminRequest } from "@/lib/supabase/auth";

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
    const { error } = await supabase
      .from("quiz_categories")
      .delete()
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/quiz/categories/[id]:", error);
    return NextResponse.json(
      {
        error: "Failed to delete category",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
