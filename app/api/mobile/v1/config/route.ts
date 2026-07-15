/**
 * @file app/api/mobile/v1/config/route.ts
 *
 * Configuration distante minimale de l'app mobile :
 *  - minAppVersion : kill-switch doux — l'app affiche un écran "mise à jour
 *    requise" si sa version est inférieure (les releases stores sont lentes,
 *    ce levier permet de couper un contrat cassé sans attendre la review).
 *  - features : flags pour activer/désactiver des fonctionnalités à distance.
 *
 * Endpoint volontairement public (pas de x-device-id requis) : il est appelé
 * avant toute autre requête, y compris au premier lancement.
 */

import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`mobile:config:ip:${ip}`, { max: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes. Veuillez réessayer dans une minute.' },
      { status: 429 },
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        minAppVersion: '0.1.0',
        features: {
          analyze:       true,
          report:        true,
          blacklistSync: true,
        },
      },
    },
    { headers: { 'Cache-Control': 'public, max-age=600' } },
  );
}
