/**
 * @file app/api/admin/api-keys/route.ts
 *
 * CRUD (liste + création) pour les clés API SDK.
 * Authentification : session admin Supabase requise.
 *
 * Une clé API n'est liée à aucun compte utilisateur — seulement à un nom de
 * structure/organisation. Le panel admin liste donc TOUTES les clés.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/supabase/auth';
import { createApiKey, listApiKeys } from '@/lib/api-keys';

function ok<T>(data: T): NextResponse {
  return NextResponse.json({ success: true, data });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: message }, { status });
}

// ─── GET : Liste toutes les clés API ──────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  try {
    if (!(await isAdminRequest())) {
      return err('Accès réservé aux administrateurs', 403);
    }

    const keys = await listApiKeys();
    if (keys === null) {
      return err('Erreur lors de la récupération des clés', 500);
    }

    return ok(keys);
  } catch (error) {
    console.error('Erreur GET /api/admin/api-keys:', error);
    return err('Erreur interne du serveur', 500);
  }
}

// ─── POST : Crée une nouvelle clé API ─────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    if (!(await isAdminRequest())) {
      return err('Accès réservé aux administrateurs', 403);
    }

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

    const name = typeof raw['name'] === 'string' && raw['name'].trim().length > 0
      ? raw['name'].trim()
      : null;
    if (!name) {
      return err('Le nom de la structure est requis', 400);
    }

    const allowedDomains = Array.isArray(raw['allowedDomains'])
      ? raw['allowedDomains'].filter((d): d is string => typeof d === 'string')
      : undefined;
    const allowedIps = Array.isArray(raw['allowedIps'])
      ? raw['allowedIps'].filter((d): d is string => typeof d === 'string')
      : undefined;
    const rateLimit = typeof raw['rateLimit'] === 'number' ? raw['rateLimit'] : 1000;
    const quotaDaily = typeof raw['quotaDaily'] === 'number' ? raw['quotaDaily'] : 10000;
    const quotaMonthly = typeof raw['quotaMonthly'] === 'number' ? raw['quotaMonthly'] : 100000;

    const expiresAt = raw['expiresAt'] === null ? undefined :
      typeof raw['expiresAt'] === 'string' ? new Date(raw['expiresAt']) : undefined;

    const result = await createApiKey({
      name,
      allowedDomains,
      allowedIps,
      rateLimit,
      quotaDaily,
      quotaMonthly,
      expiresAt,
    });

    if (!result) {
      return err('Échec de la création de la clé API', 500);
    }

    return ok(result);
  } catch (error) {
    console.error('Erreur POST /api/admin/api-keys:', error);
    return err('Erreur interne du serveur', 500);
  }
}
