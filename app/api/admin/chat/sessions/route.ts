import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { jsonResponse } from '@/lib/api-helpers';
import { SENDER_ROLE, type AdminChatSession, type ChatMessage } from '@/types/chat';

export async function GET(): Promise<NextResponse> {
  if (!(await isAdminRequest())) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const supabase = createServerSupabaseClient();

  // Récupère toutes les sessions actives (non expirées) avec leurs messages
  const { data: sessions, error: sessionsError } = await supabase
    .from('chat_sessions')
    .select('session_id, created_at, last_activity_at')
    .gt('expires_at', new Date().toISOString())
    .order('last_activity_at', { ascending: false })
    .limit(100);

  if (sessionsError) {
    console.error('[AdminChatSessions] Supabase sessions error:', sessionsError);
    return jsonResponse({ error: 'Impossible de charger les sessions.' }, 500);
  }

  if (!sessions || sessions.length === 0) {
    return jsonResponse({ data: [] }, 200);
  }

  const sessionIds = sessions.map((s) => s.session_id);

  const { data: messages, error: messagesError } = await supabase
    .from('chat_messages')
    .select('id, session_id, text, sender, timestamp')
    .in('session_id', sessionIds)
    .is('deleted_at', null)
    .order('timestamp', { ascending: true });

  if (messagesError) {
    console.error('[AdminChatSessions] Supabase messages error:', messagesError);
    return jsonResponse({ error: 'Impossible de charger les messages.' }, 500);
  }

  // Regroupe les messages par session
  const messagesBySession = new Map<string, ChatMessage[]>();
  for (const msg of messages ?? []) {
    const list = messagesBySession.get(msg.session_id) ?? [];
    list.push({
      id: msg.id,
      sessionId: msg.session_id,
      text: msg.text,
      sender: msg.sender as typeof SENDER_ROLE[keyof typeof SENDER_ROLE],
      timestamp: msg.timestamp,
    });
    messagesBySession.set(msg.session_id, list);
  }

  const result: AdminChatSession[] = sessions.map((s) => ({
    sessionId: s.session_id,
    messages: messagesBySession.get(s.session_id) ?? [],
    isUserTyping: false,
    lastActivity: s.last_activity_at,
  }));

  return jsonResponse({ data: result }, 200);
}

export async function POST(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'GET' });
}
