'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface AnalysisStats {
  totalAnalyses: number;
  scamCount: number;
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
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">📊 Statistiques</h1>
          <div className="text-center text-slate-600">Chargement...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 p-8">
        <div className="max-w-2xl mx-auto">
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
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">📊 Statistiques</h1>
          <div className="text-slate-600">Aucune statistique disponible</div>
          <Link href="/admin" className="text-blue-600 hover:underline mt-4 inline-block">
            ← Retour à l&apos;admin
          </Link>
        </div>
      </div>
    );
  }

  const nonScamCount = stats.totalAnalyses - stats.scamCount;
  const scamPercentage = stats.totalAnalyses > 0 
    ? ((stats.scamCount / stats.totalAnalyses) * 100).toFixed(1) 
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">📊 Statistiques</h1>
          <Link href="/admin" className="text-blue-600 hover:underline">
            ← Retour à l&apos;admin
          </Link>
        </div>

        {/* Main stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <div className="text-sm text-slate-600 mb-2">Total d&apos;analyses</div>
            <div className="text-4xl font-bold text-slate-900">{stats.totalAnalyses}</div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <div className="text-sm text-slate-600 mb-2">Arnaques détectées</div>
            <div className="text-4xl font-bold text-red-600">{stats.scamCount}</div>
            <div className="text-xs text-red-500 mt-2">{scamPercentage}% des analyses</div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
            <div className="text-sm text-slate-600 mb-2">Analyses saines</div>
            <div className="text-4xl font-bold text-green-600">{nonScamCount}</div>
            <div className="text-xs text-green-500 mt-2">{(100 - Number.parseFloat(scamPercentage as string)).toFixed(1)}% des analyses</div>
          </div>
        </div>

        {/* Breakdown */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-slate-200">
          <h2 className="text-lg font-semibold mb-6 text-slate-900">Résumé</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <span className="text-slate-700">Oui, c&apos;est une arnaque</span>
              <span className="font-semibold text-red-600">{stats.scamCount}</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <span className="text-slate-700">Non, ce n&apos;est pas une arnaque</span>
              <span className="font-semibold text-green-600">{nonScamCount}</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="font-semibold text-slate-900">Total</span>
              <span className="font-bold text-slate-900 text-lg">{stats.totalAnalyses}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
