/**
 * Per-instance request/concurrency budget. Keys, when supplied, are ephemeral
 * pseudonyms; entries are cleared each minute and bounded by the global quota.
 */
export function createPublicAnalysisLimiter(
  maxRequests = 120,
  maxConcurrent = 12,
  now = Date.now,
  perClient = 10,
) {
  let resetAt = 0;
  let admitted = 0;
  let active = 0;
  const clients = new Map<string, number>();

  return function acquire(client?: string): { release: () => void } | { retryAfter: number } {
    const current = now();
    if (current >= resetAt) {
      resetAt = current + 60_000;
      admitted = 0;
      clients.clear();
    }
    const clientCount = client === undefined ? 0 : clients.get(client) ?? 0;
    if (admitted >= maxRequests || clientCount >= perClient) {
      return { retryAfter: Math.max(1, Math.ceil((resetAt - current) / 1000)) };
    }
    if (active >= maxConcurrent) return { retryAfter: 2 };

    active += 1;
    admitted += 1;
    if (client !== undefined) clients.set(client, clientCount + 1);
    let released = false;
    return {
      release() {
        if (released) return;
        released = true;
        active -= 1;
      },
    };
  };
}

let signingKey: Promise<CryptoKey> | undefined;
const encoder = new TextEncoder();
const SHARED_BUCKET = 'unidentified-vercel-client';

/** Only use the single client IP Vercel sets for direct requests. */
export async function getPublicAnalysisClient(headers: Headers): Promise<string | undefined> {
  if (process.env.VERCEL !== '1') return undefined;
  const ip = headers.get('x-forwarded-for')?.trim().toLowerCase();
  if (!ip || ip.length > 45 || !/^[0-9a-f:.]+$/.test(ip) || !/[.:]/.test(ip)) return SHARED_BUCKET;
  try {
    signingKey ??= crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const signed = await crypto.subtle.sign('HMAC', await signingKey, encoder.encode(ip));
    return Array.from(new Uint8Array(signed), n => n.toString(16).padStart(2, '0')).join('');
  } catch {
    return SHARED_BUCKET;
  }
}

