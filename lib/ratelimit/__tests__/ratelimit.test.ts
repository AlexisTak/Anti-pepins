/**
 * @jest-environment node
 */

async function importRateLimitModule(): Promise<typeof import('@/lib/ratelimit')> {
  jest.resetModules();
  return import('@/lib/ratelimit');
}

function setNodeEnv(value: string) {
  Object.defineProperty(process.env, 'NODE_ENV', {
    value,
    configurable: true,
    writable: true,
  });
}

function setUpstashEnv(url: string | undefined, token: string | undefined) {
  process.env.UPSTASH_REDIS_REST_URL = url;
  process.env.UPSTASH_REDIS_REST_TOKEN = token;
}

describe('checkRateLimit', () => {
  beforeEach(() => {
    setUpstashEnv(undefined, undefined);
    setNodeEnv('production');
    jest.spyOn(global.console, 'warn').mockImplementation(() => {});
    jest.spyOn(global.console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('laisse passer en production si Upstash n\'est pas configuré', async () => {
    const { checkRateLimit } = await importRateLimitModule();
    const result = await checkRateLimit('test', { max: 5, windowMs: 60_000 });
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it('reste permissif a plusieurs appels sans Upstash', async () => {
    const { checkRateLimit } = await importRateLimitModule();
    const first = await checkRateLimit('a', { max: 5, windowMs: 60_000 });
    const second = await checkRateLimit('b', { max: 5, windowMs: 60_000 });
    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
  });

  it('récupère l\'IP Cloudflare en priorité', async () => {
    const { getClientIp } = await importRateLimitModule();
    const request = new Request('https://example.com', {
      headers: {
        'cf-connecting-ip': '1.2.3.4',
        'x-forwarded-for':  '5.6.7.8, 9.10.11.12',
        'x-real-ip':        '13.14.15.16',
      },
    });
    expect(getClientIp(request)).toBe('1.2.3.4');
  });

  it('retombe sur x-forwarded-for sans cf-connecting-ip', async () => {
    const { getClientIp } = await importRateLimitModule();
    const request = new Request('https://example.com', {
      headers: {
        'x-forwarded-for': '5.6.7.8, 9.10.11.12',
        'x-real-ip':       '13.14.15.16',
      },
    });
    expect(getClientIp(request)).toBe('5.6.7.8');
  });

  it('retombe sur x-real-ip sans forwarded headers', async () => {
    const { getClientIp } = await importRateLimitModule();
    const request = new Request('https://example.com', {
      headers: { 'x-real-ip': '13.14.15.16' },
    });
    expect(getClientIp(request)).toBe('13.14.15.16');
  });

  it('retombe sur unknown sans headers', async () => {
    const { getClientIp } = await importRateLimitModule();
    const request = new Request('https://example.com');
    expect(getClientIp(request)).toBe('unknown');
  });
});
