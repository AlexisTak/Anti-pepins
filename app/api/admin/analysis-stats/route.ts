import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { fetchAnalysisStats } from '@/lib/admin/stats';
import { jsonResponse } from '@/lib/api-helpers';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return jsonResponse({ error: 'Non autorisé.' }, 401);
    }

    const stats = await fetchAnalysisStats();

    if (!stats) {
      return jsonResponse({ error: 'Impossible de charger les statistiques.' }, 500);
    }

    return jsonResponse({ data: stats }, 200);
  } catch (err) {
    console.error('[API] analysis-stats error:', err);
    return jsonResponse({ error: 'Erreur interne du serveur.' }, 500);
  }
}
