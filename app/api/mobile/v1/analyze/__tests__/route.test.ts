/**
 * @file app/api/mobile/v1/analyze/__tests__/route.test.ts
 *
 * Tests d'intégration de l'endpoint mobile d'analyse.
 */

import { NextRequest, NextResponse } from 'next/server';
import { POST } from '../route';
import {
  analyze,
  detectType,
  loadListsFromSupabase,
  addToHistory,
  SanitizationError,
} from '@/lib/analyzer';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { authenticateMobileRequest, isMobileAuthError } from '@/lib/mobile/device';

jest.mock('@/lib/analyzer');
jest.mock('@/lib/ratelimit');
jest.mock('@/lib/mobile/device');

const mockedAnalyze = analyze as jest.MockedFunction<typeof analyze>;
const mockedDetectType = detectType as jest.MockedFunction<typeof detectType>;
const mockedLoadLists = loadListsFromSupabase as jest.MockedFunction<typeof loadListsFromSupabase>;
const mockedAddToHistory = addToHistory as jest.MockedFunction<typeof addToHistory>;
const mockedCheckRateLimit = checkRateLimit as jest.MockedFunction<typeof checkRateLimit>;
const mockedGetClientIp = getClientIp as jest.MockedFunction<typeof getClientIp>;
const mockedAuthenticate = authenticateMobileRequest as jest.MockedFunction<typeof authenticateMobileRequest>;
const mockedIsAuthError = isMobileAuthError as jest.MockedFunction<typeof isMobileAuthError>;

function makeRequest(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/mobile/v1/analyze', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function successRateLimit() {
  mockedCheckRateLimit.mockResolvedValue({ allowed: true, remaining: 9, resetAt: Date.now() + 60_000 });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedAuthenticate.mockReturnValue({ deviceId: 'test-device' });
  mockedIsAuthError.mockImplementation((result) => result instanceof NextResponse);
  mockedGetClientIp.mockReturnValue('127.0.0.1');
  successRateLimit();
  mockedLoadLists.mockResolvedValue(undefined);
  mockedAddToHistory.mockResolvedValue({
    id: 'abc-123',
    inputType: 'url',
    inputValue: 'https://example.com',
    score: 75,
    risk: 'dangerous',
    scamTypes: ['phishing'],
    timestamp: new Date().toISOString(),
    reported: false,
  });
});

const fakeAnalysis = {
  analysisId: 'abc-123',
  inputType: 'url',
  inputValue: 'https://example.com',
  score: 75,
  risk: 'dangerous',
  scamTypes: ['phishing'],
  recommendation: 'Évitez ce lien.',
  actions: ['Ne cliquez pas'],
  triggers: ['domaine suspect'],
} as const;

describe('POST /api/mobile/v1/analyze', () => {
  it('renvoie un résultat pour une requête valide', async () => {
    mockedDetectType.mockReturnValue('url');
    mockedAnalyze.mockResolvedValue({ ...fakeAnalysis, regex: { score: 75, triggers: [], details: {} }, ai: null, timestamp: new Date().toISOString(), cached: false });

    const response = await POST(makeRequest({ value: 'https://example.com' }));

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.data.inputValue).toBe('https://example.com');
    expect(mockedAddToHistory).toHaveBeenCalledWith(
      fakeAnalysis.analysisId,
      fakeAnalysis.inputType,
      fakeAnalysis.inputValue,
      fakeAnalysis.score,
      fakeAnalysis.risk,
      fakeAnalysis.scamTypes,
    );
  });

  it('utilise le type fourni par le client', async () => {
    mockedAnalyze.mockResolvedValue({ ...fakeAnalysis, inputType: 'phone', regex: { score: 75, triggers: [], details: {} }, ai: null, timestamp: new Date().toISOString(), cached: false });

    await POST(makeRequest({ value: '0612345678', type: 'phone' }));

    expect(mockedAnalyze).toHaveBeenCalledWith(expect.objectContaining({ type: 'phone', value: '0612345678' }));
  });

  it('détecte automatiquement le type si non fourni', async () => {
    mockedDetectType.mockReturnValue('url');
    mockedAnalyze.mockResolvedValue({ ...fakeAnalysis, regex: { score: 75, triggers: [], details: {} }, ai: null, timestamp: new Date().toISOString(), cached: false });

    await POST(makeRequest({ value: 'https://example.com' }));

    expect(mockedDetectType).toHaveBeenCalledWith('https://example.com');
  });

  it('renvoie 401 si la clé app est invalide', async () => {
    mockedAuthenticate.mockReturnValue(NextResponse.json({ error: 'Clé application invalide.' }, { status: 401 }));

    const response = await POST(makeRequest({ value: 'test' }));

    expect(response.status).toBe(401);
    expect(mockedAnalyze).not.toHaveBeenCalled();
  });

  it('renvoie 429 si le rate limiting par appareil refuse', async () => {
    mockedCheckRateLimit.mockImplementation(async (key) =>
      key.toString().includes('device')
        ? { allowed: false, remaining: 0, resetAt: Date.now() + 60_000 }
        : { allowed: true, remaining: 59, resetAt: Date.now() + 60_000 },
    );

    const response = await POST(makeRequest({ value: 'test' }));

    expect(response.status).toBe(429);
    expect(mockedAnalyze).not.toHaveBeenCalled();
  });

  it('renvoie 415 si le Content-Type est incorrect', async () => {
    const request = new NextRequest('http://localhost/api/mobile/v1/analyze', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify({ value: 'test' }),
    });

    const response = await POST(request);

    expect(response.status).toBe(415);
  });

  it('renvoie 400 si le corps est invalide', async () => {
    const response = await POST(makeRequest({ missing: 'value' }));

    expect(response.status).toBe(400);
    expect(mockedAnalyze).not.toHaveBeenCalled();
  });

  it('renvoie 400 si la valeur dépasse la taille maximale', async () => {
    const response = await POST(makeRequest({ value: 'a'.repeat(10_001) }));

    expect(response.status).toBe(400);
  });

  it('renvoie 400 sur erreur de sanitisation', async () => {
    mockedAnalyze.mockRejectedValue(new SanitizationError('Valeur invalide.', 'value'));

    const response = await POST(makeRequest({ value: 'valid-looking' }));

    expect(response.status).toBe(400);
  });

  it('renvoie 500 sur erreur interne inattendue', async () => {
    mockedAnalyze.mockRejectedValue(new Error('Boom'));

    const response = await POST(makeRequest({ value: 'https://example.com' }));

    expect(response.status).toBe(500);
  });
});
