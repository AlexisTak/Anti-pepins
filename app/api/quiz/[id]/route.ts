import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const supabase = createServerSupabaseClient();

    const { data, error } = await supabase
      .from('quizzes')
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
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: 'Quiz introuvable.' }, { status: 404 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('GET /api/quiz/[id]:', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
