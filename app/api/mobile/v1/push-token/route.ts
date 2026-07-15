/**
 * @file app/api/mobile/v1/push-token/route.ts
 *
 * Enregistrement (POST) et suppression (DELETE) du token push Expo d'un
 * appareil. Un appareil = un token courant : upsert par device_id.
 *
 * RGPD : l'enregistrement est déclenché uniquement après opt-in explicite
 * dans l'app (switch Réglages) ; le DELETE couvre le retrait du consentement.
 * Aucune donnée personnelle : device_id est un UUID généré par l'app.
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  mobilePushTokenBodySchema,
  type MobilePushTokenBody,
} from '@anti-pepins/shared';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { authenticateMobileRequest, isMobileAuthError } from '@/lib/mobile/device';

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

async function rateLimit(request: NextRequest, deviceId: string): Promise<NextResponse | null> {
  const ip = getClientIp(request);
  const [deviceRl, ipRl] = await Promise.all([
    checkRateLimit(`mobile:push-token:device:${deviceId}`, { max: 5, windowMs: 60_000 }),
    checkRateLimit(`mobile:push-token:ip:${ip}`, { max: 30, windowMs: 60_000 }),
  ]);
  if (!deviceRl.allowed || !ipRl.allowed) {
    return err('Trop de requêtes. Veuillez réessayer dans une minute.', 429);
  }
  return null;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = authenticateMobileRequest(request);
    if (isMobileAuthError(auth)) return auth;

    const limited = await rateLimit(request, auth.deviceId);
    if (limited !== null) return limited;

    if (request.headers.get('content-type')?.includes('application/json') !== true) {
      return err("Content-Type 'application/json' requis.", 415);
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return err('Corps de requête JSON invalide');
    }

    const parsed = mobilePushTokenBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return err(firstIssue?.message ?? 'Corps de requête invalide');
    }
    const body: MobilePushTokenBody = parsed.data;

    const supabase = createServerSupabaseClient();
    const { error } = await supabase.from('push_tokens').upsert(
      {
        device_id:  auth.deviceId,
        token:      body.token,
        platform:   body.platform,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'device_id' },
    );

    if (error) {
      console.error('Erreur Supabase upsert push_tokens :', error);
      return err('Erreur interne du serveur', 500);
    }

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'Token push enregistré',
    });
  } catch (error: unknown) {
    console.error('Erreur API POST /mobile/v1/push-token :', error);
    return err('Erreur interne du serveur', 500);
  }
}

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = authenticateMobileRequest(request);
    if (isMobileAuthError(auth)) return auth;

    const limited = await rateLimit(request, auth.deviceId);
    if (limited !== null) return limited;

    const supabase = createServerSupabaseClient();
    const { error } = await supabase
      .from('push_tokens')
      .delete()
      .eq('device_id', auth.deviceId);

    if (error) {
      console.error('Erreur Supabase delete push_tokens :', error);
      return err('Erreur interne du serveur', 500);
    }

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'Token push supprimé',
    });
  } catch (error: unknown) {
    console.error('Erreur API DELETE /mobile/v1/push-token :', error);
    return err('Erreur interne du serveur', 500);
  }
}
