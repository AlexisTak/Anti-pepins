/**
 * @file app/api/mobile/v1/config/__tests__/route.test.ts
 *
 * Tests d'intégration de l'endpoint de configuration distante.
 */

import { NextRequest } from 'next/server';
import { GET } from '../route';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';

jest.mock('@/lib/ratelimit');

const mockedCheckRateLimit = checkRateLimit as jest.MockedFunction<typeof checkRateLimit>;
const mockedGetClientIp = getClientIp as jest.MockedFunction<typeof getClientIp>;

function makeRequest(): NextRequest {
  return new NextRequest('http://localhost/api/mobile/v1/config');
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedGetClientIp.mockReturnValue('127.0.0.1');
  mockedCheckRateLimit.mockResolvedValue({ allowed: true, remaining: 29, resetAt: Date.now() + 60_000 });
});

describe('GET /api/mobile/v1/config', () => {
  it('renvoie la version minimale et les feature flags', async () => {
    const response = await GET(makeRequest());

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.data.minAppVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(json.data.features).toEqual(
      expect.objectContaining({
        analyze: expect.any(Boolean),
        report: expect.any(Boolean),
        blacklistSync: expect.any(Boolean),
      }),
    );
  });

  it('renvoie 429 si le rate limiting refuse', async () => {
    mockedCheckRateLimit.mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now() + 60_000 });

    const response = await GET(makeRequest());

    expect(response.status).toBe(429);
  });
});
