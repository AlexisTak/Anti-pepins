'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Loader2, Shield } from 'lucide-react';
import { SectionHeader } from '@/components/layout';
import type { Quiz, QuizCategory } from '@/types';

const DIFFICULTY_LABEL: Record<string, { label: string; classes: string }> = {
  beginner:     { label: 'Facile',    classes: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  intermediate: { label: 'Moyen',     classes: 'bg-amber-100 text-amber-700 border-amber-200' },
  advanced:     { label: 'Difficile', classes: 'bg-red-100 text-red-700 border-red-200' },
};

export default function QuizClient() {
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [categoriesRes, quizzesRes] = await Promise.all([
          fetch('/api/quiz/categories'),
          fetch('/api/quiz'),
        ]);

        if (!categoriesRes.ok || !quizzesRes.ok) {
          throw new Error('Failed to fetch data');
        }

        const categoriesData = await categoriesRes.json();
        const quizzesData = await quizzesRes.json();

        setCategories(categoriesData.data || []);
        setQuizzes(quizzesData.data || []);

        if (categoriesData.data && categoriesData.data.length > 0) {
          setSelectedCategory(categoriesData.data[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredQuizzes = selectedCategory
    ? quizzes.filter((quiz) => quiz.category_id === selectedCategory)
    : quizzes;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2
            className="mx-auto mb-4 h-12 w-12 animate-spin text-brand-600"
            aria-hidden="true"
          />
          <p className="font-semibold text-slate-600">Chargement des quiz…</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-3 flex items-center justify-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-700"
            >
              <Shield className="h-5 w-5" />
            </span>
            <span className="rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700">
              Quiz
            </span>
          </div>
          <SectionHeader
            title="Testez vos réflexes anti-arnaque"
            subtitle="Apprenez à reconnaître les techniques utilisées par les escrocs, en quelques minutes."
            align="center"
          />
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="mx-auto mb-8 mt-8 flex max-w-3xl items-start gap-3 rounded-lg border-l-4 border-red-400 bg-red-50 p-4"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <p className="text-red-900"><strong>Erreur&nbsp;:</strong> {error}</p>
        </div>
      ) : null}

      {/* Categories */}
      {categories.length > 0 ? (
        <div className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-6 text-2xl font-bold text-slate-900">Catégories</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => {
              const isActive = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`rounded-xl border-2 p-4 text-left text-sm font-semibold transition ${
                    isActive
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:bg-slate-50'
                  }`}
                  aria-pressed={isActive}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Quizzes Grid */}
      <div className="mx-auto mt-12 max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-bold text-slate-900">
          {selectedCategory
            ? `Quiz disponibles (${filteredQuizzes.length})`
            : 'Quiz disponibles'}
        </h2>

        {filteredQuizzes.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 py-12 text-center">
            <p className="text-lg font-semibold text-slate-600">
              Aucun quiz disponible dans cette catégorie.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredQuizzes.map((quiz) => {
              const diff = DIFFICULTY_LABEL[quiz.difficulty] ?? DIFFICULTY_LABEL.beginner!;
              return (
                <Link
                  key={quiz.id}
                  href={`/quiz/${quiz.id}`}
                  className="group block rounded-2xl border-2 border-slate-200 bg-white p-6 transition-shadow hover:border-brand-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-bold text-slate-900 transition-colors group-hover:text-brand-700">
                        {quiz.title}
                      </h3>
                      {quiz.category ? (
                        <p className="mt-1 text-sm text-slate-500">
                          {quiz.category.name}
                        </p>
                      ) : null}
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${diff.classes}`}
                    >
                      {diff.label}
                    </span>
                  </div>

                  {quiz.description ? (
                    <p className="mb-4 line-clamp-2 text-sm text-slate-600">
                      {quiz.description}
                    </p>
                  ) : null}

                  <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                    <span className="text-sm font-semibold text-slate-600">
                      {quiz.questions_count} questions
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-brand-600 transition-transform group-hover:translate-x-1">
                      Commencer
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
