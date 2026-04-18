import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getVolunteerRequestContext } from '@/lib/supabase/auth';
import { jsonResponse } from '@/lib/api-helpers';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { logAdminAction } from '@/lib/admin-audit';
import { SENDER_ROLE } from '@/types/chat';

const SESSION_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ReplySchema = z.object({
  text: z.string().trim().min(1, 'Message vide.').max(2000, 'Message trop long.'),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
): Promise<NextResponse> {
  const volunteer = await getVolunteerRequestContext();
  if (!volunteer) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const { allowed } = await checkRateLimit(`volunteer:chat:${getClientIp(request)}`, { max: 60, windowMs: 60_000 });
  if (!allowed) {
    return jsonResponse({ error: 'Trop de requêtes.' }, 429);
  }

  const { sessionId } = await params;
  if (!SESSION_ID_RE.test(sessionId)) {
    return jsonResponse({ error: 'Identifiant de session invalide.' }, 400);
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

  const message = {
    id: crypto.randomUUID(),
    sessionId,
    text: parsed.data.text,
    sender: SENDER_ROLE.ADMIN,
    timestamp: new Date().toISOString(),
  };

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('chat_messages').insert({
    id: message.id,
    session_id: message.sessionId,
    text: message.text,
    sender: message.sender,
    timestamp: message.timestamp,
  });

  if (error) {
    console.error('[VolunteerChatReply] Supabase error:', error);
    return jsonResponse({ error: "Impossible d'enregistrer la réponse." }, 500);
  }

  await logAdminAction(
    'chat.reply',
    sessionId,
    { volunteerUserId: volunteer.userId, messageId: message.id, volunteeerRole: volunteer.role },
    getClientIp(request)
  );

  return jsonResponse({ data: message }, 201);
}

export async function GET(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}

export async function PUT(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}

export async function PATCH(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}

export async function DELETE(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}
