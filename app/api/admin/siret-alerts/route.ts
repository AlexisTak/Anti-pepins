import { NextRequest, NextResponse } from 'next/server';
import { guardAdminRoute } from '@/lib/admin-route-guard';
import { getSiretMisuseAlerts, isContactSearchConfigured } from '@/lib/analyzer';

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const guard = await guardAdminRoute({ scope: 'admin-siret-alerts:list', max: 100 });
    if (!guard.ok) return guard.response;

    const limitParam = req.nextUrl.searchParams.get('limit');
    const limit = limitParam ? Number.parseInt(limitParam, 10) : 50;

    const data = await getSiretMisuseAlerts(Number.isFinite(limit) ? limit : 50);
    return NextResponse.json({ data, contactSearchConfigured: isContactSearchConfigured() });
  } catch (error) {
    console.error('[admin/siret-alerts GET]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
