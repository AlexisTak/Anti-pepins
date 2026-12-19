import { NextResponse } from 'next/server';
import { listPublicQuizzes } from '@/lib/quiz-catalog';

export function GET() {
  return NextResponse.json({ data: listPublicQuizzes() });
}
