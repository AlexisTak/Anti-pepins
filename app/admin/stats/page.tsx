'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface AnalysisStats {
  totalAnalyses: number;
  analysesByType: Record<string, number>;
  analysesByRisk: Record<string, number>;
  averageSuspicionScore: number;
  topScamTypes: Array<{ type: string; count: number }>;
  analysesTrend: Array<{ date: string; count: number }>;
  uniqueIPs: number;
}

export default function StatsPage() {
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
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">📊 Statistiques</h1>
          <div className="text-center text-slate-600">Chargement...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">📊 Statistiques</h1>
          <div className="text-red-600">Erreur: {error}</div>
          <Link href="/admin" className="text-blue-600 hover:underline mt-4 inline-block">
            ← Retour à l&apos;admin
          </Link>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">📊 Statistiques</h1>
          <div className="text-slate-600">Aucune statistique disponible</div>
          <Link href="/admin" className="text-blue-600 hover:underline mt-4 inline-block">
            ← Retour à l&apos;admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">📊 Statistiques</h1>
          <Link href="/admin" className="text-blue-600 hover:underline">
            ← Retour à l&apos;admin
          </Link>
        </div>

        {/* Main metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <div className="text-sm text-slate-600 mb-2">Total d&apos;analyses</div>
            <div className="text-3xl font-bold text-slate-900">{stats.totalAnalyses}</div>
          </div>
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <div className="text-sm text-slate-600 mb-2">Score moyen</div>
            <div className="text-3xl font-bold text-slate-900">{stats.averageSuspicionScore.toFixed(1)}</div>
          </div>
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <div className="text-sm text-slate-600 mb-2">IPs uniques</div>
            <div className="text-3xl font-bold text-slate-900">{stats.uniqueIPs}</div>
          </div>
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <div className="text-sm text-slate-600 mb-2">Risque critique</div>
            <div className="text-3xl font-bold text-red-600">{stats.analysesByRisk.critique}</div>
          </div>
        </div>

        {/* Type distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold mb-4 text-slate-900">Par type d&apos;analyse</h2>
            <div className="space-y-2">
              {Object.entries(stats.analysesByType)
                .sort(([, a], [, b]) => b - a)
                .map(([type, count]) => (
                  <div key={type} className="flex justify-between items-center py-2 border-b border-slate-100">
                    <span className="text-slate-600 capitalize">{type}</span>
                    <span className="font-semibold text-slate-900">{count}</span>
                  </div>
                ))}
            </div>
          </div>

          {/* Risk distribution */}
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold mb-4 text-slate-900">Distribution des risques</h2>
            <div className="space-y-2">
              {Object.entries(stats.analysesByRisk)
                .map(([level, count]) => {
                  let colorClass = 'text-slate-600';
                  if (level === 'critique') colorClass = 'text-red-600';
                  else if (level === 'élevé') colorClass = 'text-orange-600';
                  else if (level === 'modéré') colorClass = 'text-yellow-600';
                  else if (level === 'faible') colorClass = 'text-green-600';
                  
                  return (
                    <div key={level} className="flex justify-between items-center py-2 border-b border-slate-100">
                      <span className={`capitalize ${colorClass}`}>{level}</span>
                      <span className="font-semibold text-slate-900">{count}</span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Top scam types */}
        {stats.topScamTypes && stats.topScamTypes.length > 0 && (
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200 mb-8">
            <h2 className="text-lg font-semibold mb-4 text-slate-900">Top types d&apos;arnaques</h2>
            <div className="space-y-2">
              {stats.topScamTypes.slice(0, 15).map(({ type, count }, idx) => (
                <div key={type} className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-slate-600">
                    {idx + 1}. {type}
                  </span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Trend */}
        {stats.analysesTrend && stats.analysesTrend.length > 0 && (
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <h2 className="text-lg font-semibold mb-4 text-slate-900">Tendance (30 derniers jours)</h2>
            <div className="space-y-2">
              {stats.analysesTrend.slice(-10).map(({ date, count }) => (
                <div key={date} className="flex justify-between items-center py-2 border-b border-slate-100">
                  <span className="text-slate-600">{date}</span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
