export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';

const newsletterSchema = z.object({
  email: z.string().email('Adresse e-mail invalide').max(254, 'Adresse e-mail trop longue'),
});

function getFirstZodIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Données invalides.';
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    // Vérifier le rate limiting
    const clientIp = getClientIp(request);
    const rateLimitResult = await checkRateLimit(clientIp, {
      max: 10,
      windowMs: 60 * 60 * 1000, // 1 heure
    });

    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Veuillez réessayer plus tard.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const turnstileToken = body?.turnstileToken;
    if (!isTurnstileToken(turnstileToken)) {
      return NextResponse.json({ error: 'Captcha Turnstile requis.' }, { status: 400 });
    }

    const turnstileVerification = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstileVerification.success) {
      return NextResponse.json(
        { error: 'Captcha invalide ou expiré.', details: turnstileVerification.errorCodes },
        { status: 403 },
      );
    }

    const result = newsletterSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: getFirstZodIssue(result.error) },
        { status: 400 }
      );
    }

    const { email } = result.data;
    const normalizedEmail = email.toLowerCase().trim();

    // Vérifier si l'email existe déjà
    const supabaseClient = createServerSupabaseClient();
    const { data: existingSubscription, error: fetchError } = await supabaseClient
      .from('newsletter_subscriptions')
      .select('*')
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
        { error: 'Cette adresse e-mail est déjà abonnée.' },
        { status: 409 }
      );
    }

    // Insérer le nouvel abonnement
    const { error: insertError } = await supabaseClient
      .from('newsletter_subscriptions')
      .insert({
        email: normalizedEmail,
        subscribed_at: new Date().toISOString(),
        is_active: true,
      });

    if (insertError) {
      console.error('Erreur lors de l\'insertion de l\'abonnement:', insertError);
      return NextResponse.json(
        { error: 'Une erreur est survenue lors de l\'abonnement.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Abonnement réussi !' },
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
