import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getAdminRequestContext } from '@/lib/supabase/auth';
import { jsonResponse } from '@/lib/api-helpers';
import { getClientIp } from '@/lib/ratelimit';
import { logAdminAction } from '@/lib/admin-audit';

export async function DELETE(request: Request): Promise<NextResponse> {
  const admin = await getAdminRequestContext();
  if (!admin) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('chat_messages')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  if (error) {
    console.error('[AdminChatMessages] delete error:', error);
    return jsonResponse({ error: 'Impossible de supprimer les conversations.' }, 500);
  }

  await logAdminAction(
    'chat.clear',
    'chat_messages',
    { adminUserId: admin.userId },
    getClientIp(request)
  );

  return jsonResponse({ message: 'Conversations supprimées.' }, 200);
}

export async function GET(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'DELETE' });
}

export async function POST(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'DELETE' });
}

export async function PUT(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'DELETE' });
}

export async function PATCH(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'DELETE' });
}