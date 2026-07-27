/**
 * Le module mémorise `hasLoggedMissingConfig` et l'instance Redis entre les
 * appels. Chaque test le recharge donc via `jest.isolateModules` plutôt que de
 * l'importer en tête de fichier, sans quoi l'état fuit d'un cas à l'autre.
 */

type RateLimitModule = typeof import('@/lib/ratelimit');

const ORIGINAL_ENV = process.env;

// `NODE_ENV` est typé readonly par @types/node. `beforeEach` remplace
// `process.env` par une copie simple, donc l'écriture est sûre — seul le type
// s'y oppose.
function setNodeEnv(value: 'development' | 'production' | 'test'): void {
  (process.env as { NODE_ENV?: string }).NODE_ENV = value;
}

async function loadModule(): Promise<RateLimitModule> {
  jest.resetModules();
  return import('@/lib/ratelimit');
}

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
});

afterEach(() => {
  process.env = ORIGINAL_ENV;
  jest.restoreAllMocks();
});

describe('checkRateLimit — configuration Upstash absente', () => {
  it('laisse passer hors production', async () => {
    setNodeEnv('development');
    const { checkRateLimit } = await loadModule();

    const result = await checkRateLimit('test', { max: 5, windowMs: 60_000 });

    expect(result.allowed).toBe(true);
  });

  it('refuse en production plutôt que de désactiver la limite en silence', async () => {
    setNodeEnv('production');
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const { checkRateLimit } = await loadModule();

    const result = await checkRateLimit('test', { max: 5, windowMs: 60_000 });

    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('logge une seule fois par démarrage à froid', async () => {
    setNodeEnv('production');
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { checkRateLimit } = await loadModule();

    await checkRateLimit('a', { max: 5, windowMs: 60_000 });
    await checkRateLimit('b', { max: 5, windowMs: 60_000 });
    await checkRateLimit('c', { max: 5, windowMs: 60_000 });

    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]?.[0]).toContain('UPSTASH_REDIS_REST_URL');
  });

  it('ne refuse pas quand les deux variables sont présentes', async () => {
    // Ici la configuration existe : on ne teste pas Upstash lui-même, seulement
    // que la branche « config absente » n'est pas empruntée.
    setNodeEnv('production');
    process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'token';
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { checkRateLimit } = await loadModule();

    await checkRateLimit('test', { max: 5, windowMs: 60_000 });

    expect(spy).not.toHaveBeenCalledWith(
      expect.stringContaining('UPSTASH_REDIS_REST_URL'),
    );
  });
});

describe('getClientIp', () => {
  it('privilégie cf-connecting-ip', async () => {
    const { getClientIp } = await loadModule();
    const request = new Request('https://example.com', {
      headers: { 'cf-connecting-ip': '1.2.3.4', 'x-forwarded-for': '5.6.7.8' },
    });

    expect(getClientIp(request)).toBe('1.2.3.4');
  });

  it('retient la première IP de x-forwarded-for', async () => {
    const { getClientIp } = await loadModule();
    const request = new Request('https://example.com', {
      headers: { 'x-forwarded-for': '5.6.7.8, 9.10.11.12' },
    });

    expect(getClientIp(request)).toBe('5.6.7.8');
  });

  it('retourne "unknown" sans en-tête exploitable', async () => {
    const { getClientIp } = await loadModule();

    expect(getClientIp(new Request('https://example.com'))).toBe('unknown');
  });
});
