'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { isAdminRequest } from '@/lib/supabase/auth';

// Types pour les stats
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

export default function AdminStatsPage() {
  const router = useRouter();
  const [stats, setStats] = useState<AnalysisStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Vérifier l'authentification admin
  useEffect(() => {
    const checkAuth = async () => {
      const isAdmin = await isAdminRequest();
      if (!isAdmin) {
        router.push('/admin/login');
      }
    };
    checkAuth();
  }, [router]);

  // Charger les stats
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

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
          <p className="mt-2 text-slate-600">Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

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
          className="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors"
        >
          Actualiser
        </button>
      </div>

      {/* Métriques principales */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <p className="text-sm text-slate-600 font-semibold uppercase tracking-wide">Analyses totales</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.totalAnalyses.toLocaleString('fr-FR')}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <p className="text-sm text-slate-600 font-semibold uppercase tracking-wide">IPs uniques</p>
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

      {/* Analyses par type */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Analyses par type</h2>
        <div className="space-y-2">
          {Object.entries(stats.analysesByType)
            .sort(([, a], [, b]) => b - a)
            .map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <span className="text-slate-700 font-medium">{type}</span>
                <div className="flex items-center gap-3 flex-1 justify-end">
                  <div className="w-40 bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full transition-all"
                      style={{
                        width: `${(count / Math.max(...Object.values(stats.analysesByType))) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-slate-600 font-semibold text-right w-16">
                    {count.toLocaleString('fr-FR')}
                  </span>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Top arnaques détectées */}
      {stats.topScamTypes.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-4">🔴 Top arnaques détectées</h2>
          <div className="space-y-3">
            {stats.topScamTypes.slice(0, 10).map((scam, index) => (
              <div key={scam.type} className="flex items-center justify-between p-3 bg-slate-50 rounded border border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-8 h-8 bg-slate-200 rounded-full font-bold text-slate-700 text-sm">
                    {index + 1}
                  </span>
                  <span className="font-medium text-slate-900">{scam.type}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-48 bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-red-500 h-full"
                      style={{
                        width: `${(scam.count / Math.max(...stats.topScamTypes.map((s) => s.count))) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="font-bold text-slate-900 text-right w-12">
                    {scam.count.toLocaleString('fr-FR')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Risques détectés */}
      {Object.keys(stats.analysesByRisk).length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Niveaux de risque détectés</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(stats.analysesByRisk).map(([level, count]) => {
              const colors: Record<string, string> = {
                'faible': 'bg-emerald-100 text-emerald-800',
                'modéré': 'bg-amber-100 text-amber-800',
                'élevé': 'bg-orange-100 text-orange-800',
                'critique': 'bg-red-100 text-red-800',
              };
              const colorClass = colors[level] || 'bg-slate-100 text-slate-800';

              return (
                <div key={level} className={`p-4 rounded-lg ${colorClass} text-center`}>
                  <p className="text-sm font-semibold uppercase tracking-wide">{level}</p>
                  <p className="text-2xl font-bold mt-1">{count.toLocaleString('fr-FR')}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tendance */}
      {stats.analysesTrend.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Tendance (derniers 30 jours)</h2>
          <div className="space-y-2">
            {stats.analysesTrend.map((item) => (
              <div key={item.date} className="flex items-center justify-between">
                <span className="text-slate-600 text-sm">{item.date}</span>
                <div className="flex items-center gap-3 flex-1 ml-4">
                  <div className="flex-1 bg-slate-100 rounded h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{
                        width: `${(item.count / Math.max(...stats.analysesTrend.map((t) => t.count), 1)) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="font-semibold text-slate-900 text-right w-12">
                    {item.count.toLocaleString('fr-FR')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
