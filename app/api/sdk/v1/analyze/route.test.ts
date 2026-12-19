import type { NextRequest } from 'next/server';
import { POST } from './route';

const mockEnabled = jest.fn();
const mockValidate = jest.fn();
const mockQuota = jest.fn();
const mockAnalyze = jest.fn();
const originalEnv = process.env;

jest.mock('@/lib/api-keys', () => ({
  isSdkAnalysisEnabled: () => mockEnabled(),
  isValidApiKeyFormat: () => true,
  validateApiKey: (...args: unknown[]) => mockValidate(...args),
  incrementUsageAndCheckQuota: (...args: unknown[]) => mockQuota(...args),
}));
jest.mock('@/lib/analyzer', () => ({
  analyze: (...args: unknown[]) => mockAnalyze(...args),
  detectType: () => 'text',
  SanitizationError: Error,
}));

beforeEach(() => {
  jest.resetAllMocks();
  process.env = { NODE_ENV: 'test' };
  mockEnabled.mockReturnValue(true);
  mockValidate.mockResolvedValue({ valid: true, key: { id: 'synthetic-only' } });
  mockQuota.mockResolvedValue({ success: true });
  mockAnalyze.mockResolvedValue({ risk: 'uncertain' });
});
afterEach(() => { process.env = originalEnv; });

function request(contents: string, extra: Record<string, string> = {}) {
  const headers = {
    'content-type': 'application/json',
    authorization: 'Bearer ap_sk_synthetic',
    ...extra,
  };
  return new Request('https://sdk.example.invalid/api/sdk/v1/analyze', {
    method: 'POST', headers, body: contents,
  }) as NextRequest;
}

test('renvoie 503 sans parse, auth ou fournisseur lorsque le SDK distant est fermé', async () => {
  mockEnabled.mockReturnValue(false);
  const response = await POST(request('test'));
  expect(response.status).toBe(503);
  expect(response.headers.get('Cache-Control')).toContain('no-store');
  expect(mockValidate).not.toHaveBeenCalled();
  expect(mockAnalyze).not.toHaveBeenCalled();
});

test('ignore l’IP réseau non approuvée et ne consulte jamais les en-têtes de transfert', async () => {
  await POST(request('{"value":"Essai fictif"}', { 'cf-connecting-ip': '192.0.2.3', 'x-forwarded-for': '192.0.2.4' }));
  expect(mockValidate).toHaveBeenLastCalledWith('ap_sk_synthetic', { domain: undefined, ip: undefined });

  process.env.SDK_TRUST_CF_CONNECTING_IP = 'true';
  await POST(request('{"value":"Essai fictif"}', { 'cf-connecting-ip': '192.0.2.3', 'x-forwarded-for': '192.0.2.4' }));
  expect(mockValidate).toHaveBeenLastCalledWith('ap_sk_synthetic', { domain: undefined, ip: '192.0.2.3' });
  await POST(request('{"value":"Essai fictif"}', { 'x-forwarded-for': '192.0.2.4' }));
  expect(mockValidate).toHaveBeenLastCalledWith('ap_sk_synthetic', { domain: undefined, ip: undefined });
});

test('refuse un corps trop volumineux sans taille déclarée et sans appeler l’analyse', async () => {
  const response = await POST(request(JSON.stringify({ value: 'à'.repeat(60_000) })));
  expect(response.status).toBe(413);
  expect(response.headers.get('Cache-Control')).toContain('no-store');
  expect(mockAnalyze).not.toHaveBeenCalled();
});

test('sert un résultat non mis en cache et sans action de signalement', async () => {
  const response = await POST(request('{"value":"Essai fictif"}'));
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toContain('no-store');
  expect(await response.json()).toEqual({ success: true, data: { risk: 'uncertain' } });
  expect(mockQuota).toHaveBeenCalledWith('synthetic-only');
});
