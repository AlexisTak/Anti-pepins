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

  const { allowed } = await checkRateLimit(`admin:contact:${getClientIp(request)}`, { max: 30, windowMs: 60_000 });
  if (!allowed) return jsonResponse({ error: 'Trop de requêtes.' }, 429);

  const { id } = await params;
  const contactId = parseId(id);
  if (!contactId) {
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
  const { data: contact, error: contactError } = await supabase
    .from('contacts')
    .select('id, email, fullname, subject')
    .eq('id', contactId)
    .maybeSingle();

  if (contactError) {
    console.error('[AdminContactDetail] fetch error:', contactError);
    return jsonResponse({ error: 'Impossible de charger ce contact.' }, 500);
  }

  if (!contact) {
    return jsonResponse({ error: 'Contact introuvable.' }, 404);
  }

  try {
    await sendAdminReply({
      to: contact.email,
      subject: sanitizeInput(parsed.data.subject),
      message: parsed.data.message,
      kind: 'contact',
    });
  } catch (error) {
    console.error('[AdminContactDetail] send reply error:', error);
    return jsonResponse(
      { error: error instanceof Error ? error.message : 'Impossible d’envoyer la réponse.' },
      500
    );
  }

  const { error: updateError } = await supabase
    .from('contacts')
    .update({ status: 'traité' })
    .eq('id', contactId);

  if (updateError) {
    console.error('[AdminContactDetail] update error:', updateError);
    return jsonResponse({ error: 'Réponse envoyée, mais le statut n’a pas pu être mis à jour.' }, 500);
  }

  await logAdminAction(
    'contact.reply',
    String(contactId),
    { adminUserId: admin.userId, email: contact.email },
    getClientIp(request)
  );

  return jsonResponse({ message: 'Réponse envoyée au contact.' }, 200);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const admin = await ensureAdmin();
  if (!admin) return jsonResponse({ error: 'Non autorisé.' }, 401);

  const { allowed } = await checkRateLimit(`admin:contact:${getClientIp(_request)}`, { max: 30, windowMs: 60_000 });
  if (!allowed) return jsonResponse({ error: 'Trop de requêtes.' }, 429);

  const { id } = await params;
  const contactId = parseId(id);
  if (!contactId) {
    return jsonResponse({ error: 'Identifiant invalide.' }, 400);
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('contacts')
    .delete()
    .eq('id', contactId)
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('[AdminContactDetail] delete error:', error);
    return jsonResponse({ error: 'Impossible de supprimer ce contact.' }, 500);
  }

  if (!data) {
    return jsonResponse({ error: 'Contact introuvable.' }, 404);
  }

  await logAdminAction(
    'contact.delete',
    String(contactId),
    { adminUserId: admin.userId },
    getClientIp(_request)
  );

  return jsonResponse({ message: 'Contact supprimé.' }, 200);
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