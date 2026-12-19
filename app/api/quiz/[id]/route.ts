import { NextResponse } from 'next/server';
import { getPublicQuiz } from '@/lib/quiz-catalog';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, { params }: RouteParams) {
  const { id } = await params;
  const data = getPublicQuiz(id);
  return data
    ? NextResponse.json({ data })
    : NextResponse.json({ error: 'Quiz introuvable.' }, { status: 404 });
}
