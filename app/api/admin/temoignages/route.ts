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
    .from('temoignages')
    .select('id, prenom, age, scam_type, incident_date, status, created_at, content')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    console.error('[AdminTemoignages] Supabase error:', error);
    return jsonResponse({ error: 'Impossible de charger les témoignages.' }, 500);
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
