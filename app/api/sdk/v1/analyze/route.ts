/**
 * @file app/api/sdk/v1/analyze/route.ts
 *
 * Endpoint d'analyse pour le SDK Anti-Pépins.
 *
 * Authentification : Bearer Token (API key)
 * Quotas : locaux à chaque instance ; plafonds globaux à la passerelle.
 *
 * Contrat API :
 *   POST /api/sdk/v1/analyze
 *   Authorization: Bearer ap_sk_...
 *
 *   Body:
 *   {
 *     "type": "url" | "email" | "phone" | "message" | "text",
 *     "value": string,
 *     "context": string (optionnel)
 *   }
 *
 *   Réponse:
 *   {
 *     "success": true,
 *     "data": {
 *       "analysisId": string,
 *       "inputType": string,
 *       "inputValue": string,
 *       "score": number,
 *       "risk": "uncertain" | "safe" | "low" | "suspicious" | "dangerous" | "critical",
 *       "scamTypes": string[],
 *       "recommendation": string,
 *       "actions": string[],
 *       "triggers": string[]
 *     }
 *   }
 */

import { NextRequest, NextResponse } from 'next/server';
import { SITE_URL } from "@/lib/seo/site-url";
import { readBoundedJson } from '@/lib/analyzer/read-bounded-json';
import {
  analyze,
  detectType,
  SanitizationError,
} from '@/lib/analyzer';
import type { AnalyzableType, AnalysisResult } from '@/lib/analyzer';
import {
  validateApiKey,
  incrementUsageAndCheckQuota,
  isValidApiKeyFormat,
  isSdkAnalysisEnabled,
} from '@/lib/api-keys';

const NO_STORE = { 'Cache-Control': 'private, no-store' };
const MAX_BODY_BYTES = 96 * 1024;
const MAX_VALUE_LENGTH = 10_000;
const MAX_CONTEXT_LENGTH = 5_000;

const VALID_TYPES = new Set<AnalyzableType>(['url', 'email', 'message', 'phone', 'text']);

// ─── Helpers de réponse ───────────────────────────────────────────────────────

function ok<T>(data: T): NextResponse {
  return NextResponse.json({ success: true, data }, { headers: NO_STORE });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: message }, { status, headers: NO_STORE });
}

// ─── Extraction de l'API key ──────────────────────────────────────────────────

/**
 * Extrait l'API key de l'en-tête Authorization.
 * Format attendu : "Bearer ap_sk_..."
 */
function extractApiKey(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7); // "Bearer ".length === 7
}

/**
 * Extrait le domaine depuis l'en-tête Origin ou Referer.
 */
function extractDomain(request: NextRequest): string | undefined {
  const origin = request.headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).hostname;
    } catch {
      return undefined;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return new URL(referer).hostname;
    } catch {
      return undefined;
    }
  }

  return undefined;
}

/** L’en-tête Cloudflare n’est utilisable que si l’exploitant a isolé l’origine. */
function getClientIp(request: NextRequest): string | undefined {
  if (process.env.SDK_TRUST_CF_CONNECTING_IP !== 'true') return undefined;
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  return cfConnectingIp?.trim() || undefined;
}

// ─── Handler POST ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    if (!isSdkAnalysisEnabled()) return err("L’analyse distante via SDK n’est pas activée.", 503);

    // 1. Extraire et valider l'API key
    const apiKey = extractApiKey(request);
    if (!apiKey || !isValidApiKeyFormat(apiKey)) {
      return err('Clé API manquante ou invalide. Format attendu : Bearer ap_sk_...', 401);
    }

    // 2. Valider la clé (domaine, IP, quotas)
    const domain = extractDomain(request);
    const ip = getClientIp(request);

    const validation = await validateApiKey(apiKey, { domain, ip });
    if (!validation.valid) {
      const statusMap: Record<NonNullable<typeof validation.error>, number> = {
        invalid_format: 400,
        not_found: 401,
        revoked: 403,
        expired: 403,
        domain_not_allowed: 403,
        ip_not_allowed: 403,
        quota_exceeded: 429,
        rate_limited: 429,
      };
      return err(validation.message ?? 'Validation échouée', statusMap[validation.error!] ?? 400);
    }

    const apikey = validation.key;

    // 3. Incrémenter l'usage et vérifier les quotas AVANT l'analyse
    // (atomique, échoue si quota dépassé — pas de service gratuit)
    const quotaResult = await incrementUsageAndCheckQuota(apikey.id);
    if (!quotaResult.success) {
      return err(quotaResult.error ?? 'Quota dépassé', 429);
    }

    // 4. Parser le corps après réservation des quotas locaux.
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '')) {
      return err('Content-Type invalide. Attendu : application/json', 415);
    }
    const parsedBody = await readBoundedJson(request, MAX_BODY_BYTES);
    if (!parsedBody.ok) {
      return parsedBody.status === 413
        ? err('Corps de requête trop volumineux', 413)
        : err('Corps de requête JSON invalide', 400);
    }
    const body = parsedBody.value;

    if (typeof body !== 'object' || body === null || !('value' in body)) {
      return err("Le champ 'value' est requis", 400);
    }

    const rawBody = body as Record<string, unknown>;
    const value = typeof rawBody['value'] === 'string' ? rawBody['value'] : null;

    if (!value || value.trim().length === 0) {
      return err("Le champ 'value' doit être une chaîne non vide", 400);
    }

    const context = rawBody['context'];
    if (context !== undefined && typeof context !== 'string') return err('Contexte invalide', 400);
    if (value.length > MAX_VALUE_LENGTH || (typeof context === 'string' && context.length > MAX_CONTEXT_LENGTH)) {
      return err('Contenu ou contexte trop volumineux', 413);
    }

    // 5. Déterminer le type d'analyse
    const rawType = rawBody['type'];
    const type: AnalyzableType =
      typeof rawType === 'string' && VALID_TYPES.has(rawType as AnalyzableType)
        ? (rawType as AnalyzableType)
        : detectType(value);

    // 6. Analyser
    let result: AnalysisResult;
    try {
      result = await analyze({
        type,
        value,
        context,
      });
    } catch (error: unknown) {
      if (error instanceof SanitizationError) {
        return err(error.message, 400);
      }
      throw error;
    }

    return ok(result);

  } catch {
    console.error('[sdk-analyze] unavailable');
    return err('Erreur interne du serveur', 500);
  }
}

// ─── Handler GET (démo / test) ────────────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    success: true,
    data: {
      message: 'SDK Anti-Pépins API v1',
      endpoints: {
        analyze: 'POST /api/sdk/v1/analyze',
        config: 'GET /api/sdk/v1/config',
      },
      documentation: `${SITE_URL}/docs/sdk`,
    },
  });
}
