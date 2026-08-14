/**
 * @file app/api/mobile/v1/config/route.ts
 *
 * Configuration à distance pour l'app mobile Anti-Pépins (plan_mobile.md section 5,
 * point 2). Pas d'authentification : lu avant même que l'app sache si sa clé
 * fonctionne, et rien ici n'est sensible.
 *
 * Permet de couper une fonctionnalité à distance et de forcer une mise à jour sans
 * repasser par une revue de store — c'est ce qui rend acceptable l'option A de la
 * section 4.3 (clé API embarquée dans l'APK, extractible).
 *
 * GET /api/mobile/v1/config
 *
 * Réponse:
 * {
 *   "success": true,
 *   "data": {
 *     "minAppVersion": "1.0.0",
 *     "features": { "callBlockingByPrefix": false }
 *   }
 * }
 */

import { NextResponse } from 'next/server';

const MOBILE_CONFIG = {
  // En-dessous de cette version, l'app doit inviter à la mise à jour
  // (comparaison sémantique côté client).
  minAppVersion: '1.0.0',

  features: {
    // Blocage d'appels par préfixe régional — lot V1.1/V2 (plan_mobile.md
    // section 6.1), nécessite CallScreeningService, coupable à distance si
    // la review Play Store la refuse.
    callBlockingByPrefix: false,
  },
} as const;

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ success: true, data: MOBILE_CONFIG });
}
