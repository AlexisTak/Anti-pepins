'use client';

import React, { useEffect, useState } from 'react';

interface SessionStats {
  totalAnalyses?: number;
  uniqueIPs?: number;
  averageSuspicionScore?: number;
  topScamTypes?: Array<{ type: string; count: number }>;
  analysesByRisk?: Record<string, number>;
}

interface AnalysisSessionStatsProps {
  readonly isVisible: boolean;
}

/**
 * Affiche des stats de session en temps réel après une analyse
 * Montre l'impact collectif aux utilisateurs
 */
export default function AnalysisSessionStats({ isVisible }: AnalysisSessionStatsProps) {
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch stats après une analyse
  useEffect(() => {
    if (!isVisible) return;

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/api/admin/analysis-stats', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error(`Erreur ${response.status}`);
        }

        const data = await response.json();
        setStats(data.data ?? null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erreur');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [isVisible]);

  if (!isVisible || !stats || loading) return null;

  return (
    <div className="mt-8 p-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">📊</span>
        <h3 className="text-lg font-bold text-slate-900">Impact collectif de vos analyses</h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {stats.totalAnalyses !== undefined && (
          <div className="bg-white rounded-lg p-3 border border-emerald-100 text-center">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Analyses</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.totalAnalyses.toLocaleString('fr-FR')}</p>
          </div>
        )}

        {stats.uniqueIPs !== undefined && (
          <div className="bg-white rounded-lg p-3 border border-emerald-100 text-center">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Contributeurs</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">{stats.uniqueIPs.toLocaleString('fr-FR')}</p>
          </div>
        )}

        {stats.averageSuspicionScore !== undefined && (
          <div className="bg-white rounded-lg p-3 border border-emerald-100 text-center">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Risque moyen</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{stats.averageSuspicionScore.toFixed(0)}/100</p>
          </div>
        )}

        {stats.analysesByRisk?.critique !== undefined && (
          <div className="bg-white rounded-lg p-3 border border-emerald-100 text-center">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wide">Critique</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">🚨 {stats.analysesByRisk.critique}</p>
          </div>
        )}
      </div>

      {stats.topScamTypes && stats.topScamTypes.length > 0 && (
        <div className="mt-4 pt-4 border-t border-emerald-200">
          <p className="text-xs text-slate-600 font-semibold uppercase tracking-wide mb-2">Top menaces détectées</p>
          <div className="flex flex-wrap gap-2">
            {stats.topScamTypes.slice(0, 4).map((scam) => (
              <span
                key={scam.type}
                className="px-2.5 py-1 bg-white border border-red-200 rounded-full text-xs font-medium text-red-700"
              >
                {scam.type} <span className="text-red-400">×{scam.count}</span>
              </span>
            ))}
            {stats.topScamTypes.length > 4 && (
              <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-600">
                +{stats.topScamTypes.length - 4} autre{stats.topScamTypes.length - 5 > 0 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500 mt-3 italic">
        ✓ Vos analyses contribuent à protéger la communauté contre les arnaqueurs
      </p>
    </div>
  );
}
