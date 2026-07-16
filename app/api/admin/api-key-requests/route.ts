/**
 * @file app/api/admin/api-key-requests/route.ts
 *
 * Liste les demandes de clés API. Authentification : session admin Supabase requise.
 *
 * La table api_key_requests n'a pas de policy RLS de lecture pour anon/authenticated —
 * la lecture passe exclusivement par ce endpoint (service role, après vérification admin).
 */

import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

function ok<T>(data: T): NextResponse {
  return NextResponse.json({ success: true, data });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function GET(): Promise<NextResponse> {
  try {
    if (!(await isAdminRequest())) {
      return err('Accès réservé aux administrateurs', 403);
    }

    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('api_key_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erreur GET /api/admin/api-key-requests:', error);
      return err('Erreur lors de la récupération des demandes', 500);
    }

    return ok(data);
  } catch (error) {
    console.error('Erreur GET /api/admin/api-key-requests:', error);
    return err('Erreur interne du serveur', 500);
  }
}
