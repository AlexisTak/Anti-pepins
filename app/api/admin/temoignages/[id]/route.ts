import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { logAdminAction } from '@/lib/admin-audit';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const rlPatch = await checkRateLimit(getClientIp(req), { max: 50, windowMs: 60_000 });
    if (!rlPatch.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rlPatch.resetAt - Date.now()) / 1000)) } },
      );
    }

    const { id } = await params;
    const numId = Number(id);
    if (!numId) return NextResponse.json({ error: 'ID invalide' }, { status: 400 });

    const body = await req.json();
    const { status } = body;

    if (!status || typeof status !== 'string' || status.length > 50) {
      return NextResponse.json({ error: 'Statut requis' }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('temoignages')
      .update({ status })
      .eq('id', numId);

    if (error) throw error;

    await logAdminAction('update_temoignage_status', `temoignage:${numId}`, { status }, getClientIp(req));
    return NextResponse.json({ message: 'Statut mis à jour.' });
  } catch (error) {
    console.error('[admin/temoignages/[id] PATCH]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const rlDelete = await checkRateLimit(getClientIp(req), { max: 50, windowMs: 60_000 });
    if (!rlDelete.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rlDelete.resetAt - Date.now()) / 1000)) } },
      );
    }

    const { id } = await params;
    const numId = Number(id);
    if (!numId) return NextResponse.json({ error: 'ID invalide' }, { status: 400 });

    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from('temoignages').delete().eq('id', numId);
    if (error) throw error;

    await logAdminAction('delete_temoignage', `temoignage:${numId}`, undefined, getClientIp(req));
    return NextResponse.json({ message: 'Témoignage supprimé.' });
  } catch (error) {
    console.error('[admin/temoignages/[id] DELETE]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
