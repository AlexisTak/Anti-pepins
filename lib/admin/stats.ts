import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface AnalysisStats {
  totalAnalyses: number;
  scamCount: number;
}

/**
 * Récupère les stats d'analyse via des requêtes COUNT côté DB
 * au lieu de charger tous les enregistrements en mémoire.
 */
export async function fetchAnalysisStats(): Promise<AnalysisStats | null> {
  try {
    const supabase = createServerSupabaseClient();

    // COUNT total
    const { count: totalAnalyses, error: totalError } = await supabase
      .from('analysis_history')
      .select('*', { count: 'exact', head: true });

    if (totalError) {
      console.error('[fetchAnalysisStats] total count error:', totalError);
      return null;
    }

    // COUNT is_scam = true
    const { count: scamCount, error: scamError } = await supabase
      .from('analysis_history')
      .select('*', { count: 'exact', head: true })
      .eq('is_scam', true);

    if (scamError) {
      console.error('[fetchAnalysisStats] scam count error:', scamError);
      return null;
    }

    return {
      totalAnalyses: totalAnalyses ?? 0,
      scamCount: scamCount ?? 0,
    };
  } catch (error) {
    console.error('[fetchAnalysisStats] unexpected error:', error);
    return null;
  }
}
