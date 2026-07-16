/**
 * @file app/api/admin/api-keys/[id]/route.ts
 *
 * Actions sur une clé API précise : révocation, renouvellement, mise à jour.
 * Authentification : session admin Supabase requise.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import {
  revokeApiKey,
  updateApiKey,
  getApiKeyById,
  deleteApiKey,
} from '@/lib/api-keys';
import { createServerSupabaseClient } from '@/lib/supabase/server';

function ok<T>(data: T): NextResponse {
  return NextResponse.json({ success: true, data });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: message }, { status });
}

// ─── PATCH /api/admin/api-keys/:id ────────────────────────────────────────────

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
    const action = typeof raw['action'] === 'string' ? raw['action'] : null;

    const existingKey = await getApiKeyById(id);
    if (!existingKey) {
      return err('Clé API introuvable', 404);
    }

    if (action === 'revoke') {
      const success = await revokeApiKey(id);
      if (!success) {
        return err('Échec de la révocation', 500);
      }
      return ok({ message: 'Clé révoquée avec succès' });
    }

    if (action === 'renew') {
      const expiresAt = typeof raw['expiresAt'] === 'string' ? new Date(raw['expiresAt']) : null;
      const isActive = typeof raw['is_active'] === 'boolean' ? raw['is_active'] : true;

      const success = await updateApiKey(id, { expiresAt });

      if (success && isActive !== existingKey.is_active) {
        const supabase = createServerSupabaseClient();
        await supabase
          .from('api_keys')
          .update({ is_active: isActive })
          .eq('id', id);
      }

      if (!success) {
        return err('Échec du renouvellement', 500);
      }
      return ok({ message: 'Clé renouvelée avec succès' });
    }

    // Mise à jour générique
    const updates: Record<string, unknown> = {};
    if (typeof raw['name'] === 'string') updates.name = raw['name'];
    if (Array.isArray(raw['allowedDomains'])) {
      updates.allowedDomains = raw['allowedDomains'].filter((d): d is string => typeof d === 'string');
    }
    if (Array.isArray(raw['allowedIps'])) {
      updates.allowedIps = raw['allowedIps'].filter((d): d is string => typeof d === 'string');
    }
    if (typeof raw['rateLimit'] === 'number') updates.rateLimit = raw['rateLimit'];
    if (typeof raw['quotaDaily'] === 'number') updates.quotaDaily = raw['quotaDaily'];
    if (typeof raw['quotaMonthly'] === 'number') updates.quotaMonthly = raw['quotaMonthly'];
    if (raw['expiresAt'] === null || typeof raw['expiresAt'] === 'string') {
      updates.expiresAt = raw['expiresAt'] === null ? null : new Date(raw['expiresAt'] as string);
    }

    const success = await updateApiKey(id, updates);
    if (!success) {
      return err('Échec de la mise à jour', 500);
    }

    return ok({ message: 'Clé mise à jour avec succès' });
  } catch (error) {
    console.error('Erreur PATCH /api/admin/api-keys/[id]:', error);
    return err('Erreur interne du serveur', 500);
  }
}

// ─── DELETE /api/admin/api-keys/:id ───────────────────────────────────────────

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    if (!(await isAdminRequest())) {
      return err('Accès réservé aux administrateurs', 403);
    }

    const { id } = await params;

    const existingKey = await getApiKeyById(id);
    if (!existingKey) {
      return err('Clé API introuvable', 404);
    }

    const success = await deleteApiKey(id);
    if (!success) {
      return err('Échec de la suppression', 500);
    }

    return ok({ message: 'Clé supprimée avec succès' });
  } catch (error) {
    console.error('Erreur DELETE /api/admin/api-keys/[id]:', error);
    return err('Erreur interne du serveur', 500);
  }
}
