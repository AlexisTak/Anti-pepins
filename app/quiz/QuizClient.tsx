'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { SectionHeader } from '@/components/layout';
import type { Quiz, QuizCategory } from '@/types';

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
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-emerald-600 mx-auto mb-4"></div>
          <p className="text-slate-600 font-semibold">Chargement des quiz...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 py-12 border-b-4 border-slate-300 shadow-[0_4px_0_0_#d1d5db] -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 mb-12">
        <div className="max-w-7xl mx-auto">
          <SectionHeader
            title="🎯 Quiz Anti-Escroquerie"
            subtitle="Testez vos connaissances et apprenez à reconnaître les techniques d'Escroquerie"
            align="center"
          />
        </div>
      </div>

      {error && (
        <div className="mb-8 p-4 border-2 border-red-500 bg-red-50 text-red-700 font-semibold shadow-[2px_2px_0_0_#fecaca]">
          ⚠️ Erreur: {error}
        </div>
      )}

      {/* Categories */}
      {categories.length > 0 && (
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Catégories</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`p-4 border-2 font-bold uppercase tracking-wide transition-all text-sm ${
                  selectedCategory === category.id
                    ? 'bg-emerald-100 text-emerald-700 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 shadow-[2px_2px_0_0_#e5e7eb] hover:shadow-[2px_2px_0_0_#d1d5db]'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Quizzes Grid */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 mb-6">
          {selectedCategory
            ? `Quiz disponibles (${filteredQuizzes.length})`
            : 'Quiz disponibles'}
        </h2>

        {filteredQuizzes.length === 0 ? (
          <div className="text-center py-12 p-6 border-2 border-dashed border-slate-300 bg-slate-50">
            <p className="text-slate-600 text-lg font-semibold">
              Aucun quiz disponible dans cette catégorie.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredQuizzes.map((quiz) => (
              <Link
                key={quiz.id}
                href={`/quiz/${quiz.id}`}
                className="group block p-6 border-2 border-slate-300 bg-white hover:bg-emerald-50 hover:border-emerald-500 transition-all shadow-[2px_2px_0_0_#d1d5db] hover:shadow-[3px_3px_0_0_#10b981]"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      {quiz.title}
                    </h3>
                    {quiz.category && (
                      <p className="text-sm text-slate-500 mt-1">
                        {quiz.category.name}
                      </p>
                    )}
                  </div>
                  <span className={`ml-2 px-3 py-1 text-xs font-bold uppercase tracking-wide border-2 whitespace-nowrap ${
                    quiz.difficulty === 'beginner'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : quiz.difficulty === 'intermediate'
                      ? 'border-yellow-500 bg-yellow-50 text-yellow-700'
                      : 'border-red-500 bg-red-50 text-red-700'
                  }`}>
                    {quiz.difficulty === 'beginner'
                      ? '🟢 Facile'
                      : quiz.difficulty === 'intermediate'
                      ? '🟡 Moyen'
                      : '🔴 Difficile'}
                  </span>
                </div>

                {quiz.description && (
                  <p className="text-slate-600 text-sm mb-4 line-clamp-2">
                    {quiz.description}
                  </p>
                )}

                <div className="flex items-center justify-between pt-4 border-t-2 border-slate-300">
                  <span className="text-sm font-semibold text-slate-600">
                    {quiz.questions_count} questions
                  </span>
                  <span className="text-emerald-600 font-bold group-hover:translate-x-1 transition-transform">
                    Commencer →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
