import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getAdminRequestContext } from '@/lib/supabase/auth';
import { jsonResponse, sanitizeInput } from '@/lib/api-helpers';
import { sendAdminReply } from '@/lib/admin-reply-email';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { logAdminAction } from '@/lib/admin-audit';

const ReplySchema = z.object({
  action: z.literal('reply'),
  subject: z.string().trim().min(3, 'Sujet trop court.').max(160, 'Sujet trop long.'),
  message: z.string().trim().min(10, 'Réponse trop courte.').max(5000, 'Réponse trop longue.'),
});

function parseId(rawId: string): number | null {
  const parsedId = Number.parseInt(rawId, 10);
  return Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;
}

async function ensureAdmin(): Promise<{ userId: string } | null> {
  const admin = await getAdminRequestContext();
  return admin ? { userId: admin.userId } : null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const admin = await ensureAdmin();
  if (!admin) return jsonResponse({ error: 'Non autorisé.' }, 401);

  const { allowed } = await checkRateLimit(`admin:report:${getClientIp(request)}`, { max: 30, windowMs: 60_000 });
  if (!allowed) return jsonResponse({ error: 'Trop de requêtes.' }, 429);

  const { id } = await params;
  const reportId = parseId(id);
  if (!reportId) {
    return jsonResponse({ error: 'Identifiant invalide.' }, 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Corps de requête invalide.' }, 400);
  }

  const parsed = ReplySchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ error: parsed.error.issues[0]?.message ?? 'Données invalides.' }, 400);
  }

  const supabase = createServerSupabaseClient();
  const { data: report, error: reportError } = await supabase
    .from('reports')
    .select('id, contact_email, scam_type, incident_date')
    .eq('id', reportId)
    .maybeSingle();

  if (reportError) {
    console.error('[AdminReportDetail] fetch error:', reportError);
    return jsonResponse({ error: 'Impossible de charger ce signalement.' }, 500);
  }

  if (!report) {
    return jsonResponse({ error: 'Signalement introuvable.' }, 404);
  }

  if (!report.contact_email) {
    return jsonResponse({ error: 'Aucune adresse email disponible pour répondre à ce signalement.' }, 400);
  }

  try {
    await sendAdminReply({
      to: report.contact_email,
      subject: sanitizeInput(parsed.data.subject),
      message: parsed.data.message,
      kind: 'report',
    });
  } catch (error) {
    console.error('[AdminReportDetail] send reply error:', error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Impossible d’envoyer la réponse.' },
      500
    );
  }

  const { error: updateError } = await supabase
    .from('reports')
    .update({ status: 'traité' })
    .eq('id', reportId);

  if (updateError) {
    console.error('[AdminReportDetail] update error:', updateError);
    return jsonResponse({ error: 'Réponse envoyée, mais le statut n’a pas pu être mis à jour.' }, 500);
  }

  await logAdminAction(
    'report.reply',
    String(reportId),
    { adminUserId: admin.userId, email: report.contact_email },
    getClientIp(request)
  );

  return jsonResponse({ message: 'Réponse envoyée au signalement.' }, 200);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const admin = await ensureAdmin();
  if (!admin) return jsonResponse({ error: 'Non autorisé.' }, 401);

  const { allowed } = await checkRateLimit(`admin:report:${getClientIp(_request)}`, { max: 30, windowMs: 60_000 });
  if (!allowed) return jsonResponse({ error: 'Trop de requêtes.' }, 429);

  const { id } = await params;
  const reportId = parseId(id);
  if (!reportId) {
    return jsonResponse({ error: 'Identifiant invalide.' }, 400);
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('reports')
    .delete()
    .eq('id', reportId)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('[AdminReportDetail] delete error:', error);
    return jsonResponse({ error: 'Impossible de supprimer ce signalement.' }, 500);
  }

  if (!data) {
    return jsonResponse({ error: 'Signalement introuvable.' }, 404);
  }

  await logAdminAction(
    'report.delete',
    String(reportId),
    { adminUserId: admin.userId },
    getClientIp(_request)
  );

  return jsonResponse({ message: 'Signalement supprimé.' }, 200);
}

export async function GET(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'PATCH, DELETE' });
}

export async function POST(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'PATCH, DELETE' });
}

export async function PUT(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'PATCH, DELETE' });
}