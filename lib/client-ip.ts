/**
 * @file client-ip.ts
 * Extraction de l'IP cliente derrière les proxys.
 *
 * Vivait dans `lib/ratelimit`, retiré depuis. L'IP reste nécessaire ailleurs :
 * journal d'audit admin (`logAdminAction`), vérification Turnstile, et
 * enregistrement des demandes de clé API.
 */

interface ForwardingHeaders {
  readonly 'cf-connecting-ip'?: string;
  readonly 'x-forwarded-for'?: string;
  readonly 'x-real-ip'?: string;
}

export function getClientIp(request: Request): string {
  const headers = Object.fromEntries(request.headers.entries()) as ForwardingHeaders;
  const cfConnectingIp = headers['cf-connecting-ip']?.trim();
  if (cfConnectingIp) return cfConnectingIp;

  const forwarded = headers['x-forwarded-for'];
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }

  return headers['x-real-ip']?.trim() ?? 'unknown';
}
