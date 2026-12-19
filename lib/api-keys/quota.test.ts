import { hashApiKey, incrementUsageAndCheckQuota, isSdkAnalysisEnabled, validateApiKey } from './index';

const oldEnv = process.env;
const key = 'ap_sk_' + 'X'.repeat(42);
let hash: string;
beforeAll(async () => { hash = await hashApiKey(key); });
beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date('2026-01-01T10:00:00Z'));
  process.env = { NODE_ENV: 'test' };
});
afterEach(() => {
  delete process.env.SDK_GATEWAY_LIMITS_CONFIRMED;
  isSdkAnalysisEnabled();
  process.env = oldEnv;
  jest.useRealTimers();
});
function configure(overrides: object = {}) {
  process.env.SDK_GATEWAY_LIMITS_CONFIRMED = 'true';
  process.env.SDK_API_KEYS_JSON = JSON.stringify([{
    id: 'synthetic-only', keyHash: hash, allowedDomains: ['*.example.invalid'], allowedIps: ['192.0.2.0/24'],
    quotaDaily: 2, quotaMonthly: 5, rateLimit: 1, ...overrides,
  }]);
}

test('désactive par défaut, sans données opérateur valides ou confirmation de passerelle', async () => {
  configure();
  delete process.env.SDK_GATEWAY_LIMITS_CONFIRMED;
  expect(isSdkAnalysisEnabled()).toBe(false);
  expect(await validateApiKey(key)).toMatchObject({ valid: false });
  process.env.SDK_GATEWAY_LIMITS_CONFIRMED = 'true';
  process.env.SDK_API_KEYS_JSON = '{';
  expect(isSdkAnalysisEnabled()).toBe(false);
  expect(await incrementUsageAndCheckQuota('synthetic-only')).toMatchObject({ success: false });
});

test('accepte uniquement la clé configurée et les contraintes de domaine et IP', async () => {
  configure();
  const scope = { domain: 'partenaire.example.invalid', ip: '192.0.2.42' };
  expect(isSdkAnalysisEnabled()).toBe(true);
  expect(await validateApiKey(key, scope)).toEqual({ valid: true, key: { id: 'synthetic-only' } });
  expect(await validateApiKey(key, { ip: scope.ip })).toMatchObject({ error: 'domain_not_allowed' });
  expect(await validateApiKey(key, { domain: scope.domain })).toMatchObject({ error: 'ip_not_allowed' });
  expect(await validateApiKey('ap_sk_' + 'Y'.repeat(42), scope)).toMatchObject({ error: 'not_found' });
});

test('rejette une clé expirée et une configuration IP invalide', async () => {
  configure({ expiresAt: '2025-01-01T00:00:00Z' });
  expect(await validateApiKey(key)).toMatchObject({ error: 'expired' });
  configure({ allowedIps: ['192.0.2.0/999'] });
  expect(isSdkAnalysisEnabled()).toBe(false);
});

test('les réservations simultanées sont bornées et les compteurs changent par période UTC', async () => {
  configure({ quotaMonthly: 2 });
  const consume = () => incrementUsageAndCheckQuota('synthetic-only');
  const results = await Promise.all([consume(), consume(), consume()]);
  expect(results.filter(result => result.success)).toHaveLength(1);
  jest.setSystemTime(new Date('2026-01-01T11:00:00Z'));
  expect(await consume()).toMatchObject({ success: true });
  jest.setSystemTime(new Date('2026-01-02T00:00:00Z'));
  expect(await consume()).toMatchObject({ success: false, error: 'Quota mensuel dépassé.' });
  jest.setSystemTime(new Date('2026-02-01T00:00:00Z'));
  expect(await consume()).toMatchObject({ success: true });
});
