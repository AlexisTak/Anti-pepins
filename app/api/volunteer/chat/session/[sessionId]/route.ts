import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getVolunteerRequestContext } from '@/lib/supabase/auth';
import { jsonResponse } from '@/lib/api-helpers';

const SESSION_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
): Promise<NextResponse> {
  const volunteer = await getVolunteerRequestContext();
  if (!volunteer) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const { sessionId } = await params;
  if (!SESSION_ID_RE.test(sessionId)) {
    return jsonResponse({ error: 'Identifiant de session invalide.' }, 400);
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('chat_messages')
    .select('id, session_id, text, sender, timestamp')
    .eq('session_id', sessionId)
    .order('timestamp', { ascending: true });

  if (error) {
    console.error('[VolunteerChatSession] Supabase error:', error);
    return jsonResponse({ error: 'Impossible de charger cette conversation.' }, 500);
  }

  const messages = (data ?? []).map((row) => ({
    id: row.id,
    sessionId: row.session_id,
    text: row.text,
    sender: row.sender,
    timestamp: row.timestamp,
  }));

  return jsonResponse({ data: { sessionId, messages } }, 200);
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
