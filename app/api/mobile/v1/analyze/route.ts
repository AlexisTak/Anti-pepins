/**
 * @file app/api/mobile/v1/analyze/route.ts
 *
 * Analyse à la demande pour l'application mobile.
 *
 * Différences avec /api/analyze (web) :
 *  - Pas de Turnstile (widget web inutilisable en natif) → clé app + device id
 *    + rate limiting par appareil (voir lib/mobile/device.ts).
 *  - Surface volontairement réduite : analyse simple uniquement (pas d'actions
 *    admin, pas d'import/export, pas d'image en v1).
 *  - Versionnée (/v1/) : les releases mobiles passent par la review des stores,
 *    le contrat ne doit jamais casser sans bump de version.
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  mobileAnalyzeBodySchema,
  type MobileAnalyzeBody,
} from '@anti-pepins/shared';
import {
  analyze,
  detectType,
  loadListsFromSupabase,
  addToHistory,
  SanitizationError,
} from '@/lib/analyzer';
import type { AnalyzableType, AnalysisResult } from '@/lib/analyzer';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { authenticateMobileRequest, isMobileAuthError } from '@/lib/mobile/device';

const VALID_TYPES = new Set<AnalyzableType>(['url', 'email', 'message', 'phone', 'text']);

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = authenticateMobileRequest(request);
    if (isMobileAuthError(auth)) return auth;

    // Double rate limit : par appareil (clé principale) et par IP (garde-fou
    // contre la génération massive de device ids depuis une même machine).
    const ip = getClientIp(request);
    const [deviceRl, ipRl] = await Promise.all([
      checkRateLimit(`mobile:analyze:device:${auth.deviceId}`, { max: 10, windowMs: 60_000 }),
      checkRateLimit(`mobile:analyze:ip:${ip}`, { max: 60, windowMs: 60_000 }),
    ]);
    if (!deviceRl.allowed || !ipRl.allowed) {
      return err('Trop de requêtes. Veuillez réessayer dans une minute.', 429);
    }

    if (request.headers.get('content-type')?.includes('application/json') !== true) {
      return err("Content-Type 'application/json' requis.", 415);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return err('Corps de requête JSON invalide');
    }

    const parsed = mobileAnalyzeBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return err(firstIssue?.message ?? "Le champ 'value' est requis");
    }
    const body: MobileAnalyzeBody = parsed.data;

    const detectedType: AnalyzableType =
      body.type !== undefined ? body.type : detectType(body.value);

    if (!VALID_TYPES.has(detectedType)) {
      return err(`Type invalide. Types acceptés : ${[...VALID_TYPES].join(', ')}`);
    }
    const type = detectedType;

    await loadListsFromSupabase();

    let result: AnalysisResult;
    try {
      result = await analyze({ type, value: body.value, context: body.context });
    } catch (error: unknown) {
      if (error instanceof SanitizationError) return err(error.message);
      throw error;
    }

    await addToHistory(
      result.analysisId,
      result.inputType,
      result.inputValue,
      result.score,
      result.risk,
      result.scamTypes,
    );

    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    console.error('Erreur API POST /mobile/v1/analyze :', error);
    return err('Erreur interne du serveur', 500);
  }
}
