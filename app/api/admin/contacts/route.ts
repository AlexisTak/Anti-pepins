import { NextRequest, NextResponse } from 'next/server';
import { guardAdminRoute } from '@/lib/admin-route-guard';
import { getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { logAdminAction } from '@/lib/admin-audit';

export async function GET(): Promise<NextResponse> {
  try {
    const guard = await guardAdminRoute({ scope: 'admin-contacts:list', max: 100 });
    if (!guard.ok) return guard.response;

    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('contacts')
      .select('id, email, fullname, subject, message, status, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ data });
  } catch (error) {
    console.error('[admin/contacts GET]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const guard = await guardAdminRoute({ scope: 'admin-contacts:status', max: 50 });
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const { status, id } = body;

    if (!id || !status || typeof status !== 'string' || status.length > 50) {
      return NextResponse.json({ error: 'Paramètres manquants ou invalides.' }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('contacts')
      .update({ status })
      .eq('id', id);

    if (error) throw error;

    await logAdminAction('update_contact_status', `contact:${id}`, { status }, getClientIp(req));
    return NextResponse.json({ message: 'Statut mis à jour.' });
  } catch (error) {
    console.error('[admin/contacts POST]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
