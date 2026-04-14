export const runtime = 'edge';

import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

/**
 * GET /api/newsletter/unsubscribe?token=<unsubscribe_token>
 *
 * Désactive l'abonnement identifié par le token UUID opaque généré à l'inscription.
 * Le token est préféré à l'email en clair dans l'URL pour éviter les désinscriptions
 * forcées par un tiers qui connaîtrait l'adresse email d'un abonné.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token?.trim()) {
    return NextResponse.json({ error: 'Token manquant ou invalide' }, { status: 400 });
  }

  try {
    const supabase = createServerSupabaseClient();

    const { data, error } = await supabase
      .from('newsletter_subscriptions')
      .update({ is_active: false })
      .eq('unsubscribe_token', token.trim())
      .eq('is_active', true)
      .select('email');

    if (error) {
      console.error('[Unsubscribe] Erreur Supabase:', error);
      return NextResponse.json(
        { error: 'Une erreur est survenue lors de la désinscription' },
        { status: 500 }
      );
    }

    // Token inconnu — on répond 200 pour ne pas révéler d'information
    if (!data || data.length === 0) {
      return NextResponse.json(
        { success: true, message: 'Désinscription prise en compte' },
        { status: 200 }
      );
    }

    // Optionnel : rediriger vers une page de confirmation
    // return NextResponse.redirect(`${process.env.NEXT_PUBLIC_SITE_URL}/newsletter/unsubscribed`);

    return NextResponse.json(
      { success: true, message: 'Vous avez été désinscrit·e avec succès' },
      { status: 200 }
    );
  } catch (err) {
    console.error('[Unsubscribe] Erreur inattendue:', err);
    return NextResponse.json(
      { error: 'Une erreur est survenue lors de la désinscription' },
      { status: 500 }
    );
  }
}