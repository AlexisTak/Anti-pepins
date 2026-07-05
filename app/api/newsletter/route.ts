export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

const NEWSLETTER_SUCCESS_MESSAGE = 'Si cette adresse est valide, l’abonnement a bien été pris en compte.';

function validateNewsletterEmail(value: unknown): { ok: true; email: string } | { ok: false; error: string } {
  if (typeof value !== 'string') {
    return { ok: false, error: 'Adresse e-mail invalide' };
  }

  const email = value.trim().toLowerCase();
  if (email.length === 0 || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: 'Adresse e-mail invalide' };
  }

  return { ok: true, email };
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const clientIp = getClientIp(request);
    const ipRateLimitResult = await checkRateLimit(`newsletter:ip:${clientIp}`, {
      max: 10,
      windowMs: 60 * 60 * 1000,
    });

    if (!ipRateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Veuillez réessayer plus tard.' },
        { status: 429 }
      );
    }

    if (!request.headers.get('content-type')?.includes('application/json')) {
      return NextResponse.json({ error: 'Content-Type invalide. Attendu : application/json' }, { status: 415 });
    }

    const body = await request.json();
    const turnstileToken = body?.turnstileToken;
    if (!isTurnstileToken(turnstileToken)) {
      return NextResponse.json({ error: 'Captcha Turnstile requis.' }, { status: 400 });
    }

    const turnstileVerification = await verifyTurnstileToken(turnstileToken, clientIp, request);
    if (!turnstileVerification.success) {
      return NextResponse.json(
        { error: 'Captcha invalide ou expiré.', details: turnstileVerification.errorCodes },
        { status: 403 },
      );
    }

    const validation = validateNewsletterEmail(body?.email);

    if (!validation.ok) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    const normalizedEmail = validation.email;

    const emailRateLimitResult = await checkRateLimit(`newsletter:email:${normalizedEmail}`, {
      max: 3,
      windowMs: 60 * 60 * 1000,
    });

    if (!emailRateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Veuillez réessayer plus tard.' },
        { status: 429 }
      );
    }

    const supabaseClient = createServerSupabaseClient();
    const { data: existingSubscription, error: fetchError } = await supabaseClient
      .from('newsletter_subscriptions')
      .select('id')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Erreur lors de la vérification de l\'abonné existant:', fetchError);
      return NextResponse.json(
        { error: 'Une erreur est survenue. Veuillez réessayer.' },
        { status: 500 }
      );
    }

    if (existingSubscription) {
      return NextResponse.json(
        { success: true, message: NEWSLETTER_SUCCESS_MESSAGE },
        { status: 201 }
      );
    }

    const { error: insertError } = await supabaseClient
      .from('newsletter_subscriptions')
      .insert({
        email: normalizedEmail,
        subscribed_at: new Date().toISOString(),
        is_active: true,
      });

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json(
          { success: true, message: NEWSLETTER_SUCCESS_MESSAGE },
          { status: 201 }
        );
      }

      console.error('Erreur lors de l\'insertion de l\'abonnement:', insertError);
      return NextResponse.json(
        { error: 'Une erreur est survenue lors de l\'abonnement.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, message: NEWSLETTER_SUCCESS_MESSAGE },
      { status: 201 }
    );

  } catch (error) {
    console.error('Erreur inattendue dans l\'endpoint newsletter:', error);
    return NextResponse.json(
      { error: 'Une erreur inattendue est survenue.' },
      { status: 500 }
    );
  }
}
