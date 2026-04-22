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

    await checkRateLimit(getClientIp(req), { max: 100, windowMs: 60_000 });

    const { sessionId } = await params;
    if (!sessionId?.trim()) {
      return NextResponse.json({ error: 'sessionId requis' }, { status: 400 });
    }

    const body = await req.json();
    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) {
      return NextResponse.json({ error: 'Message vide' }, { status: 400 });
    }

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
    return NextResponse.json(
      { error: 'Erreur serveur', message: error instanceof Error ? error.message : 'Unknown' },
      { status: 500 }
    );
  }
}
