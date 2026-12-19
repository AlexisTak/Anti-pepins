import type { QuizResult } from '@/types';

export interface PublicQuizQuestion {
  readonly id: string;
  readonly question_text: string;
  readonly question_order: number;
  readonly answers: readonly { readonly id: string; readonly answer_text: string }[];
}

export interface PublicQuiz {
  readonly id: string;
  readonly title: string;
  readonly questions: readonly PublicQuizQuestion[];
}

export interface QuizCorrection {
  readonly questionId: string;
  readonly selectedAnswerText: string | null;
  readonly correctAnswerText: string | null;
  readonly explanation: string | null;
  readonly isCorrect: boolean;
}

export interface QuizCompletion {
  readonly result: QuizResult;
  readonly corrections: readonly QuizCorrection[];
}
