'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sigma,
} from 'lucide-react';

interface AnalysisStats {
  totalAnalyses: number;
  scamCount: number;
}

function StatsShell({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="min-h-screen bg-slate-50 p-6 sm:p-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700"
            >
              <BarChart3 className="h-5 w-5" />
            </span>
            <h1 className="text-3xl font-bold text-slate-900">Statistiques</h1>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Retour à l&apos;admin
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function StatsPage(): React.JSX.Element {
  const [stats, setStats] = useState<AnalysisStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/admin/analysis-stats');
        if (!res.ok) throw new Error('Failed to fetch stats');
        const json = await res.json();
        setStats(json.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  if (loading) {
    return (
      <StatsShell>
        <div className="flex items-center justify-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-12 text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-hidden="true" />
          <span className="font-semibold">Chargement…</span>
        </div>
      </StatsShell>
    );
  }

  if (error) {
    return (
      <StatsShell>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border-l-4 border-red-400 bg-red-50 p-4"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <p className="text-red-900">
            <strong>Erreur&nbsp;:</strong> {error}
          </p>
        </div>
      </StatsShell>
    );
  }

  if (!stats) {
    return (
      <StatsShell>
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-white p-12 text-center font-semibold text-slate-600">
          Aucune statistique disponible.
        </div>
      </StatsShell>
    );
  }

  const nonScamCount = stats.totalAnalyses - stats.scamCount;
  const scamPercentage =
    stats.totalAnalyses > 0 ? (stats.scamCount / stats.totalAnalyses) * 100 : 0;

  const cards = [
    {
      label: "Total d'analyses",
      value: stats.totalAnalyses,
      hint: null,
      icon: Sigma,
      badge: 'bg-brand-100 text-brand-700',
      value_class: 'text-slate-900',
    },
    {
      label: 'Arnaques détectées',
      value: stats.scamCount,
      hint: `${scamPercentage.toFixed(1)} % des analyses`,
      icon: ShieldAlert,
      badge: 'bg-red-100 text-red-700',
      value_class: 'text-red-600',
    },
    {
      label: 'Analyses saines',
      value: nonScamCount,
      hint: `${(100 - scamPercentage).toFixed(1)} % des analyses`,
      icon: ShieldCheck,
      badge: 'bg-emerald-100 text-emerald-700',
      value_class: 'text-emerald-600',
    },
  ] as const;

  return (
    <StatsShell>
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border-2 border-slate-200 bg-white p-6"
            >
              <div className="mb-3 flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.badge}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <p className="text-sm font-semibold text-slate-600">{card.label}</p>
              </div>
              <p className={`text-4xl font-bold ${card.value_class}`}>{card.value}</p>
              {card.hint ? (
                <p className="mt-2 text-xs text-slate-500">{card.hint}</p>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Répartition */}
      <div className="rounded-2xl border-2 border-slate-200 bg-white p-6">
        <h2 className="mb-6 text-lg font-bold text-slate-900">Répartition</h2>

        <div
          className="mb-6 flex h-3 w-full overflow-hidden rounded-full bg-slate-100"
          role="img"
          aria-label={`${scamPercentage.toFixed(1)} % des analyses sont des arnaques`}
        >
          <div className="bg-red-500" style={{ width: `${scamPercentage}%` }} />
          <div className="bg-emerald-500" style={{ width: `${100 - scamPercentage}%` }} />
        </div>

        <dl className="space-y-1">
          <div className="flex items-center justify-between border-b border-slate-100 py-3">
            <dt className="flex items-center gap-2 text-slate-700">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-red-500" />
              Arnaque confirmée
            </dt>
            <dd className="font-bold text-red-600">{stats.scamCount}</dd>
          </div>
          <div className="flex items-center justify-between border-b border-slate-100 py-3">
            <dt className="flex items-center gap-2 text-slate-700">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Aucune arnaque détectée
            </dt>
            <dd className="font-bold text-emerald-600">{nonScamCount}</dd>
          </div>
          <div className="flex items-center justify-between py-3">
            <dt className="font-bold text-slate-900">Total</dt>
            <dd className="text-lg font-bold text-slate-900">{stats.totalAnalyses}</dd>
          </div>
        </dl>
      </div>
    </StatsShell>
  );
}
