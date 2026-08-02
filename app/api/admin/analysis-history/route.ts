import { NextRequest, NextResponse } from 'next/server';
import { guardAdminRoute } from '@/lib/admin-route-guard';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const guard = await guardAdminRoute({ scope: 'admin-analysis-history:list', max: 100 });
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get('limit') ?? '100'), 500);
    const offset = Number(searchParams.get('offset') ?? '0');

    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('analysis_history')
      .select('id, input_type, input_value, is_scam, risk, score, scam_types, verification_count, reported, created_at')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return NextResponse.json({ data });
  } catch (error) {
    console.error('[admin/analysis-history GET]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
