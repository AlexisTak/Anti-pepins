'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MainLayout, SectionHeader } from '@/components/layout';
import type { QuizResult } from '@/types';

export default function QuizResultsClient() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const resultsRes = await fetch('/api/quiz/results', { credentials: 'include' });
        if (!resultsRes.ok) {
          if (resultsRes.status === 401) {
            setError('Veuillez vous connecter pour voir vos résultats');
          } else {
            throw new Error('Failed to fetch results');
          }
        } else {
          const data = await resultsRes.json();
          setResults(data.data || []);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-300 border-t-emerald-600 mx-auto mb-4"></div>
          <p className="text-slate-600 font-semibold">Chargement...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 text-lg font-bold mb-4">❌ {error}</p>
        <Link href="/quiz" className="inline-block px-6 py-3 bg-emerald-600 text-white font-semibold border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0_0_#d1d5db] transition-all">
          Aller aux quiz
        </Link>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-12 p-6 border-2 border-dashed border-slate-300 bg-slate-50">
        <p className="text-slate-600 text-lg font-semibold mb-6">
          📝 Vous n'avez pas encore complété de quiz.
        </p>
        <Link href="/quiz" className="inline-block px-6 py-3 bg-emerald-600 text-white font-semibold border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db] hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0_0_#d1d5db] transition-all">
          Commencer un quiz
        </Link>
      </div>
    );
  }

  const avgScore = Math.round(
    results.reduce((sum, r) => sum + r.score, 0) / results.length
  );
  const bestScore = Math.max(...results.map(r => r.score));
  const totalCorrect = results.reduce((sum, r) => sum + r.correct_answers, 0);

  return (
    <div>
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 py-12 border-b-4 border-slate-300 shadow-[0_4px_0_0_#d1d5db] -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 mb-12">
        <SectionHeader
          title="📊 Mes Résultats"
          subtitle="Suivez votre progression et vos performances"
          align="center"
        />
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-12">
        {[
          { label: 'Quiz complétés', value: results.length, emoji: '✓' },
          { label: 'Score moyen', value: `${avgScore}%`, emoji: '📈' },
          { label: 'Meilleur score', value: `${bestScore}%`, emoji: '🏆' },
          { label: 'Bonnes réponses', value: totalCorrect, emoji: '✅' },
        ].map((stat) => (
          <div key={stat.label} className="p-6 border-2 border-slate-300 bg-white shadow-[2px_2px_0_0_#d1d5db]">
            <div className="text-3xl font-bold text-emerald-600 mb-2">
              {stat.emoji} {stat.value}
            </div>
            <p className="text-slate-600 font-semibold text-sm">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Results List */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Historique</h2>
        <div className="space-y-4">
          {results.map((result, index) => (
            <div key={index} className="p-6 border-2 border-slate-300 bg-white hover:bg-emerald-50 transition-colors shadow-[2px_2px_0_0_#d1d5db]">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {result.quiz?.title || 'Quiz'}
                  </h3>
                  <p className="text-slate-600 text-sm">
                    {result.quiz?.category?.name || 'Catégorie inconnue'}
                  </p>
                </div>

                <div className="text-right">
                  <div className={`text-3xl font-bold mb-2 ${
                    result.score >= 80
                      ? 'text-emerald-600'
                      : result.score >= 60
                      ? 'text-yellow-600'
                      : 'text-red-600'
                  }`}>
                    {result.score}%
                  </div>
                  <p className="text-slate-600 text-sm font-semibold">
                    {result.correct_answers}/{result.total_questions} réponses
                  </p>
                  {result.completed_at && (
                    <p className="text-slate-500 text-xs mt-1">
                      {new Date(result.completed_at).toLocaleDateString('fr-FR')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
