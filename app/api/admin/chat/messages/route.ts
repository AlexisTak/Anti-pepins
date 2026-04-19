import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { jsonResponse } from '@/lib/api-helpers';

export async function DELETE(): Promise<NextResponse> {
  if (!(await isAdminRequest())) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const supabase = createServerSupabaseClient();

  const { error } = await supabase
    .from('chat_messages')
    .delete()
    .not('id', 'is', null); // supprime toutes les lignes

  if (error) {
    console.error('[AdminChatMessages] Delete error:', error);
    return jsonResponse({ error: 'Impossible de supprimer les messages.' }, 500);
  }

  return jsonResponse({ success: true }, 200);
}

export async function GET(): Promise<NextResponse> {
  return jsonResponse({ error: 'Méthode non autorisée.' }, 405, { Allow: 'DELETE' });
}
