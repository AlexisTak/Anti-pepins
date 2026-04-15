import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface AnalysisStats {
  totalAnalyses: number;
  scamCount: number;
}

/**
 * Compte les statistiques simples d'analyse
 */
export function aggregateAnalysisStats(analyses: Record<string, unknown>[]): AnalysisStats {
  let scamCount = 0;

  for (const analysis of analyses) {
    // Check if flagged as scam (is_scam field)
    const isScam = analysis.is_scam as boolean | undefined;
    if (isScam) {
      scamCount += 1;
    }
  }

  return {
    totalAnalyses: analyses.length,
    scamCount,
  };
}

/**
 * Récupère et agrège les stats d'analyse côté serveur
 * Sans passer par HTTP - appel direct à Supabase
 */
export async function fetchAnalysisStats(): Promise<AnalysisStats | null> {
  try {
    const supabase = createServerSupabaseClient();

    // Récupérer tous les enregistrements analysis_history
    const { data: analyses, error } = await supabase
      .from('analysis_history')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[fetchAnalysisStats] Supabase error:', error);
      return null;
    }

    if (!analyses || analyses.length === 0) {
      return {
        totalAnalyses: 0,
        scamCount: 0,
      };
    }

    return aggregateAnalysisStats(analyses);
  } catch (error) {
    console.error('[fetchAnalysisStats] unexpected error:', error);
    return null;
  }
}
