export const runtime = 'nodejs';

import { NextResponse } from 'next/server';
import { getAdminRequestContext } from '@/lib/supabase/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { jsonResponse as json } from '@/lib/api-helpers';

export async function GET(request: Request): Promise<NextResponse> {
  const adminContext = await getAdminRequestContext();

  if (!adminContext) {
    return json({ error: 'Accès refusé.' }, 403);
  }

  try {
    const supabase = createServerSupabaseClient();

    const { data, error: dbError } = await supabase
      .from('volunteer_applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (dbError) {
      console.error('[AdminVolunteerAPI] Supabase error:', JSON.stringify(dbError));
      return json({ error: 'Erreur lors du chargement des données.' }, 500);
    }

    return json({ data: data ?? [] }, 200);
  } catch (err) {
    console.error('[AdminVolunteerAPI] Unexpected error:', err);
    return json({ error: 'Erreur interne du serveur.' }, 500);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const adminContext = await getAdminRequestContext();

  if (!adminContext) {
    return json({ error: 'Accès refusé.' }, 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Corps de la requête invalide.' }, 400);
  }

  if (typeof body !== 'object' || body === null) {
    return json({ error: 'Structure de données invalide.' }, 400);
  }

  const action = (body as Record<string, unknown>).action;
  const volunteerId = (body as Record<string, unknown>).volunteerId;
  const statusValue = (body as Record<string, unknown>).status;

  if (action === 'update-status' && typeof volunteerId === 'string' && typeof statusValue === 'string') {
    const validStatuses = ['pending', 'accepted', 'rejected'];
    if (!validStatuses.includes(statusValue)) {
      return json({ error: 'Statut invalide.' }, 400);
    }

    try {
      const supabase = createServerSupabaseClient();

      const { error: dbError } = await supabase
        .from('volunteer_applications')
        .update({ status: statusValue, reviewed: true })
        .eq('id', volunteerId);

      if (dbError) {
        console.error('[AdminVolunteerAPI] Update error:', JSON.stringify(dbError));
        return json({ error: 'Erreur lors de la mise à jour.' }, 500);
      }

      return json({ success: true, message: `Statut mis à jour: ${statusValue}` }, 200);
    } catch (err) {
      console.error('[AdminVolunteerAPI] Update error:', err);
      return json({ error: 'Erreur lors de la mise à jour.' }, 500);
    }
  }

  return json({ error: 'Action invalide.' }, 400);
}

export async function DELETE(request: Request): Promise<NextResponse> {
  const adminContext = await getAdminRequestContext();

  if (!adminContext) {
    return json({ error: 'Accès refusé.' }, 403);
  }

  const url = new URL(request.url);
  const volunteerId = url.searchParams.get('id');

  if (!volunteerId) {
    return json({ error: 'ID manquant.' }, 400);
  }

  try {
    const supabase = createServerSupabaseClient();

    const { error: dbError } = await supabase
      .from('volunteer_applications')
      .delete()
      .eq('id', volunteerId);

    if (dbError) {
      console.error('[AdminVolunteerAPI] Delete error:', JSON.stringify(dbError));
      return json({ error: 'Erreur lors de la suppression.' }, 500);
    }

    return json({ success: true, message: 'Candidature supprimée.' }, 200);
  } catch (err) {
    console.error('[AdminVolunteerAPI] Delete error:', err);
    return json({ error: 'Erreur lors de la suppression.' }, 500);
  }
}
