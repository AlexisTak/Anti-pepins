import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export interface RateLimitResult {
  allowed:   boolean;
  remaining: number;
  resetAt:   number; // Unix timestamp ms
}

interface RateLimitOptions {
  max:      number;
  windowMs: number;
}

// Redis lazy-initialisé pour éviter les erreurs en dev sans Upstash
let _redis: Redis | null = null;
function getRedis(): Redis {
  if (!_redis) {
    const url   = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) throw new Error('[Ratelimit] Variables Upstash manquantes');
    _redis = new Redis({ url, token });
  }
  return _redis;
}

// Cache des instances Ratelimit (évite de recréer à chaque requête)
const limiterCache = new Map<string, Ratelimit>();
function getLimiter(max: number, windowMs: number): Ratelimit {
  const windowSeconds = Math.round(windowMs / 1000);
  const key = `${max}:${windowMs}`;
  if (!limiterCache.has(key)) {
    limiterCache.set(key, new Ratelimit({
      redis:   getRedis(),
      limiter: Ratelimit.slidingWindow(max, `${windowSeconds} s`),
      // La limite fait partie du préfixe : deux appelants qui passent le même
      // identifiant mais des limites différentes ne doivent pas s'incrémenter
      // l'un l'autre. Ce n'est qu'un filet — c'est à l'appelant de fournir un
      // identifiant déjà cloisonné (voir `guardAdminRoute`).
      prefix:  `rl:${max}:${windowSeconds}`,
    }));
  }
  return limiterCache.get(key)!;
}

let hasLoggedMissingConfig = false;

function isUpstashConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

/**
 * Rate limiting distribué via Upstash Redis (fonctionne en serverless multi-instance).
 *
 * ⚠️ Temporairement permissif en production si Upstash n'est pas configuré,
 *    le temps de provisionner le compte Redis. Une fois les variables renseignées,
 *    le rate limiting redevient actif automatiquement.
 */
export async function checkRateLimit(
  key: string,
  { max, windowMs }: RateLimitOptions,
): Promise<RateLimitResult> {
  if (!isUpstashConfigured()) {
    if (!hasLoggedMissingConfig) {
      hasLoggedMissingConfig = true;
      console.warn(
        '[Ratelimit] Upstash non configuré. Le rate limiting est DESACTIVE. ' +
        'Ajoutez UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN pour le réactiver.',
      );
    }
    return { allowed: true, remaining: max - 1, resetAt: Date.now() + windowMs };
  }

  try {
    const { success, remaining, reset } = await getLimiter(max, windowMs).limit(key);
    return { allowed: success, remaining, resetAt: reset };
  } catch (err) {
    console.error('[Ratelimit] Upstash error:', err);
    // En production, si Redis devient indisponible après initialisation, on
    // préfère bloquer pour éviter un abus. En dev, on laisse passer.
    if (process.env.NODE_ENV === 'production') {
      return { allowed: false, remaining: 0, resetAt: Date.now() + windowMs };
    }
    return { allowed: true, remaining: max - 1, resetAt: Date.now() + windowMs };
  }
}

interface CloudflareRequestHeaders {
  readonly 'cf-connecting-ip'?: string;
  readonly 'x-forwarded-for'?: string;
  readonly 'x-real-ip'?: string;
}

export function getClientIp(request: Request): string {
  const headers = Object.fromEntries(request.headers.entries()) as CloudflareRequestHeaders;
  const cfConnectingIp = headers['cf-connecting-ip']?.trim();
  if (cfConnectingIp) return cfConnectingIp;

  const forwarded = headers['x-forwarded-for'];
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) return firstIp;
  }

  return headers['x-real-ip']?.trim() ?? 'unknown';
}
