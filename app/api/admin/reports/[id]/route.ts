import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { logAdminAction } from '@/lib/admin-audit';
import { sendAdminReply } from '@/lib/admin-reply-email';
import { sanitizeInput } from '@/lib/api-helpers';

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
    const { action, status, subject, message } = body;

    const supabase = createServerSupabaseClient();

    if (action === 'reply') {
      if (!subject?.trim() || !message?.trim()) {
        return NextResponse.json({ error: 'Sujet et message requis' }, { status: 400 });
      }

      const { data: report, error: fetchError } = await supabase
        .from('reports')
        .select('contact_email')
        .eq('id', numId)
        .maybeSingle();

      if (fetchError) throw fetchError;
      if (!report?.contact_email) {
        return NextResponse.json({ error: "Pas d'email pour ce signalement" }, { status: 400 });
      }

      await sendAdminReply({
        to: report.contact_email,
        subject: sanitizeInput(subject),
        message: sanitizeInput(message),
        kind: 'report',
      });

      const { error: updateError } = await supabase
        .from('reports')
        .update({ status: 'replied' })
        .eq('id', numId);
      if (updateError) throw updateError;

      await logAdminAction('reply_report', `report:${numId}`, { subject }, getClientIp(req));
      return NextResponse.json({ message: 'Réponse envoyée.' });
    }

    if (status) {
      const { error } = await supabase
        .from('reports')
        .update({ status })
        .eq('id', numId);
      if (error) throw error;
      await logAdminAction('update_report_status', `report:${numId}`, { status }, getClientIp(req));
      return NextResponse.json({ message: 'Statut mis à jour.' });
    }

    return NextResponse.json({ error: 'Action non reconnue' }, { status: 400 });
  } catch (error) {
    console.error('[admin/reports/[id] PATCH]', error);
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
    const { error } = await supabase.from('reports').delete().eq('id', numId);
    if (error) throw error;

    await logAdminAction('delete_report', `report:${numId}`, undefined, getClientIp(req));
    return NextResponse.json({ message: 'Signalement supprimé.' });
  } catch (error) {
    console.error('[admin/reports/[id] DELETE]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
