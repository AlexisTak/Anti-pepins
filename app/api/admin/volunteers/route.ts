import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { logAdminAction } from '@/lib/admin-audit';

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const rl = await checkRateLimit(getClientIp(req), { max: 100, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) } },
      );
    }

    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('volunteer_applications')
      .select('id, first_name, last_name, email, phone, experience, availability, motivation, ip_address, user_agent, created_at, reviewed, status')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ data });
  } catch (error) {
    console.error('[admin/volunteers GET]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest): Promise<NextResponse> {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const rl2 = await checkRateLimit(getClientIp(req), { max: 50, windowMs: 60_000 });
    if (!rl2.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl2.resetAt - Date.now()) / 1000)) } },
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID requis' }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('volunteer_applications')
      .delete()
      .eq('id', id);

    if (error) throw error;

    await logAdminAction('delete_volunteer_application', `volunteer_application:${id}`, undefined, getClientIp(req));
    return NextResponse.json({ message: 'Candidature supprimée.' });
  } catch (error) {
    console.error('[admin/volunteers DELETE]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const rl3 = await checkRateLimit(getClientIp(req), { max: 50, windowMs: 60_000 });
    if (!rl3.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl3.resetAt - Date.now()) / 1000)) } },
      );
    }

    const body = await req.json();
    const { action, volunteerId, status } = body;

    if (action !== 'update-status' || !volunteerId || !status || typeof status !== 'string' || status.length > 50) {
      return NextResponse.json({ error: 'Paramètres manquants ou invalides.' }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('volunteer_applications')
      .update({ status })
      .eq('id', volunteerId);

    if (error) throw error;

    await logAdminAction('update_volunteer_status', `volunteer_application:${volunteerId}`, { status }, getClientIp(req));
    return NextResponse.json({ message: 'Statut mis à jour.' });
  } catch (error) {
    console.error('[admin/volunteers POST]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
