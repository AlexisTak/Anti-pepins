import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { jsonResponse } from '@/lib/api-helpers';

export async function GET(): Promise<NextResponse> {
  if (!(await isAdminRequest())) {
    return jsonResponse({ error: 'Non autorisé.' }, 401);
  }

  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('reports')
    .select(
      'id, scam_type, incident_date, description, amount, contact_email, need_help, receive_copy, status, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    console.error('[AdminReports] Supabase error:', error);
    return jsonResponse({ error: 'Impossible de charger les signalements.' }, 500);
  }

  return jsonResponse({ data }, 200);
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