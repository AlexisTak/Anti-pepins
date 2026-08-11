import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getClientIp } from '@/lib/client-ip';
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';
import { checkRateLimit } from '@/lib/rate-limit';

const VALID_VOLUMES = new Set(['low', 'medium', 'high']);
const MAX_BODY_SIZE = 50_000; // 50 ko
const MAX_REQUESTS_PER_MINUTE = 10;

function ok(): NextResponse {
  return NextResponse.json({ success: true });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Nettoie une chaîne HTML et les caractères de contrôle.
 */
function sanitizeInput(value: string): string {
  return value
    .replace(/<[^>]*>/g, '') // Strip HTML
    .replace(/[\x00-\x1f\x7f-\x9f]/g, '') // Strip control chars
    .trim();
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // 1. Limitation de fréquence par IP
    const ip = getClientIp(request);
    const limit = checkRateLimit(`sdk-request:${ip}`, MAX_REQUESTS_PER_MINUTE);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Trop de demandes. Veuillez réessayer plus tard.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
      );
    }

    // 2. Limite de taille du payload avant parsing
    const contentLength = request.headers.get('content-length');
    if (contentLength && Number(contentLength) > MAX_BODY_SIZE) {
      return err('Corps de requête trop volumineux', 413);
    }

    // 3. Parser le corps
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

    // 4. Captcha Turnstile
    const token = raw['turnstileToken'];
    if (!isTurnstileToken(token)) {
      return err('Captcha Turnstile requis.', 400);
    }
    const verification = await verifyTurnstileToken(token, ip, request);
    if (!verification.success) {
      return err('Captcha Turnstile invalide ou expiré.', 403);
    }

    // 5. Valider les champs requis
    const organizationName = typeof raw['organizationName'] === 'string'
      ? sanitizeInput(raw['organizationName'])
      : null;

    const contactName = typeof raw['contactName'] === 'string'
      ? sanitizeInput(raw['contactName'])
      : null;

    const email = typeof raw['email'] === 'string'
      ? sanitizeInput(raw['email'])
      : null;

    const website = typeof raw['website'] === 'string'
      ? sanitizeInput(raw['website'])
      : null;

    const useCase = typeof raw['useCase'] === 'string'
      ? sanitizeInput(raw['useCase'])
      : null;

    const expectedVolume = typeof raw['expectedVolume'] === 'string'
      ? raw['expectedVolume']
      : null;

    const comments = typeof raw['comments'] === 'string'
      ? sanitizeInput(raw['comments'])
      : '';

    // Validations
    if (!organizationName || organizationName.length < 2) {
      return err('Nom de l\'organisation invalide');
    }

    if (!contactName || contactName.length < 2) {
      return err('Nom du contact invalide');
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return err('Email invalide');
    }

    if (!website || !/^https?:\/\/.+$/.test(website)) {
      return err('Site web invalide. Il doit commencer par http:// ou https://');
    }

    if (!useCase || useCase.length < 20) {
      return err('Veuillez décrire votre usage plus en détail (20 caractères minimum)');
    }

    if (expectedVolume && !VALID_VOLUMES.has(expectedVolume)) {
      return err('Volume attendu invalide');
    }

    // 6. Sauvegarder la demande
    const supabase = createServerSupabaseClient();

    const { error: insertError } = await supabase
      .from('api_key_requests')
      .insert({
        organization_name: organizationName,
        contact_name: contactName,
        email,
        website,
        use_case: useCase,
        expected_volume: (expectedVolume as 'low' | 'medium' | 'high') || 'low',
        comments: comments || null,
        status: 'pending',
        ip_address: ip === 'unknown' ? null : ip,
        user_agent: request.headers.get('user-agent'),
      });

    if (insertError) {
      console.error('Erreur insertion api_key_requests:', insertError);
      return err('Erreur lors de l\'enregistrement de votre demande. Veuillez réessayer.');
    }

    return ok();

  } catch (error: unknown) {
    console.error('Erreur API POST /api/sdk/request:', error);
    return err('Erreur interne du serveur', 500);
  }
}
