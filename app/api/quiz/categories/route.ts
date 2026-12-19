import { NextResponse } from 'next/server';
import { listQuizCategories } from '@/lib/quiz-catalog';

export function GET() {
  return NextResponse.json({ data: listQuizCategories() });
}
