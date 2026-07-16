/**
 * @file app/api/admin/api-key-requests/[id]/route.ts
 *
 * Approuve ou rejette une demande de clé API. Authentification : session admin Supabase requise.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

function ok<T>(data: T): NextResponse {
  return NextResponse.json({ success: true, data });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    if (!(await isAdminRequest())) {
      return err('Accès réservé aux administrateurs', 403);
    }

    const { id } = await params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return err('Corps de requête JSON invalide', 400);
    }

    if (typeof body !== 'object' || body === null) {
      return err('Corps de requête invalide', 400);
    }

    const raw = body as Record<string, unknown>;
    const status = typeof raw['status'] === 'string' ? raw['status'] : null;

    if (status !== 'approved' && status !== 'rejected') {
      return err('Le champ status doit être "approved" ou "rejected"', 400);
    }

    const apiKeyId = typeof raw['apiKeyId'] === 'string' ? raw['apiKeyId'] : null;
    const reviewNotes = typeof raw['reviewNotes'] === 'string' ? raw['reviewNotes'] : null;

    const supabase = createServerSupabaseClient();

    const { error } = await supabase
      .from('api_key_requests')
      .update({
        status,
        reviewed_at: new Date().toISOString(),
        api_key_id: apiKeyId,
        review_notes: reviewNotes,
      })
      .eq('id', id);

    if (error) {
      console.error('Erreur PATCH /api/admin/api-key-requests/[id]:', error);
      return err('Erreur lors de la mise à jour de la demande', 500);
    }

    return ok({ message: 'Demande mise à jour avec succès' });
  } catch (error) {
    console.error('Erreur PATCH /api/admin/api-key-requests/[id]:', error);
    return err('Erreur interne du serveur', 500);
  }
}
