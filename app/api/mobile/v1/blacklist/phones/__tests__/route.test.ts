/**
 * @file app/api/mobile/v1/blacklist/phones/__tests__/route.test.ts
 *
 * Tests d'intégration de la sync blacklist téléphone.
 */

import { NextRequest, NextResponse } from 'next/server';
import { GET } from '../route';
import { loadListsFromSupabase, getBlacklist } from '@/lib/analyzer';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { authenticateMobileRequest, isMobileAuthError } from '@/lib/mobile/device';

jest.mock('@/lib/analyzer');
jest.mock('@/lib/ratelimit');
jest.mock('@/lib/mobile/device');

const mockedLoadLists = loadListsFromSupabase as jest.MockedFunction<typeof loadListsFromSupabase>;
const mockedGetBlacklist = getBlacklist as jest.MockedFunction<typeof getBlacklist>;
const mockedCheckRateLimit = checkRateLimit as jest.MockedFunction<typeof checkRateLimit>;
const mockedGetClientIp = getClientIp as jest.MockedFunction<typeof getClientIp>;
const mockedAuthenticate = authenticateMobileRequest as jest.MockedFunction<typeof authenticateMobileRequest>;
const mockedIsAuthError = isMobileAuthError as jest.MockedFunction<typeof isMobileAuthError>;

function makeRequest(headers?: Record<string, string>): NextRequest {
  return new NextRequest('http://localhost/api/mobile/v1/blacklist/phones', {
    headers: headers ?? {},
  });
}

function successRateLimit() {
  mockedCheckRateLimit.mockResolvedValue({ allowed: true, remaining: 5, resetAt: Date.now() + 60_000 });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedAuthenticate.mockReturnValue({ deviceId: 'test-device' });
  mockedIsAuthError.mockImplementation((result) => result instanceof NextResponse);
  mockedGetClientIp.mockReturnValue('127.0.0.1');
  successRateLimit();
  mockedLoadLists.mockResolvedValue(undefined);
});

describe('GET /api/mobile/v1/blacklist/phones', () => {
  it('renvoie les numéros E.164 triés avec un ETag', async () => {
    mockedGetBlacklist.mockReturnValue([
      { value: '06 12 34 56 78', type: 'phone', reason: 'spam', addedAt: '', addedBy: '' },
      { value: '+33687654321', type: 'phone', reason: 'spam', addedAt: '', addedBy: '' },
      { value: '+33123456789', type: 'phone', reason: 'spam', addedAt: '', addedBy: '' },
      { value: 'not-a-phone', type: 'url', reason: 'spam', addedAt: '', addedBy: '' },
    ]);

    const response = await GET(makeRequest());

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.data.format).toBe('E.164');
    expect(json.data.phones).toEqual(['+33123456789', '+33612345678', '+33687654321']);
    expect(response.headers.get('etag')).toMatch(/^"bl-phones-[a-f0-9]+"$/);
  });

  it('renvoie 304 si le ETag correspond', async () => {
    mockedGetBlacklist.mockReturnValue([
      { value: '+33123456789', type: 'phone', reason: 'spam', addedAt: '', addedBy: '' },
    ]);

    const first = await GET(makeRequest());
    const etag = first.headers.get('etag')!;

    const second = await GET(makeRequest({ 'if-none-match': etag }));
    expect(second.status).toBe(304);
  });

  it('renvoie 401 si l\'authentification échoue', async () => {
    mockedAuthenticate.mockReturnValue(NextResponse.json({ error: 'Non autorisé' }, { status: 401 }));

    const response = await GET(makeRequest());

    expect(response.status).toBe(401);
  });

  it('renvoie 429 si le rate limiting refuse', async () => {
    mockedCheckRateLimit.mockImplementation(async (key) =>
      key.toString().includes('device')
        ? { allowed: false, remaining: 0, resetAt: Date.now() + 60_000 }
        : { allowed: true, remaining: 29, resetAt: Date.now() + 60_000 },
    );

    const response = await GET(makeRequest());

    expect(response.status).toBe(429);
  });
});
