export const runtime = 'edge';

import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isChatMessage, SENDER_ROLE } from '@/types/chat';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { jsonResponse as json } from '@/lib/api-helpers';
import {
  createOrGetChatSession,
  validateChatSessionSecret,
} from '@/lib/chat-session';

const MESSAGE_MAX_LEN = 2_000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`chat:${ip}`, { max: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return json(
      { error: 'Trop de requêtes.' },
      429,
      { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) },
    );
  }

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return json({ error: 'Content-Type invalide.' }, 415);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return json({ error: 'Corps de la requête invalide.' }, 400);
  }

  if (!isChatMessage(rawBody)) {
    return json({ error: 'Structure de données invalide.' }, 400);
  }

  // Réservé aux messages visiteurs anonymes
  if (rawBody.sender !== SENDER_ROLE.USER) {
    return json({ error: 'Non autorisé.' }, 403);
  }

  // Valider l'ID (format) et la longueur du texte
  if (!UUID_RE.test(rawBody.id)) {
    return json({ error: 'ID invalide.' }, 400);
  }
  if (!UUID_RE.test(rawBody.sessionId)) {
    return json({ error: 'Identifiant de session invalide.' }, 400);
  }

  if (rawBody.text.trim().length === 0 || rawBody.text.length > MESSAGE_MAX_LEN) {
    return json({ error: 'Message invalide.' }, 400);
  }

  try {
    // Créer ou récupérer la session avec secret côté serveur
    const sessionResult = await createOrGetChatSession(rawBody.sessionId);
    if ('error' in sessionResult) {
      return json({ error: sessionResult.error }, 500);
    }

    // Si c'est une session existante, exiger le secret fourni par le client
    if (!sessionResult.createdNow) {
      const providedSecret = request.headers.get('x-chat-session-secret');
      const isValid = await validateChatSessionSecret(rawBody.sessionId, providedSecret ?? undefined);
      if (!isValid) {
        return json({ error: 'Identifiant de session invalide ou expiré.' }, 403);
      }
    }

    // Insérer le message
    const supabase = createServerSupabaseClient();
    const { error: dbError } = await supabase.from('chat_messages').insert({
      id:         rawBody.id,
      session_id: rawBody.sessionId,
      text:       rawBody.text,
      sender:     rawBody.sender,
      timestamp:  new Date().toISOString(),
    });

    if (dbError) {
      console.error('[ChatMessageAPI] Supabase error:', JSON.stringify(dbError));
      return json({ error: 'Erreur lors de la sauvegarde.' }, 500);
    }

    // Pour une nouvelle session, retourner le secret au client
    const response = sessionResult.createdNow
      ? json({ ok: true, sessionSecret: sessionResult.sessionSecret }, 201)
      : json({ ok: true }, 201);

    return response;
  } catch (err) {
    console.error('[ChatMessageAPI] Unexpected error:', err);
    return json({ error: 'Erreur interne.' }, 500);
  }
}

export async function GET():    Promise<NextResponse> { return json({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' }); }
export async function PUT():    Promise<NextResponse> { return json({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' }); }
export async function DELETE(): Promise<NextResponse> { return json({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' }); }
export async function PATCH():  Promise<NextResponse> { return json({ error: 'Méthode non autorisée.' }, 405, { Allow: 'POST' }); }
