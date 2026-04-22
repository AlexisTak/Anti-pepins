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
      .from('newsletter_subscriptions')
      .select('id, email, is_active, subscribed_at, created_at')
      .order('subscribed_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ data });
  } catch (error) {
    console.error('[admin/newsletter GET]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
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

    const body = await req.json();
    const { id, is_active } = body;

    if (!id || typeof is_active !== 'boolean') {
      return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('newsletter_subscriptions')
      .update({ is_active, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;

    await logAdminAction('update_newsletter_subscription', `newsletter:${id}`, { is_active }, getClientIp(req));
    return NextResponse.json({ message: is_active ? 'Abonnement réactivé.' : 'Abonnement désactivé.' });
  } catch (error) {
    console.error('[admin/newsletter PATCH]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest): Promise<NextResponse> {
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

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID requis' }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from('newsletter_subscriptions').delete().eq('id', id);
    if (error) throw error;

    await logAdminAction('delete_newsletter_subscription', `newsletter:${id}`, undefined, getClientIp(req));
    return NextResponse.json({ message: 'Abonné supprimé.' });
  } catch (error) {
    console.error('[admin/newsletter DELETE]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
