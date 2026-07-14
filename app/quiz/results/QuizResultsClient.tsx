'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, CheckCircle2, ClipboardList, Loader2, TrendingUp, XCircle } from 'lucide-react';
import { SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import type { QuizResult } from '@/types';

const STAT_CONFIG: ReadonlyArray<{ key: 'count' | 'avg' | 'best' | 'correct'; label: string; icon: typeof CheckCircle2 }> = [
  { key: 'count',   label: 'Quiz complétés',  icon: ClipboardList },
  { key: 'avg',     label: 'Score moyen',     icon: TrendingUp },
  { key: 'best',    label: 'Meilleur score',  icon: Award },
  { key: 'correct', label: 'Bonnes réponses', icon: CheckCircle2 },
];

function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600';
  if (score >= 60) return 'text-amber-600';
  return 'text-red-600';
}

interface QuizResultWithQuiz extends QuizResult {
  readonly quiz?: { title?: string; category?: { name?: string } };
}

export default function QuizResultsClient(): React.JSX.Element {
  const [results, setResults] = useState<QuizResultWithQuiz[]>([]);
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
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2
            className="mx-auto mb-4 h-12 w-12 animate-spin text-brand-600"
            aria-hidden="true"
          />
          <p className="font-semibold text-slate-600">Chargement…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <XCircle
          className="mx-auto mb-4 h-12 w-12 text-red-500"
          aria-hidden="true"
        />
        <p className="mb-6 text-lg font-bold text-red-600">{error}</p>
        <LinkButton href="/quiz" variant="primary" size="lg">
          Aller aux quiz
        </LinkButton>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6">
          <ClipboardList
            className="mx-auto mb-4 h-12 w-12 text-slate-400"
            aria-hidden="true"
          />
          <p className="mb-6 text-lg font-semibold text-slate-600">
            Vous n&apos;avez pas encore complété de quiz.
          </p>
          <LinkButton href="/quiz" variant="primary" size="lg">
            Commencer un quiz
          </LinkButton>
        </div>
      </div>
    );
  }

  const avgScore = Math.round(
    results.reduce((sum, r) => sum + r.score, 0) / results.length,
  );
  const bestScore = Math.max(...results.map((r) => r.score));
  const totalCorrect = results.reduce((sum, r) => sum + r.correct_answers, 0);

  const statValues: Record<'count' | 'avg' | 'best' | 'correct', string> = {
    count:   String(results.length),
    avg:     `${avgScore}%`,
    best:    `${bestScore}%`,
    correct: String(totalCorrect),
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Mes résultats"
            subtitle="Suivez votre progression et vos performances aux quiz."
            align="center"
          />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Statistics */}
        <div className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
          {STAT_CONFIG.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.key}
                className="rounded-2xl border-2 border-slate-200 bg-white p-6"
              >
                <div className="mb-3 flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-100 text-brand-700"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="text-sm font-semibold text-slate-600">
                    {stat.label}
                  </p>
                </div>
                <p className="text-3xl font-bold text-brand-600">
                  {statValues[stat.key]}
                </p>
              </div>
            );
          })}
        </div>

        {/* Results List */}
        <div>
          <h2 className="mb-6 text-2xl font-bold text-slate-900">Historique</h2>
          <div className="space-y-4">
            {results.map((result, index) => (
              <div
                key={index}
                className="rounded-2xl border-2 border-slate-200 bg-white p-6 transition-colors hover:border-brand-300 hover:bg-brand-50"
              >
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-slate-900">
                      {result.quiz?.title || 'Quiz'}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {result.quiz?.category?.name || 'Catégorie inconnue'}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className={`mb-1 text-3xl font-bold ${scoreColor(result.score)}`}>
                      {result.score}%
                    </div>
                    <p className="text-sm font-semibold text-slate-600">
                      {result.correct_answers}/{result.total_questions} réponses
                    </p>
                    {result.completed_at ? (
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(result.completed_at).toLocaleDateString('fr-FR')}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 text-center">
          <LinkButton href="/quiz" variant="outline" size="lg">
            Retour aux quiz
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
