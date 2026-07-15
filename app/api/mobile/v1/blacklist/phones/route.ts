/**
 * @file app/api/mobile/v1/blacklist/phones/route.ts
 *
 * Synchronisation de la blacklist de numéros de téléphone pour l'app mobile.
 *
 * Contrat pensé pour la Call Directory Extension iOS (et le cache local
 * Android) :
 *  - Numéros au format E.164 (obligatoire côté CallKit), défaut FR.
 *  - Liste TRIÉE par ordre croissant (exigence CallKit : les numéros doivent
 *    être fournis dans l'ordre numérique).
 *  - ETag basé sur le contenu : le client envoie If-None-Match et reçoit 304
 *    si rien n'a changé — la liste ne transite que quand elle a bougé.
 *
 * v1 : snapshot complet à chaque changement (la blacklist téléphone est
 * petite). Passer à un delta avec tombstones si la liste dépasse ~50k entrées.
 */

import { NextRequest, NextResponse } from 'next/server';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { loadListsFromSupabase, getBlacklist } from '@/lib/analyzer';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { authenticateMobileRequest, isMobileAuthError } from '@/lib/mobile/device';

/** Hash djb2 — suffisant pour un ETag de contenu (pas un usage cryptographique). */
function contentHash(values: readonly string[]): string {
  let hash = 5381;
  for (const value of values) {
    for (let i = 0; i < value.length; i++) {
      hash = ((hash << 5) + hash + value.charCodeAt(i)) | 0;
    }
    hash = ((hash << 5) + hash + 124) | 0; // séparateur '|'
  }
  return (hash >>> 0).toString(16);
}

/** Convertit une entrée blacklist en E.164 (défaut France). null si invalide. */
function toE164(raw: string): string | null {
  const parsed = parsePhoneNumberFromString(raw, 'FR');
  if (!parsed || !parsed.isValid()) return null;
  return parsed.number;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = authenticateMobileRequest(request);
    if (isMobileAuthError(auth)) return auth;

    const ip = getClientIp(request);
    const [deviceRl, ipRl] = await Promise.all([
      checkRateLimit(`mobile:blacklist:device:${auth.deviceId}`, { max: 6, windowMs: 60_000 }),
      checkRateLimit(`mobile:blacklist:ip:${ip}`, { max: 30, windowMs: 60_000 }),
    ]);
    if (!deviceRl.allowed || !ipRl.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes. Veuillez réessayer dans une minute.' },
        { status: 429 },
      );
    }

    await loadListsFromSupabase();

    const phones = [
      ...new Set(
        getBlacklist()
          .filter((entry) => entry.type === 'phone')
          .map((entry) => toE164(entry.value))
          .filter((value): value is string => value !== null),
      ),
    ].sort();

    const etag = `"bl-phones-${contentHash(phones)}"`;

    if (request.headers.get('if-none-match') === etag) {
      return new NextResponse(null, { status: 304, headers: { ETag: etag } });
    }

    return NextResponse.json(
      {
        success:     true,
        data: {
          format:      'E.164',
          count:       phones.length,
          phones,
          generatedAt: new Date().toISOString(),
        },
      },
      { headers: { ETag: etag, 'Cache-Control': 'private, max-age=300' } },
    );
  } catch (error: unknown) {
    console.error('Erreur API GET /mobile/v1/blacklist/phones :', error);
    return NextResponse.json({ error: 'Erreur interne du serveur' }, { status: 500 });
  }
}
