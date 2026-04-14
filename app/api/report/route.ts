export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';
import { sanitizeInput as sanitizeString } from '@/lib/api-helpers';

const SCAM_TYPES = [
  'phishing', 'romance', 'fake-shop', 'investment',
  'tech-support', 'sms-livraison', 'lottery', 'fake-job',
  'identity', 'harassment', 'autre',
] as const;

const TemoignageSchema = z.object({
  prenom: z
    .string()
    .min(1,  'Le prénom est requis')
    .max(50, 'Le prénom ne peut pas dépasser 50 caractères')
    .transform(sanitizeString)
    .refine((v) => v.length >= 1, 'Le prénom ne peut pas être vide après nettoyage'),

  age: z
    .number()
    .int("L'âge doit être un entier")
    .min(10, "L'âge minimum est 10 ans")
    .max(120, "L'âge maximum est 120 ans"),

  scamType: z.enum(SCAM_TYPES),

  incidentDate: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Date invalide')
    .refine((v) => {
      const date    = new Date(v);
      const now     = new Date();
      const minDate = new Date('2000-01-01');
      return date >= minDate && date <= now;
    }, "La date doit être entre 2000 et aujourd'hui"),

  content: z
    .string()
    .min(20,   'Le témoignage doit contenir au moins 20 caractères')
    .max(5000, 'Le témoignage ne peut pas dépasser 5000 caractères')
    .transform(sanitizeString)
    .refine((v) => v.length >= 20, 'Le témoignage est trop court après nettoyage'),
});

type TemoignageInput = z.infer<typeof TemoignageSchema>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Nettoie le user-agent : conserve uniquement les caractères ASCII imprimables.
 */
function sanitizeUserAgent(raw: string | null): string | null {
  if (raw === null) return null;
  return raw.replace(/[^\x20-\x7E]/g, '').slice(0, 512) || null;
}

function errorResponse(message: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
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

    // Rate limiting : 3 soumissions par heure par IP
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`temoignage:${ip}`, { max: 3, windowMs: 60 * 60 * 1000 });
    if (!rl.allowed) {
      return errorResponse(
        'Trop de soumissions. Veuillez réessayer plus tard.',
        429,
        { retryAfter: Math.ceil((rl.resetAt - Date.now()) / 1000) },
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

    const turnstileVerification = await verifyTurnstileToken(turnstileToken, ip);
    if (!turnstileVerification.success) {
      return errorResponse('Captcha invalide ou expiré.', 403, { details: turnstileVerification.errorCodes });
    }

    const parsed = TemoignageSchema.safeParse(rawBody);
    if (!parsed.success) {
      const fieldErrors = z.flattenError(parsed.error).fieldErrors;
      console.warn('[temoignage] validation échouée:', fieldErrors);
      return errorResponse('Données invalides.', 400, { fieldErrors });
    }

    const data: TemoignageInput = parsed.data;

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
      return errorResponse("Erreur lors de l'enregistrement du témoignage.", 500);
    }

    return NextResponse.json(
      { success: true, message: 'Témoignage enregistré avec succès. Il sera publié après modération.' },
      { status: 201 },
    );
  } catch (err) {
    console.error('[temoignage] erreur inattendue:', err);
    return errorResponse('Erreur interne. Veuillez réessayer ultérieurement.', 500);
  }
}

export async function GET():    Promise<NextResponse> { return NextResponse.json({ error: 'Méthode non autorisée.' }, { status: 405 }); }
export async function PUT():    Promise<NextResponse> { return NextResponse.json({ error: 'Méthode non autorisée.' }, { status: 405 }); }
export async function DELETE(): Promise<NextResponse> { return NextResponse.json({ error: 'Méthode non autorisée.' }, { status: 405 }); }
export async function PATCH():  Promise<NextResponse> { return NextResponse.json({ error: 'Méthode non autorisée.' }, { status: 405 }); }