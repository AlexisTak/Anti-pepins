import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { SENDER_ROLE } from '@/types/chat';

interface RouteParams {
  params: Promise<{ sessionId: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams): Promise<NextResponse> {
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

    const { sessionId } = await params;
    if (!sessionId?.trim()) {
      return NextResponse.json({ error: 'sessionId requis' }, { status: 400 });
    }

    const body = await req.json();
    const { text: rawText } = body;
    const rawTextTrimmed = typeof rawText === 'string' ? rawText.trim() : '';
    if (!rawTextTrimmed || rawTextTrimmed.length > 2000) {
      return NextResponse.json({ error: 'Message vide ou trop long' }, { status: 400 });
    }
    const text = rawTextTrimmed
      .replace(/</g, '')
      .replace(/>/g, '')
      .replace(/[\x00-\x1F\x7F]/g, '');

    const supabase = createServerSupabaseClient();
    const timestamp = new Date().toISOString();

    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        session_id: sessionId,
        sender: SENDER_ROLE.ADMIN,
        text,
        timestamp,
      })
      .select('id, session_id, sender, text, timestamp')
      .single();

    if (error) throw error;

    const message = {
      id: data.id,
      sessionId: data.session_id,
      sender: data.sender,
      text: data.text,
      timestamp: data.timestamp,
    };

    return NextResponse.json({ data: message });
  } catch (error) {
    console.error('[admin/chat/session/[sessionId]/reply POST]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
