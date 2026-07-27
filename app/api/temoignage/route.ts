export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';
import {
  isRawTemoignageInput,
  validateTemoignageInput,
  type TemoignageFieldErrors,
} from '@/lib/validation/temoignage';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorResponse(message: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

function sanitizeUserAgent(raw: string | null): string | null {
  if (raw === null) return null;
  return raw.replaceAll(/[\x00-\x1F\x7F]/g, '').slice(0, 512) || null;
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return errorResponse('Content-Type invalide. JSON requis.', 415);
    }

    const contentLength = request.headers.get('content-length');
    if (contentLength && Number.parseInt(contentLength, 10) > 32_768) {
      return errorResponse('Payload trop volumineux.', 413);
    }

    // Rate limiting distribué via Upstash (3 soumissions par heure par IP)
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`temoignage:${ip}`, { max: 3, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) {
      return errorResponse(
        'Trop de soumissions. Veuillez réessayer plus tard.',
        429,
        { retryAfter: Math.ceil((rl.resetAt - Date.now()) / 1000) }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return errorResponse('Corps de la requête invalide.', 400);
    }

    const turnstileToken = isRecord(rawBody) ? rawBody['turnstileToken'] : undefined;
    if (!isTurnstileToken(turnstileToken)) {
      return errorResponse('Captcha Turnstile requis.', 400);
    }

    const turnstileVerification = await verifyTurnstileToken(turnstileToken, ip, request);
    if (!turnstileVerification.success) {
      return errorResponse('Captcha invalide ou expiré.', 403, { details: turnstileVerification.errorCodes });
    }

    if (!isRawTemoignageInput(rawBody)) {
      const fieldErrors: TemoignageFieldErrors = {
        prenom: ['Le prénom est requis.'],
        age: ["L'âge est requis."],
        scamType: ["Le type d'arnaque est requis."],
        incidentDate: ["La date de l'incident est requise."],
        content: ['Le témoignage est requis.'],
      };
      return errorResponse('Données invalides.', 400, { fieldErrors });
    }

    const validation = validateTemoignageInput(rawBody);
    if (!validation.ok) {
      console.warn('[temoignage] validation échouée:', validation.fieldErrors);
      return errorResponse('Données invalides.', 400, { fieldErrors: validation.fieldErrors });
    }

    const data = validation.data;
    const supabase = createServerSupabaseClient();

    const { error: dbError } = await supabase.from('temoignages').insert({
      prenom:        data.prenom,
      age:           data.age,
      scam_type:     data.scamType,
      incident_date: data.incidentDate,
      content:       data.content,
      ip_address:    ip,
      user_agent:    sanitizeUserAgent(request.headers.get('user-agent')),
    });

    if (dbError) {
      console.error('[temoignage] erreur Supabase:', {
        code:    dbError.code,
        message: dbError.message,
        hint:    dbError.hint,
      });
      return errorResponse('Erreur lors de l\'enregistrement du témoignage.', 500);
    }

    return NextResponse.json(
      { success: true, message: 'Témoignage enregistré avec succès. Il sera publié après modération.' },
      { status: 201 }
    );
  } catch (err) {
    console.error('[temoignage] erreur inattendue:', err);
    return errorResponse('Erreur interne. Veuillez réessayer ultérieurement.', 500);
  }
}
