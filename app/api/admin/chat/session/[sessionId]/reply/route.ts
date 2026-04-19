import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { jsonResponse, sanitizeInput } from '@/lib/api-helpers';
import { SENDER_ROLE, type ChatMessage } from '@/types/chat';

const MESSAGE_MAX_LEN = 2_000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
): Promise<NextResponse> {
  if (!(await isAdminRequest())) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return jsonResponse({ error: 'Content-Type invalide.' }, 415);
  }

  const { sessionId } = await params;

  if (!UUID_RE.test(sessionId)) {
    return jsonResponse({ error: 'Identifiant de session invalide.' }, 400);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Corps de la requête invalide.' }, 400);
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    typeof (body as Record<string, unknown>).text !== 'string'
  ) {
    return jsonResponse({ error: 'Structure de données invalide.' }, 400);
  }

  const rawText = (body as Record<string, string>).text;
  const text = sanitizeInput(rawText);

  if (text.length === 0 || rawText.length > MESSAGE_MAX_LEN) {
    return jsonResponse({ error: 'Message invalide.' }, 400);
  }

  const supabase = createServerSupabaseClient();

  // Vérifie que la session existe et n'est pas expirée
  const { data: session, error: sessionError } = await supabase
    .from('chat_sessions')
    .select('session_id')
    .eq('session_id', sessionId)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (sessionError) {
    console.error('[AdminReply] Session check error:', sessionError);
    return jsonResponse({ error: 'Erreur lors de la vérification de la session.' }, 500);
  }

  if (!session) {
    return jsonResponse({ error: 'Session introuvable ou expirée.' }, 404);
  }

  const message: ChatMessage = {
    id: crypto.randomUUID(),
    sessionId,
    text,
    sender: SENDER_ROLE.ADMIN,
    timestamp: new Date().toISOString(),
  };

  const { error: insertError } = await supabase.from('chat_messages').insert({
    id: message.id,
    session_id: message.sessionId,
    text: message.text,
    sender: message.sender,
    timestamp: message.timestamp,
  });

  if (insertError) {
    console.error('[AdminReply] Insert error:', insertError);
    return jsonResponse({ error: 'Impossible d\'enregistrer le message.' }, 500);
  }

  // Met à jour last_activity_at de la session
  await supabase
    .from('chat_sessions')
    .update({ last_activity_at: message.timestamp })
    .eq('session_id', sessionId);

  return jsonResponse({ data: message }, 201);
}

export async function GET(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' });
}
