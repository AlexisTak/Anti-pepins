import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { logAdminAction } from '@/lib/admin-audit';

export async function DELETE(req: NextRequest): Promise<NextResponse> {
  try {
    const isAdmin = await isAdminRequest();
    if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const rl = await checkRateLimit(getClientIp(req), { max: 10, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) } },
      );
    }

    const supabase = createServerSupabaseClient();

    const now = new Date().toISOString();
    const { error } = await supabase
      .from('chat_messages')
      .update({ deleted_at: now })
      .is('deleted_at', null);

    if (error) throw error;

    await logAdminAction('clear_all_chat_messages', 'chat_messages', undefined, getClientIp(req));
    return NextResponse.json({ message: 'Tous les messages ont été effacés.' });
  } catch (error) {
    console.error('[admin/chat/messages DELETE]', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
