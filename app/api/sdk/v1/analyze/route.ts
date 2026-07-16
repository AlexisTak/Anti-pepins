/**
 * @file app/api/sdk/v1/analyze/route.ts
 *
 * Endpoint d'analyse pour le SDK Anti-Pépins.
 *
 * Authentification : Bearer Token (API key)
 * Rate limiting : par API key + IP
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
 *       "risk": "safe" | "low" | "suspicious" | "dangerous" | "critical",
 *       "scamTypes": string[],
 *       "recommendation": string,
 *       "actions": string[],
 *       "triggers": string[]
 *     }
 *   }
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  analyze,
  detectType,
  loadListsFromSupabase,
  addToHistory,
  SanitizationError,
} from '@/lib/analyzer';
import type { AnalyzableType, AnalysisResult } from '@/lib/analyzer';
import { checkRateLimit } from '@/lib/ratelimit';
import {
  validateApiKey,
  incrementUsageAndCheckQuota,
  isValidApiKeyFormat,
} from '@/lib/api-keys';

const VALID_TYPES = new Set<AnalyzableType>(['url', 'email', 'message', 'phone', 'text']);

// ─── Helpers de réponse ───────────────────────────────────────────────────────

function ok<T>(data: T): NextResponse {
  return NextResponse.json({ success: true, data });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: message }, { status });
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

/**
 * Extrait l'IP réelle du client — pour l'allowlist de sécurité uniquement.
 *
 * `X-Forwarded-For` et `X-Real-IP` sont posés par le CLIENT et donc
 * falsifiables à volonté (un attaquant envoie `X-Forwarded-For: <ip autorisée>`
 * et contourne l'allowlist). Seul `CF-Connecting-IP` est fiable : il est posé
 * par l'edge Cloudflare et écrasé, jamais transmis tel quel depuis le client.
 *
 * Retourne `undefined` si aucune source fiable n'est disponible — l'appelant
 * doit alors refuser (fail-closed) plutôt que de supposer une IP.
 */
function getClientIp(request: NextRequest): string | undefined {
  const cfConnectingIp = request.headers.get('cf-connecting-ip');
  return cfConnectingIp?.trim() || undefined;
}

// ─── Handler POST ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    await loadListsFromSupabase();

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

    // 4. Rate limiting par API key (glissant, 1 heure)
    const rateLimitKey = `sdk:analyze:apikey:${apikey.id}`;
    const rl = await checkRateLimit(rateLimitKey, {
      max: apikey.rate_limit ?? 1000,
      windowMs: 60_000,
    });

    if (!rl.allowed) {
      return err('Trop de requêtes. Veuillez réessayer dans une minute.', 429);
    }

    // 5. Parser le corps de la requête
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return err('Corps de requête JSON invalide', 400);
    }

    if (typeof body !== 'object' || body === null || !('value' in body)) {
      return err("Le champ 'value' est requis", 400);
    }

    const rawBody = body as Record<string, unknown>;
    const value = typeof rawBody['value'] === 'string' ? rawBody['value'] : null;

    if (!value || value.trim().length === 0) {
      return err("Le champ 'value' doit être une chaîne non vide", 400);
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
        context: typeof rawBody['context'] === 'string' ? rawBody['context'] : undefined,
      });
    } catch (error: unknown) {
      if (error instanceof SanitizationError) {
        return err(error.message, 400);
      }
      throw error;
    }

    // 7. Sauvegarder dans l'historique (optionnel, pour le dashboard dev)
    await addToHistory(
      result.analysisId,
      result.inputType,
      result.inputValue,
      result.score,
      result.risk,
      result.scamTypes,
    ).catch(console.error);

    // 8. Retourner le résultat
    return ok(result);

  } catch (error: unknown) {
    console.error('Erreur API POST /api/sdk/v1/analyze :', error);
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
      documentation: 'https://anti-pepins.biscuits-ia.com/docs/sdk',
    },
  });
}
