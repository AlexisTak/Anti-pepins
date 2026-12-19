'use client';

import { useParams } from 'next/navigation';
import QuizGameClient from './QuizGameClient';

export default function QuizGamePage() {
  const params = useParams();
  const quizId = params.id as string;

  return <QuizGameClient key={quizId} quizId={quizId} />;
}
