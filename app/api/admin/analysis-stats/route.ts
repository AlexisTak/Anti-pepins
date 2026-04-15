import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

interface AggregatedStats {
  totalAnalyses: number;
  analysesByType: Record<string, number>;
  analysesByRisk: Record<string, number>;
  averageSuspicionScore: number;
  topScamTypes: Array<{ type: string; count: number }>;
  analysesTrend: Array<{ date: string; count: number }>;
  uniqueIPs: number;
}

// Helper: Aggregate statistics from raw analysis data
function aggregateAnalysisStats(analyses: Record<string, unknown>[]): AggregatedStats {
  const stats = {
    totalAnalyses: analyses.length,
    analysesByType: {} as Record<string, number>,
    analysesByRisk: { faible: 0, modéré: 0, élevé: 0, critique: 0 },
    averageSuspicionScore: 0,
    topScamTypes: [] as Array<{ type: string; count: number }>,
    analysesTrend: [] as Array<{ date: string; count: number }>,
    uniqueIPs: new Set<string>(),
  };

  let totalScore = 0;
  const typeCounts: Record<string, number> = {};
  const trendMap: Record<string, number> = {};

  for (const analysis of analyses) {
    // Type d'analyse
    const analysisType = analysis.analysis_type as string | undefined;
    if (analysisType) {
      stats.analysesByType[analysisType] = (stats.analysesByType[analysisType] || 0) + 1;
    }

    // Score de suspicion
    const score = (analysis.suspicion_score as number) ?? 0;
    totalScore += score;

    // Risque basé sur le score
    if (score < 30) stats.analysesByRisk.faible += 1;
    else if (score < 60) stats.analysesByRisk.modéré += 1;
    else if (score < 75) stats.analysesByRisk.élevé += 1;
    else stats.analysesByRisk.critique += 1;

    // Types d'arnaques
    const scamType = analysis.scam_type as string | undefined;
    if (scamType) {
      typeCounts[scamType] = (typeCounts[scamType] || 0) + 1;
    }

    // IP unique
    const ipAddress = analysis.ip_address as string | undefined;
    if (ipAddress) {
      stats.uniqueIPs.add(ipAddress);
    }

    // Tendance journalière
    const createdAt = analysis.created_at as string | undefined;
    if (createdAt) {
      const dateStr = new Date(createdAt).toLocaleDateString('fr-FR');
      trendMap[dateStr] = (trendMap[dateStr] || 0) + 1;
    }
  }

  // Calculer la moyenne du score
  stats.averageSuspicionScore = analyses.length > 0 ? totalScore / analyses.length : 0;

  // Top scam types
  stats.topScamTypes = Object.entries(typeCounts)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  // Tendance (derniers 30 jours)
  stats.analysesTrend = Object.entries(trendMap)
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(-30);

  return {
    ...stats,
    uniqueIPs: stats.uniqueIPs.size,
  };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // Vérifier l'authentification admin
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Récupérer tous les enregistrements analysis_history
    const { data: analyses, error } = await supabase
      .from('analysis_history')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    if (!analyses || analyses.length === 0) {
      return NextResponse.json({
        data: {
          totalAnalyses: 0,
          analysesByType: {},
          analysesByRisk: {
            faible: 0,
            modéré: 0,
            élevé: 0,
            critique: 0,
          },
          averageSuspicionScore: 0,
          topScamTypes: [],
          analysesTrend: [],
          uniqueIPs: 0,
        },
      });
    }

    const aggregatedStats = aggregateAnalysisStats(analyses);

    return NextResponse.json({
      data: aggregatedStats,
    });
  } catch (err) {
    console.error('[API] analysis-stats error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
