'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Lightbulb,
  Loader2,
  PartyPopper,
  ThumbsUp,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout } from '@/components/layout';
import { Button } from '@/components/ui';
import { QuizShareActions } from '@/components/social-share';
import type { PublicQuiz, PublicQuizQuestion, QuizCompletion } from '@/app/api/quiz/quiz-contract';

interface QuizGameClientProps {
  readonly quizId: string;
}

function shuffleArray<T>(array: readonly T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function resultTier(score: number): { icon: LucideIcon; message: string; classes: string } {
  if (score >= 80) return { icon: PartyPopper, message: 'Excellent !',     classes: 'text-emerald-600' };
  if (score >= 60) return { icon: ThumbsUp,    message: 'Bien joué !',     classes: 'text-amber-600' };
  return                  { icon: Lightbulb,  message: 'Continuez à apprendre.', classes: 'text-brand-600' };
}

export default function QuizGameClient({ quizId }: QuizGameClientProps): React.JSX.Element {
  const router = useRouter();

  const [quiz, setQuiz] = useState<PublicQuiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [completion, setCompletion] = useState<QuizCompletion | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`/api/quiz/${quizId}`, { credentials: 'omit' });
        if (!res.ok) {
          throw new Error('Failed to fetch quiz');
        }

        const data = await res.json();

        if (data.data?.questions) {
          const shuffledQuestions = data.data.questions.map((question: PublicQuizQuestion) => ({
            ...question,
            answers: shuffleArray(question.answers || []),
          }));
          setQuiz({ ...data.data, questions: shuffledQuestions });
        } else {
          setQuiz(data.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [quizId]);

  const currentQuestion = quiz?.questions?.[currentQuestionIndex];
  const totalQuestions = quiz?.questions?.length ?? 0;

  const handleAnswerSelect = (answerId: string) => {
    if (currentQuestion) {
      setUserAnswers((prev) => ({ ...prev, [currentQuestion.id]: answerId }));
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setError(null);

      const res = await fetch(`/api/quiz/${quizId}/submit`, {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: userAnswers }),
      });

      if (!res.ok) {
        throw new Error('Failed to submit quiz');
      }

      const data: QuizCompletion = await res.json();
      setCompletion(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <Loader2
              className="mx-auto mb-4 h-12 w-12 animate-spin text-brand-600"
              aria-hidden="true"
            />
            <p className="font-semibold text-slate-600">Chargement du quiz…</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!quiz) {
    return (
      <MainLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <XCircle
              className="mx-auto mb-4 h-12 w-12 text-red-500"
              aria-hidden="true"
            />
            <p className="mb-4 text-lg font-bold text-red-600">Quiz non trouvé</p>
            <Button onClick={() => router.push('/quiz')} variant="primary">
              Retour aux quiz
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (completion) {
    const { result, corrections } = completion;
    const correctionByQuestion = new Map(corrections.map((correction) => [correction.questionId, correction]));
    const tier = resultTier(result.score);
    const TierIcon = tier.icon;

    return (
      <MainLayout>
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
          {/* Score summary */}
          <div className="mb-8 rounded-2xl border-2 border-slate-200 bg-white p-8 text-center">
            <span
              aria-hidden="true"
              className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-brand-700"
            >
              <TierIcon className="h-10 w-10" />
            </span>

            <h1 className={`mb-2 text-3xl font-bold ${tier.classes}`}>
              {tier.message}
            </h1>

            <div className="mb-8">
              <div className="mb-2 text-5xl font-bold text-brand-600">
                {result.score}%
              </div>
              <p className="font-semibold text-slate-600">
                {result.correct_answers}/{result.total_questions} bonnes réponses
              </p>
            </div>

            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-6 text-left">
              <div className="space-y-3">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-700">Score</span>
                  <span className="text-brand-600">{result.score}/100</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-700">Bonnes réponses</span>
                  <span className="text-emerald-600">{result.correct_answers}</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-700">Mauvaises réponses</span>
                  <span className="text-red-600">
                    {result.total_questions - result.correct_answers}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Partage viral du score */}
          <QuizShareActions
            score={result.score}
            correct={result.correct_answers}
            total={result.total_questions}
          />

          {/* Review section */}
          <div className="mb-8">
            <h2 className="mb-4 text-2xl font-bold text-slate-900">Révision des réponses</h2>

            {quiz.questions?.map((question, index) => {
              const correction = correctionByQuestion.get(question.id);
              const isCorrect = correction?.isCorrect === true;

              return (
                <div
                  key={question.id}
                  className={`mb-6 rounded-2xl border-2 p-6 ${
                    isCorrect
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="mb-4 flex items-start gap-3">
                    <span className="text-2xl font-bold text-slate-900">
                      {index + 1}.
                    </span>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-slate-900">
                        {question.question_text}
                      </h3>
                    </div>
                    <span aria-hidden="true">
                      {isCorrect ? (
                        <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                      ) : (
                        <XCircle className="h-6 w-6 text-red-600" />
                      )}
                    </span>
                  </div>

                  <div className="ml-0 sm:ml-8">
                    <p className="mb-2 text-sm font-semibold text-slate-600">Votre réponse&nbsp;:</p>
                    <div
                      className={`rounded-lg border-2 bg-white p-3 ${
                        isCorrect ? 'border-emerald-300' : 'border-red-300'
                      }`}
                    >
                      {correction?.selectedAnswerText ?? '(Non répondu)'}
                    </div>
                  </div>

                  {!isCorrect && correction?.correctAnswerText ? (
                    <div className="ml-0 mt-3 sm:ml-8">
                      <p className="mb-2 text-sm font-semibold text-slate-600">Bonne réponse&nbsp;:</p>
                      <div className="flex items-center gap-2 rounded-lg border-2 border-emerald-300 bg-emerald-100 p-3">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                        {correction.correctAnswerText}
                      </div>
                    </div>
                  ) : null}

                  {correction?.explanation ? (
                    <div className="ml-0 mt-4 flex items-start gap-2 rounded-lg border-2 border-amber-200 bg-amber-50 p-3 sm:ml-8">
                      <Lightbulb
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                        aria-hidden="true"
                      />
                      <p className="text-sm text-amber-900">
                        <span className="font-semibold">Explication&nbsp;:</span>{' '}
                        {correction.explanation}
                      </p>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Button onClick={() => router.push('/quiz')} variant="primary" className="w-full">
              Retour aux quiz
            </Button>
            <Button
              onClick={() => {
                setCurrentQuestionIndex(0);
                setUserAnswers({});
                setCompletion(null);
              }}
              variant="secondary"
              className="w-full"
            >
              Refaire ce quiz
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-2xl font-bold text-slate-900">{quiz.title}</h1>
            <button
              onClick={() => router.push('/quiz')}
              className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="Fermer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="h-2 overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-valuenow={currentQuestionIndex + 1}
            aria-valuemin={1}
            aria-valuemax={totalQuestions}
            aria-label={`Question ${currentQuestionIndex + 1} sur ${totalQuestions}`}
          >
            <div
              className="h-full w-full origin-left bg-brand-600 transition-transform duration-300"
              style={{ transform: `scaleX(${(currentQuestionIndex + 1) / Math.max(totalQuestions, 1)})` }}
            />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-600">
            Question {currentQuestionIndex + 1}/{totalQuestions}
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="mb-8 flex items-start gap-3 rounded-lg border-l-4 border-red-400 bg-red-50 p-4"
          >
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <p className="text-red-900"><strong>Erreur&nbsp;:</strong> {error}</p>
          </div>
        ) : null}

        {currentQuestion ? (
          <div className="mb-8 rounded-2xl border-2 border-slate-200 bg-white p-8">
            <h2 className="mb-8 text-xl font-bold text-slate-900">
              {currentQuestion.question_text}
            </h2>

            <div className="space-y-3">
              {currentQuestion.answers?.map((answer) => {
                const isSelected = userAnswers[currentQuestion.id] === answer.id;
                return (
                  <label
                    key={answer.id}
                    className={`flex cursor-pointer items-center rounded-xl border-2 p-4 font-semibold transition ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50 text-brand-900'
                        : 'border-slate-200 bg-white text-slate-900 hover:border-brand-300 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${currentQuestion.id}`}
                      value={answer.id}
                      checked={isSelected}
                      onChange={() => handleAnswerSelect(answer.id)}
                      className="h-4 w-4 accent-brand-600"
                    />
                    <span className="ml-3">{answer.answer_text}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <Button onClick={handlePrevious} disabled={currentQuestionIndex === 0} variant="secondary">
            Précédent
          </Button>

          {currentQuestionIndex === totalQuestions - 1 ? (
            <Button onClick={handleSubmit} disabled={submitting} variant="primary">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Envoi en cours…
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Terminer
                </>
              )}
            </Button>
          ) : (
            <Button onClick={handleNext} variant="primary">
              Suivant
            </Button>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
