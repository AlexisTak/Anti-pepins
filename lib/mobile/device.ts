/**
 * @file lib/mobile/device.ts
 *
 * Helpers d'authentification légère pour l'API mobile (/api/mobile/v1/).
 *
 * Le mobile ne peut pas exécuter Cloudflare Turnstile (widget web). À la place :
 *  1. `x-app-key`  — clé partagée embarquée dans l'app, comparée à MOBILE_APP_KEY.
 *     Optionnelle : si la variable d'env n'est pas définie, le contrôle est ignoré
 *     (dev local). En production, la définir est fortement recommandé.
 *  2. `x-device-id` — UUID v4 généré par l'app à la première ouverture, persisté.
 *     Sert de clé de rate limiting : les IP mobiles sont mutualisées (CGNAT),
 *     limiter par IP seule produirait des faux positifs massifs.
 *
 * Ce n'est PAS une authentification forte (une clé embarquée est extractible) —
 * c'est un filtre anti-abus de premier niveau, complété par le rate limiting.
 */

import { NextResponse } from 'next/server';

const DEVICE_ID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface MobileAuthResult {
  readonly deviceId: string;
}

/**
 * Valide les en-têtes mobile. Retourne soit `{ deviceId }`, soit une
 * NextResponse d'erreur prête à renvoyer.
 */
export function authenticateMobileRequest(
  request: Request,
): MobileAuthResult | NextResponse {
  const expectedKey = process.env.MOBILE_APP_KEY;
  if (expectedKey) {
    const providedKey = request.headers.get('x-app-key');
    if (providedKey !== expectedKey) {
      return NextResponse.json({ error: 'Clé application invalide.' }, { status: 401 });
    }
  }

  const deviceId = request.headers.get('x-device-id')?.trim() ?? '';
  if (!DEVICE_ID_REGEX.test(deviceId)) {
    return NextResponse.json(
      { error: "En-tête 'x-device-id' manquant ou invalide (UUID v4 attendu)." },
      { status: 400 },
    );
  }

  return { deviceId: deviceId.toLowerCase() };
}

/** Type guard pratique côté route. */
export function isMobileAuthError(
  result: MobileAuthResult | NextResponse,
): result is NextResponse {
  return result instanceof NextResponse;
}
