'use client';

import React, { useCallback, useState } from 'react';

interface AnalysisStats {
  totalAnalyses: number;
  analysesByType: Record<string, number>;
  analysesByRisk: Record<string, number>;
  averageSuspicionScore: number;
  topScamTypes: Array<{ type: string; count: number }>;
  analysesTrend: Array<{ date: string; count: number }>;
  uniqueIPs: number;
}

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

interface AdminStatsClientProps {
  readonly initialStats: AnalysisStats | null;
}

export default function AdminStatsClient({ initialStats }: AdminStatsClientProps) {
  const [stats, setStats] = useState<AnalysisStats | null>(initialStats);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/admin/analysis-stats', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: ${response.statusText}`);
      }

      const data: ApiResponse<AnalysisStats> = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setStats(data.data ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  }, []);

  if (error) {
    return (
      <div className="p-8 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-700 font-semibold">Erreur :</p>
        <p className="text-red-600">{error}</p>
        <button
          onClick={fetchStats}
          className="mt-3 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="p-8">
        <p className="text-slate-600">Aucune donnée disponible.</p>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-slate-900">📊 Statistiques d'analyse</h1>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors disabled:opacity-50"
        >
          {loading ? 'Actualisation...' : 'Actualiser'}
        </button>
      </div>

      {/* Métriques principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <p className="text-sm text-slate-600 font-semibold uppercase tracking-wide">Analyses totales</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.totalAnalyses.toLocaleString('fr-FR')}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <p className="text-sm text-slate-600 font-semibold uppercase tracking-wide">Adresses IP uniques</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.uniqueIPs.toLocaleString('fr-FR')}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <p className="text-sm text-slate-600 font-semibold uppercase tracking-wide">Score moyen</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.averageSuspicionScore.toFixed(1)}/100</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <p className="text-sm text-slate-600 font-semibold uppercase tracking-wide">Types détectés</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{Object.keys(stats.analysesByType).length}</p>
        </div>
      </div>

      {/* Distribution des risques */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(stats.analysesByRisk).map(([level, count]) => {
          const colors: Record<string, string> = {
            faible: 'bg-emerald-50 border-emerald-200 text-emerald-900',
            modéré: 'bg-amber-50 border-amber-200 text-amber-900',
            élevé: 'bg-red-50 border-red-200 text-red-900',
            critique: 'bg-rose-50 border-rose-200 text-rose-900',
          };
          return (
            <div key={level} className={`border rounded-lg p-4 ${colors[level] || 'bg-slate-50 border-slate-200'}`}>
              <p className="text-xs font-semibold uppercase tracking-wide">{level}</p>
              <p className="text-2xl font-bold mt-2">{count}</p>
            </div>
          );
        })}
      </div>

      {/* Top menaces */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
        <p className="text-sm font-semibold text-slate-900 mb-4">🔴 Top menaces détectées</p>
        <div className="space-y-3">
          {stats.topScamTypes.slice(0, 15).map((item) => (
            <div key={item.type} className="flex items-center justify-between text-sm">
              <span className="text-slate-700">{item.type}</span>
              <span className="font-semibold text-red-600">{item.count} cas</span>
            </div>
          ))}
        </div>
      </div>

      {/* Analyses par type */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
        <p className="text-sm font-semibold text-slate-900 mb-4">📊 Analyses par type</p>
        <div className="space-y-3">
          {Object.entries(stats.analysesByType).map(([type, count]) => (
            <div key={type} className="flex items-center justify-between text-sm">
              <span className="text-slate-700 capitalize">{type}</span>
              <span className="font-semibold text-slate-900">{count.toLocaleString('fr-FR')}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
