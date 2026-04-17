'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout';
import { Button } from '@/components/ui';
import type { Quiz, QuizQuestion, QuizResult } from '@/types';

interface QuizGameClientProps {
  readonly quizId: string;
}

// Fonction pour mélanger un tableau (Fisher-Yates shuffle)
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function QuizGameClient({ quizId }: QuizGameClientProps) {
  const router = useRouter();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`/api/quiz/${quizId}`);
        if (!res.ok) {
          throw new Error('Failed to fetch quiz');
        }

        const data = await res.json();
        
        // Mélanger les réponses de chaque question
        if (data.data?.questions) {
          const shuffledQuestions = data.data.questions.map((question: QuizQuestion) => ({
            ...question,
            answers: shuffleArray(question.answers || []),
          }));
          setQuiz({
            ...data.data,
            questions: shuffledQuestions,
          });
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

  const handleAnswerSelect = (answerId: string) => {
    if (currentQuestion) {
      setUserAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: answerId,
      }));
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < (quiz?.questions?.length ?? 0) - 1) {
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: userAnswers }),
      });

      if (!res.ok) {
        throw new Error('Failed to submit quiz');
      }

      const data = await res.json();
      setResult(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-emerald-600 mx-auto mb-4"></div>
            <p className="text-slate-600 font-semibold">Chargement du quiz...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!quiz) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center">
            <p className="text-red-600 text-lg font-bold mb-4">❌ Quiz non trouvé</p>
            <Button onClick={() => router.push('/quiz')} variant="primary">
              Retour aux quiz
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  // Result screen
  if (result) {
    const percentage = result.score;
    const emoji =
      percentage >= 80 ? '🎉' : percentage >= 60 ? '👍' : '💪';
    const message =
      percentage >= 80
        ? 'Excellent!'
        : percentage >= 60
        ? 'Bien joué!'
        : 'Continuez à apprendre!';

    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto py-12">
          {/* Score summary */}
          <div className="text-center p-8 border-2 border-slate-300 bg-white shadow-[4px_4px_0_0_#d1d5db] mb-8">
            <div className="text-6xl mb-6">{emoji}</div>

            <h1 className="text-3xl font-bold text-slate-900 mb-2">{message}</h1>

            <div className="mb-8">
              <div className="text-5xl font-bold text-emerald-600 mb-2">
                {percentage}%
              </div>
              <p className="text-slate-600 font-semibold">
                {result.correct_answers}/{result.total_questions} bonnes réponses
              </p>
            </div>

            {/* Score breakdown */}
            <div className="bg-slate-50 border-2 border-slate-300 p-6 mb-8 text-left">
              <div className="space-y-3">
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-700">Score:</span>
                  <span className="text-emerald-600">{result.score}/100</span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-700">Bonnes réponses:</span>
                  <span className="text-emerald-600">
                    {result.correct_answers}
                  </span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-700">Mauvaises réponses:</span>
                  <span className="text-red-600">
                    {result.total_questions - result.correct_answers}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Review section */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">📋 Révision des réponses</h2>
            
            {quiz.questions?.map((question, index) => {
              const userAnswerId = userAnswers[question.id];
              const userAnswer = question.answers?.find(a => a.id === userAnswerId);
              const correctAnswer = question.answers?.find(a => a.is_correct);
              const isCorrect = userAnswerId === correctAnswer?.id;

              return (
                <div
                  key={question.id}
                  className={`mb-6 p-6 border-2 ${isCorrect ? 'border-emerald-500 bg-emerald-50' : 'border-red-500 bg-red-50'} shadow-[2px_2px_0_0_${isCorrect ? '#10b981' : '#ef4444'}]`}
                >
                  <div className="flex items-start gap-3 mb-4">
                    <span className="text-2xl font-bold">
                      {index + 1}.
                    </span>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-slate-900">{question.question_text}</h3>
                    </div>
                    <span className={`text-2xl ${isCorrect ? 'text-emerald-600' : 'text-red-600'}`}>
                      {isCorrect ? '✓' : '✗'}
                    </span>
                  </div>

                  {/* User answer */}
                  <div className="mb-4 ml-8">
                    <p className="text-sm font-semibold text-slate-600 mb-2">Votre réponse:</p>
                    <div className={`p-3 border-2 ${isCorrect ? 'border-emerald-400 bg-white' : 'border-red-400 bg-white'}`}>
                      {userAnswer?.answer_text || '(Non répondu)'}
                    </div>
                  </div>

                  {/* Correct answer (show only if user was wrong) */}
                  {!isCorrect && correctAnswer && (
                    <div className="ml-8">
                      <p className="text-sm font-semibold text-slate-600 mb-2">Bonne réponse:</p>
                      <div className="p-3 border-2 border-emerald-500 bg-emerald-100">
                        ✓ {correctAnswer.answer_text}
                      </div>
                    </div>
                  )}

                  {/* Explanation */}
                  {question.explanation && (
                    <div className="mt-4 ml-8 p-3 border-2 border-slate-400 bg-white">
                      <p className="text-sm text-slate-700">
                        <span className="font-semibold">💡 Explication:</span> {question.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Button
              onClick={() => router.push('/quiz')}
              variant="primary"
              className="w-full"
            >
              Retour aux quiz
            </Button>
            <Button
              onClick={() => {
                setCurrentQuestionIndex(0);
                setUserAnswers({});
                setResult(null);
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

  // Quiz screen
  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-slate-900">{quiz.title}</h1>
            <button
              onClick={() => router.push('/quiz')}
              className="text-slate-600 hover:text-slate-900 text-2xl font-bold"
              aria-label="Fermer"
            >
              ✕
            </button>
          </div>

          {/* Progress bar */}
          <div className="h-3 bg-slate-300 border-2 border-slate-300 overflow-hidden shadow-[2px_2px_0_0_#d1d5db]">
            <div
              className="bg-emerald-600 h-full transition-all duration-300"
              style={{
                width: `${((currentQuestionIndex + 1) / (quiz.questions?.length ?? 10)) * 100}%`,
              }}
            ></div>
          </div>
          <p className="text-sm font-semibold text-slate-600 mt-3">
            Question {currentQuestionIndex + 1}/{quiz.questions?.length ?? 10}
          </p>
        </div>

        {error && (
          <div className="mb-8 p-4 border-2 border-red-500 bg-red-50 text-red-700 font-semibold shadow-[2px_2px_0_0_#fecaca]">
            ⚠️ Erreur: {error}
          </div>
        )}

        {/* Question */}
        {currentQuestion && (
          <div className="mb-8 p-8 border-2 border-slate-300 bg-white shadow-[3px_3px_0_0_#d1d5db]">
            <h2 className="text-xl font-bold text-slate-900 mb-8">
              {currentQuestion.question_text}
            </h2>

            {/* Answers */}
            <div className="space-y-3">
              {currentQuestion.answers?.map((answer) => (
                <label
                  key={answer.id}
                  className={`flex items-center p-4 border-2 cursor-pointer transition-all font-semibold ${
                    userAnswers[currentQuestion.id] === answer.id
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-[2px_2px_0_0_#10b981]'
                      : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50 shadow-[2px_2px_0_0_#d1d5db]'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${currentQuestion.id}`}
                    value={answer.id}
                    checked={userAnswers[currentQuestion.id] === answer.id}
                    onChange={() => handleAnswerSelect(answer.id)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                  <span className="ml-3">{answer.answer_text}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between gap-4">
          <Button
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            variant="secondary"
          >
            ← Précédent
          </Button>

          {currentQuestionIndex === (quiz.questions?.length ?? 10) - 1 ? (
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              variant="primary"
            >
              {submitting ? 'Envoi en cours...' : '✓ Terminer'}
            </Button>
          ) : (
            <Button
              onClick={handleNext}
              variant="primary"
            >
              Suivant →
            </Button>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
