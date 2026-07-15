/**
 * @file app/api/mobile/v1/report/route.ts
 *
 * Signalement d'une analyse depuis l'application mobile.
 * Reprend la logique de l'action 'report' de /api/analyze, sans Turnstile
 * (remplacé par clé app + device id + rate limiting par appareil).
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  mobileReportBodySchema,
  MOBILE_LIMITS,
  type MobileReportBody,
} from '@anti-pepins/shared';
import {
  getHistoryById,
  markAsReported,
  addReportedScam,
} from '@/lib/analyzer';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { authenticateMobileRequest, isMobileAuthError } from '@/lib/mobile/device';

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** Retire balises HTML et caractères de contrôle avant stockage. */
function sanitizeDetails(raw: string): string {
  const withoutTags = raw.replace(/<[^>]*>/g, '');
  let cleaned = '';
  for (const char of withoutTags) {
    const code = char.charCodeAt(0);
    const isControl = code < 32 || code === 127;
    if (!isControl || char === '\n' || char === '\t') cleaned += char;
  }
  return cleaned.trim().slice(0, MOBILE_LIMITS.details);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = authenticateMobileRequest(request);
    if (isMobileAuthError(auth)) return auth;

    const ip = getClientIp(request);
    const [deviceRl, ipRl] = await Promise.all([
      checkRateLimit(`mobile:report:device:${auth.deviceId}`, { max: 5, windowMs: 60_000 }),
      checkRateLimit(`mobile:report:ip:${ip}`, { max: 30, windowMs: 60_000 }),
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

    const parsed = mobileReportBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return err(firstIssue?.message ?? "Le champ 'analysisId' est requis");
    }
    const body: MobileReportBody = parsed.data;

    const analysis = await getHistoryById(body.analysisId);
    if (analysis === undefined) {
      return err('Analyse introuvable.', 404);
    }

    await markAsReported(body.analysisId);
    await addReportedScam(
      analysis.inputValue,
      analysis.inputType,
      analysis.score,
      analysis.scamTypes,
      body.details !== undefined && body.details.trim().length > 0
        ? sanitizeDetails(body.details)
        : 'Signalement utilisateur (mobile)',
    );

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'Signalement enregistré avec succès',
    });
  } catch (error: unknown) {
    console.error('Erreur API POST /mobile/v1/report :', error);
    return err('Erreur interne du serveur', 500);
  }
}
