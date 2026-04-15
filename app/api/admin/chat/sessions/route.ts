import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getAdminRequestContext } from '@/lib/supabase/auth';
import { jsonResponse } from '@/lib/api-helpers';
import type { AdminChatSession, ChatMessage } from '@/types/chat';

function groupSessions(rows: Array<{ id: string; session_id: string; text: string; sender: string; timestamp: string }>): AdminChatSession[] {
  const sessions = new Map<string, AdminChatSession>();

  for (const row of rows) {
    const message: ChatMessage = {
      id: row.id,
      sessionId: row.session_id,
      text: row.text,
      sender: row.sender as ChatMessage['sender'],
      timestamp: row.timestamp,
    };

    const existing = sessions.get(row.session_id);
    sessions.set(row.session_id, {
      sessionId: row.session_id,
      messages: existing ? [...existing.messages, message] : [message],
      isUserTyping: false,
      lastActivity: row.timestamp,
    });
  }

  return Array.from(sessions.values()).sort(
    (left, right) => new Date(right.lastActivity).getTime() - new Date(left.lastActivity).getTime()
  );
}

export async function GET(): Promise<NextResponse> {
  const admin = await getAdminRequestContext();
  if (!admin) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('chat_messages')
    .select('id, session_id, text, sender, timestamp')
    .order('timestamp', { ascending: true });

  if (error) {
    console.error('[AdminChatSessions] Supabase error:', error);
    return jsonResponse({ error: 'Impossible de charger les conversations.' }, 500);
  }

  return jsonResponse({ data: groupSessions(data ?? []) }, 200);
}

export async function POST(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'GET' });
}

export async function PUT(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'GET' });
}

export async function PATCH(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'GET' });
}

export async function DELETE(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'GET' });
}