import { useState, useEffect } from 'react';
import type { Quiz, QuizCategory, QuizResult } from '@/types';

export function useQuizzes() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchQuizzes = async (categoryId?: string) => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch('/api/quiz');
      if (!res.ok) throw new Error('Failed to fetch quizzes');

      const data = await res.json();
      let quizList = data.data || [];

      if (categoryId) {
        quizList = quizList.filter((q: Quiz) => q.category_id === categoryId);
      }

      setQuizzes(quizList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return { quizzes, loading, error, fetchQuizzes };
}

export function useQuizCategories() {
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch('/api/quiz/categories');
      if (!res.ok) throw new Error('Failed to fetch categories');

      const data = await res.json();
      setCategories(data.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return { categories, loading, error, fetchCategories };
}

export function useQuiz(quizId: string) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchQuiz = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/quiz/${quizId}`);
      if (!res.ok) throw new Error('Failed to fetch quiz');

      const data = await res.json();
      setQuiz(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (quizId) {
      void (async () => {
        await fetchQuiz();
        if (cancelled) return;
      })();
    }
    return () => {
      cancelled = true;
    };
  }, [quizId]);

  return { quiz, loading, error, refetch: fetchQuiz };
}

export function useSubmitQuiz(quizId: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitQuiz = async (answers: Record<string, string>) => {
    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`/api/quiz/${quizId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });

      if (!res.ok) throw new Error('Failed to submit quiz');

      const data = await res.json();
      return data.result as QuizResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { submitQuiz, loading, error };
}
