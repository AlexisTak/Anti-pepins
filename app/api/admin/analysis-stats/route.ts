import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { fetchAnalysisStats } from '@/lib/admin/stats';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    // Vérifier l'authentification admin
    const isAdmin = await isAdminRequest();
    if (!isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Récupérer et agréger les stats
    const stats = await fetchAnalysisStats();

    if (!stats) {
      return NextResponse.json(
        { error: 'Failed to fetch stats' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: stats });
  } catch (err) {
    console.error('[API] analysis-stats error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
