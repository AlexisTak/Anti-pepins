/**
 * @file lib/ratelimit/__tests__/index.test.ts
 *
 * Le préfixe Redis est la seule chose qui sépare deux compteurs. Tant qu'il
 * valait `'rl'` pour tout le monde, deux routes appelant `checkRateLimit` avec
 * le même identifiant partageaient un compteur — y compris lorsqu'elles
 * annonçaient des limites différentes. Ces tests verrouillent l'isolation.
 */

interface CapturedLimiter {
  readonly prefix: string;
  readonly limiter: unknown;
}

const captured: CapturedLimiter[] = [];
const limitMock = jest.fn();

jest.mock('@upstash/redis', () => ({
  Redis: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('@upstash/ratelimit', () => {
  const Ratelimit = jest.fn().mockImplementation((opts: CapturedLimiter) => {
    captured.push(opts);
    return { limit: limitMock };
  });
  return {
    Ratelimit: Object.assign(Ratelimit, {
      slidingWindow: jest.fn((max: number, window: string) => ({ max, window })),
    }),
  };
});

const ORIGINAL_ENV = process.env;

async function loadModule() {
  // `limiterCache` et `_redis` sont des singletons de module : sans reset, le
  // deuxième test hériterait des limiters construits par le premier.
  jest.resetModules();
  return import('../index');
}

beforeEach(() => {
  captured.length = 0;
  limitMock.mockReset();
  limitMock.mockResolvedValue({ success: true, remaining: 9, reset: Date.now() + 60_000 });
  process.env = { ...ORIGINAL_ENV };
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

function enableUpstash(): void {
  process.env.UPSTASH_REDIS_REST_URL = 'https://example.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'token';
}

describe('checkRateLimit — isolation des compteurs', () => {
  it('donne un préfixe Redis distinct à deux limites différentes', async () => {
    enableUpstash();
    const { checkRateLimit } = await loadModule();

    await checkRateLimit('1.2.3.4', { max: 100, windowMs: 60_000 });
    await checkRateLimit('1.2.3.4', { max: 50, windowMs: 60_000 });

    expect(captured).toHaveLength(2);
    expect(captured[0].prefix).not.toBe(captured[1].prefix);
  });

  it('réutilise le même limiter pour une configuration identique', async () => {
    enableUpstash();
    const { checkRateLimit } = await loadModule();

    await checkRateLimit('1.2.3.4', { max: 100, windowMs: 60_000 });
    await checkRateLimit('5.6.7.8', { max: 100, windowMs: 60_000 });

    expect(captured).toHaveLength(1);
  });
});

describe('checkRateLimit — dégradation', () => {
  it('laisse passer quand Upstash n’est pas configuré', async () => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    const { checkRateLimit } = await loadModule();

    const result = await checkRateLimit('1.2.3.4', { max: 10, windowMs: 60_000 });

    expect(result.allowed).toBe(true);
    expect(captured).toHaveLength(0);
  });

  it('bloque en production quand Upstash renvoie une erreur', async () => {
    enableUpstash();
    // `NODE_ENV` est en lecture seule sur le type de `process.env` : on remplace
    // l'objet entier plutôt que la propriété.
    process.env = { ...process.env, NODE_ENV: 'production' };
    const { checkRateLimit } = await loadModule();
    limitMock.mockRejectedValue(new Error('WRONGPASS invalid or missing auth token'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const result = await checkRateLimit('1.2.3.4', { max: 10, windowMs: 60_000 });

    expect(result.allowed).toBe(false);
  });
});

describe('getClientIp', () => {
  it('préfère cf-connecting-ip aux autres en-têtes', async () => {
    const { getClientIp } = await loadModule();

    const request = new Request('http://localhost/', {
      headers: {
        'cf-connecting-ip': '9.9.9.9',
        'x-forwarded-for': '1.1.1.1, 2.2.2.2',
        'x-real-ip': '3.3.3.3',
      },
    });

    expect(getClientIp(request)).toBe('9.9.9.9');
  });

  it('retombe sur la première IP de x-forwarded-for', async () => {
    const { getClientIp } = await loadModule();

    const request = new Request('http://localhost/', {
      headers: { 'x-forwarded-for': '1.1.1.1, 2.2.2.2' },
    });

    expect(getClientIp(request)).toBe('1.1.1.1');
  });

  it('renvoie "unknown" sans en-tête exploitable', async () => {
    const { getClientIp } = await loadModule();

    expect(getClientIp(new Request('http://localhost/'))).toBe('unknown');
  });
});
