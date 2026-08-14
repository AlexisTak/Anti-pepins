/**
 * @file app/api/mobile/v1/report/route.ts
 *
 * Signalement depuis l'app mobile Anti-Pépins (plan_mobile.md section 5, point 1).
 *
 * Réutilise la logique de app/api/report/ (mêmes champs, même table `reports`,
 * même boucle de rétroaction) mais sans Turnstile — un captcha web n'a pas de
 * sens en natif. À la place : authentification par clé API applicative (comme
 * /api/sdk/v1/analyze) + une limite par appareil, puisqu'il n'y a pas de captcha
 * pour freiner un abus automatisé.
 *
 * Authentification : Bearer Token (clé API applicative dédiée à l'app)
 *
 * Contrat API :
 *   POST /api/mobile/v1/report
 *   Authorization: Bearer ap_sk_...
 *
 *   Body:
 *   {
 *     "deviceId": string (uuid),
 *     "scamType": string,
 *     "incidentDate": string,
 *     "description": string (>= 20 caractères),
 *     "amount": number (optionnel),
 *     "contactEmail": string (optionnel)
 *   }
 *
 *   Réponse:
 *   { "success": true, "data": { "message": string } }
 */

import { NextRequest, NextResponse } from 'next/server';
import { getClientIp } from '@/lib/client-ip';
import { checkRateLimit } from '@/lib/rate-limit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { validateApiKey, incrementUsageAndCheckQuota, isValidApiKeyFormat } from '@/lib/api-keys';
import { isRawReportInput, validateReportInput } from '@/lib/validation/report';
import { recordReportEntities, loadListsFromSupabase } from '@/lib/analyzer';

const REPORTS_PER_MINUTE_PER_DEVICE = 3;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUS_BY_ERROR: Record<string, number> = {
  invalid_format: 400,
  not_found: 401,
  revoked: 403,
  expired: 403,
  domain_not_allowed: 403,
  ip_not_allowed: 403,
  quota_exceeded: 429,
  rate_limited: 429,
};

// ─── Helpers de réponse ───────────────────────────────────────────────────────

function ok<T>(data: T, status = 201): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: message }, { status });
}

function extractApiKey(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  return authHeader.slice(7);
}

function isValidDeviceId(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

function sanitizeUserAgent(raw: string | null): string | null {
  if (raw === null) return null;
  return raw.replaceAll(/[^\x20-\x7E]/g, '').slice(0, 512) || null;
}

// ─── Handler POST ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const apiKey = extractApiKey(request);
    if (!apiKey || !isValidApiKeyFormat(apiKey)) {
      return err('Clé API manquante ou invalide. Format attendu : Bearer ap_sk_...', 401);
    }

    const ip = getClientIp(request);
    const keyValidation = await validateApiKey(apiKey, { ip });
    if (!keyValidation.valid) {
      return err(keyValidation.message ?? 'Validation échouée', STATUS_BY_ERROR[keyValidation.error!] ?? 400);
    }

    const quotaResult = await incrementUsageAndCheckQuota(keyValidation.key.id);
    if (!quotaResult.success) {
      return err(quotaResult.error ?? 'Quota dépassé', 429);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return err('Corps de requête JSON invalide', 400);
    }

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return err('Corps de requête invalide.', 400);
    }
    const rawBody = body as Record<string, unknown>;

    if (!isValidDeviceId(rawBody['deviceId'])) {
      return err("Le champ 'deviceId' (UUID) est requis.", 400);
    }
    const deviceId = rawBody['deviceId'];

    const deviceLimit = checkRateLimit(`mobile-report:${deviceId}`, REPORTS_PER_MINUTE_PER_DEVICE);
    if (!deviceLimit.allowed) {
      return err('Trop de signalements depuis cet appareil. Réessayez dans une minute.', 429);
    }

    if (!isRawReportInput(rawBody)) {
      return err('Structure de données invalide.', 400);
    }

    const reportValidation = validateReportInput(rawBody);
    if (!reportValidation.ok) {
      return err(`Données invalides : ${reportValidation.errors.join(' ')}`, 422);
    }

    const supabase = createServerSupabaseClient();
    const { data: inserted, error: dbError } = await supabase
      .from('reports')
      .insert({
        scam_type: reportValidation.data.scamType,
        incident_date: reportValidation.data.incidentDate,
        description: reportValidation.data.description,
        amount: reportValidation.data.amount,
        contact_email: reportValidation.data.contactEmail,
        ip_address: ip,
        user_agent: sanitizeUserAgent(request.headers.get('user-agent')),
      })
      .select('id')
      .single();

    if (dbError) {
      console.error('[MobileReportAPI] Supabase error:', JSON.stringify(dbError));
      return err("Erreur lors de l'enregistrement. Veuillez réessayer.", 500);
    }

    // Boucle de rétroaction identique à /api/report — hors chemin critique.
    if (inserted?.id) {
      await loadListsFromSupabase();
      await recordReportEntities(
        inserted.id,
        reportValidation.data.description,
        reportValidation.data.contactEmail,
      ).catch((error) => {
        console.error('[MobileReportAPI] Boucle de rétroaction indisponible:', error);
      });
    }

    return ok({ message: 'Votre signalement a bien été envoyé.' });
  } catch (error: unknown) {
    console.error('[MobileReportAPI] Erreur inattendue:', error);
    return err('Erreur interne du serveur', 500);
  }
}

export async function GET(): Promise<NextResponse> {
  return err('Méthode non autorisée.', 405);
}
