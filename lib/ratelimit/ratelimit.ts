/**
 * @file src/lib/ratelimit.ts (extrait — fonction getClientIp)
 *
 * Priorité de résolution de l'IP :
 *  1. CF-Connecting-IP  → injecté par Cloudflare, non forgeable par le client
 *  2. X-Forwarded-For   → fallback si Cloudflare n'est pas en frontal
 *  3. 127.0.0.1         → valeur par défaut en développement local
 *
 * Important : CF-Connecting-IP n'est fiable que si tout le trafic
 * transite réellement par Cloudflare (nuage orange activé dans le DNS).
 * En dev local, le fallback sur X-Forwarded-For ou 127.0.0.1 s'applique.
 */

import { NextRequest } from 'next/server';

export function getClientIp(request: NextRequest): string {
  // CF-Connecting-IP est l'IP réelle du visiteur, injectée par Cloudflare
  // et non modifiable par le client → prioritaire sur X-Forwarded-For
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp && cfIp.trim().length > 0) {
    return cfIp.trim();
  }

  // Fallback : X-Forwarded-For (peut être forgé si pas de Cloudflare)
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first && first.length > 0) return first;
  }

  return '127.0.0.1';
}