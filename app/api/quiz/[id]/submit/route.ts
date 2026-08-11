import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const submitSchema = z.object({
  answers: z.record(z.string(), z.string()),
});

export async function POST(req: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    const contentType = req.headers.get('content-type');
    if (!contentType?.includes('application/json')) {
      return NextResponse.json({ error: 'Content-Type invalide. JSON requis.' }, { status: 415 });
    }

    const body = await req.json();
    const { answers } = submitSchema.parse(body);

    const supabase = createServerSupabaseClient();

    const { data: questions, error: questionsError } = await supabase
      .from('quiz_questions')
      .select('id, answers:quiz_answers(id, is_correct)')
      .eq('quiz_id', id);

    if (questionsError) throw questionsError;
    if (!questions || questions.length === 0) {
      return NextResponse.json({ error: 'Quiz introuvable.' }, { status: 404 });
    }

    const totalQuestions = questions.length;
    let correctAnswers = 0;

    for (const question of questions) {
      const submittedAnswerId = answers[question.id];
      if (!submittedAnswerId) continue;
      const correctAnswer = question.answers?.find((a) => a.is_correct);
      if (correctAnswer && correctAnswer.id === submittedAnswerId) {
        correctAnswers += 1;
      }
    }

    const score = Math.round((correctAnswers / totalQuestions) * 100);

    const { data: result, error: insertError } = await supabase
      .from('quiz_results')
      .insert({
        quiz_id: id,
        user_id: null,
        score,
        total_questions: totalQuestions,
        correct_answers: correctAnswers,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({ result });
  } catch (error) {
    console.error('POST /api/quiz/[id]/submit:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Données invalides.', details: error.issues }, { status: 400 });
    }

    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
