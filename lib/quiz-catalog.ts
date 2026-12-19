import 'server-only';

// Checked-in editorial seed; UUIDs match the historical quiz URLs. No database is loaded.
import data from './quiz-catalog-data.json';
import type { PublicQuiz, QuizCompletion, QuizCorrection } from '@/app/api/quiz/quiz-contract';
import type { QuizCategory, QuizDifficulty } from '@/types';

interface StaticQuiz {
  id: string;
  category_id: string;
  title: string;
  description: string;
  difficulty: QuizDifficulty;
  questions: readonly {
    id: string;
    question_text: string;
    explanation: string;
    question_order: number;
    answers: readonly {
      id: string;
      answer_text: string;
      is_correct: boolean;
    }[];
  }[];
}

const categories: readonly QuizCategory[] = data.categories;
const quizzes = data.quizzes as readonly StaticQuiz[];
const quizzesById = new Map(quizzes.map((quiz) => [quiz.id, quiz]));
const categoriesById = new Map(categories.map((category) => [category.id, category]));

export function listQuizCategories(): readonly QuizCategory[] {
  return categories;
}

export function listPublicQuizzes() {
  return quizzes.map(({ id, category_id, title, description, difficulty, questions }) => ({
    id, category_id, title, description, difficulty,
    questions_count: questions.length,
    category: categoriesById.get(category_id),
  }));
}

export function getPublicQuiz(id: string): PublicQuiz | null {
  const quiz = quizzesById.get(id);
  if (!quiz) return null;
  return {
    id: quiz.id,
    title: quiz.title,
    questions: quiz.questions.map(({ id, question_text, question_order, answers }) => ({
      id, question_text, question_order,
      answers: answers.map(({ id, answer_text }) => ({ id, answer_text })),
    })),
  };
}

export function gradeQuiz(quizId: string, submitted: Readonly<Record<string, string>>):
  | { kind: 'not-found' }
  | { kind: 'invalid-answers' }
  | { kind: 'graded'; completion: QuizCompletion } {
  const quiz = quizzesById.get(quizId);
  if (!quiz) return { kind: 'not-found' };

  const questionsById = new Map(quiz.questions.map((question) => [question.id, question]));
  for (const [questionId, answerId] of Object.entries(submitted)) {
    if (!questionsById.get(questionId)?.answers.some((answer) => answer.id === answerId)) {
      return { kind: 'invalid-answers' };
    }
  }

  let correctCount = 0;
  const corrections: QuizCorrection[] = quiz.questions.map((question) => {
    const selected = question.answers.find((answer) => answer.id === submitted[question.id]);
    const correct = question.answers.find((answer) => answer.is_correct);
    const isCorrect = correct !== undefined && correct.id === selected?.id;
    if (isCorrect) correctCount++;
    return {
      questionId: question.id,
      selectedAnswerText: selected?.answer_text ?? null,
      correctAnswerText: correct?.answer_text ?? null,
      explanation: question.explanation,
      isCorrect,
    };
  });

  // This identifier belongs to the single response; there is no result store.
  return { kind: 'graded', completion: { corrections, result: {
    id: crypto.randomUUID(),
    quiz_id: quiz.id,
    score: Math.round(correctCount * 100 / quiz.questions.length),
    total_questions: quiz.questions.length,
    correct_answers: correctCount,
  } } };
}
