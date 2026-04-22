import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { AdminChatSession, ChatMessage } from '@/types/chat';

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

    const { data: sessions, error: sessErr } = await supabase
      .from('chat_sessions')
      .select('session_id, last_activity_at, created_at')
      .order('last_activity_at', { ascending: false })
      .limit(100);

    if (sessErr) throw sessErr;

    const sessionIds = (sessions ?? []).map((s) => s.session_id);

    if (sessionIds.length === 0) {
      return NextResponse.json({ data: [] });
    }

    const { data: messages, error: msgErr } = await supabase
      .from('chat_messages')
      .select('id, session_id, sender, text, timestamp')
      .in('session_id', sessionIds)
      .is('deleted_at', null)
      .order('timestamp', { ascending: true });

    if (msgErr) throw msgErr;

    const msgsBySession = new Map<string, ChatMessage[]>();
    for (const msg of messages ?? []) {
      if (!msgsBySession.has(msg.session_id)) {
        msgsBySession.set(msg.session_id, []);
      }
      msgsBySession.get(msg.session_id)!.push({
        id: msg.id,
        sessionId: msg.session_id,
        sender: msg.sender as ChatMessage['sender'],
        text: msg.text,
        timestamp: msg.timestamp,
      });
    }

    const data: AdminChatSession[] = (sessions ?? []).map((s) => ({
      sessionId: s.session_id,
      messages: msgsBySession.get(s.session_id) ?? [],
      lastActivity: s.last_activity_at,
      isUserTyping: false,
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error('[admin/chat/sessions GET]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
