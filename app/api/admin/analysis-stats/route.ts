import { NextResponse } from 'next/server';
import { guardAdminRoute } from '@/lib/admin-route-guard';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(): Promise<NextResponse> {
  try {
    const guard = await guardAdminRoute({ scope: 'admin-analysis-stats:read', max: 100 });
    if (!guard.ok) return guard.response;

    const supabase = createServerSupabaseClient();

    const { data: rows, error: rowsError } = await supabase
      .from('analysis_history')
      .select('is_scam, risk, input_type');

    if (rowsError) throw rowsError;

    const all = rows ?? [];
    const total = all.length;
    const scamCount = all.filter((r) => r.is_scam).length;

    const riskBreakdown: Record<string, number> = {};
    for (const row of all) {
      const key = row.risk ?? 'unknown';
      riskBreakdown[key] = (riskBreakdown[key] ?? 0) + 1;
    }

    const typeBreakdown: Record<string, number> = {};
    for (const row of all) {
      const key = row.input_type ?? 'unknown';
      typeBreakdown[key] = (typeBreakdown[key] ?? 0) + 1;
    }

    return NextResponse.json({
      data: {
        totalAnalyses: total,
        scamCount,
        riskBreakdown,
        typeBreakdown,
      },
    });
  } catch (error) {
    console.error('[admin/analysis-stats GET]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
