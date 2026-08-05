/**
 * @file app/api/sdk/request/route.test.ts
 *
 * Protection de la demande de clé API : rate limiting, taille de payload
 * et Turnstile.
 */

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';

import { POST } from './route';
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';
import { createSupabaseServerClient } from '@/app/admin/server';

jest.mock('@/lib/turnstile', () => ({
  isTurnstileToken: jest.fn(),
  verifyTurnstileToken: jest.fn(),
  isLocalhostRequest: jest.fn().mockReturnValue(true),
}));

jest.mock('@/app/admin/server');
jest.mock('next/headers', () => ({
  cookies: jest.fn().mockResolvedValue({
    get: jest.fn().mockReturnValue(null),
    set: jest.fn(),
    delete: jest.fn(),
  }),
}));

const mockedIsTurnstileToken = isTurnstileToken as jest.MockedFunction<typeof isTurnstileToken>;
const mockedVerifyTurnstileToken = verifyTurnstileToken as jest.MockedFunction<typeof verifyTurnstileToken>;
const mockedCreateSupabaseServerClient = createSupabaseServerClient as jest.MockedFunction<typeof createSupabaseServerClient>;

function buildBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    organizationName: 'Test Org',
    contactName: 'Jane Doe',
    email: 'jane@example.com',
    website: 'https://example.com',
    useCase: 'Je souhaite intégrer le SDK dans mon application web pour protéger mes utilisateurs.',
    expectedVolume: 'low',
    turnstileToken: 'valid-token',
    ...overrides,
  };
}

function makeRequest(body: Record<string, unknown>, headers?: Record<string, string>): Request {
  return new Request('http://localhost:3000/api/sdk/request', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedIsTurnstileToken.mockReturnValue(true);
  mockedVerifyTurnstileToken.mockResolvedValue({ success: true, errorCodes: [] });
  mockedCreateSupabaseServerClient.mockReturnValue({
    from: jest.fn().mockReturnValue({
      insert: jest.fn().mockResolvedValue({ error: null }),
    }),
  } as unknown as ReturnType<typeof createSupabaseServerClient>);
});

describe('POST /api/sdk/request', () => {
  it('accepte une demande valide', async () => {
    const response = await POST(makeRequest(buildBody()) as unknown as import('next/server').NextRequest);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
  });

  it('exige un captcha Turnstile', async () => {
    mockedIsTurnstileToken.mockReturnValue(false);
    const response = await POST(makeRequest(buildBody({ turnstileToken: '' })) as unknown as import('next/server').NextRequest);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringContaining('Captcha') });
  });

  it('refuse un captcha invalide', async () => {
    mockedVerifyTurnstileToken.mockResolvedValue({ success: false, errorCodes: ['invalid-input-response'] });
    const response = await POST(makeRequest(buildBody()) as unknown as import('next/server').NextRequest);
    expect(response.status).toBe(403);
  });

  it('rejette un payload trop volumineux', async () => {
    const response = await POST(
      new Request('http://localhost:3000/api/sdk/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': '100000' },
        body: JSON.stringify(buildBody()),
      }) as unknown as import('next/server').NextRequest,
    );
    expect(response.status).toBe(413);
  });

  it('limite le nombre de demandes par IP', async () => {
    const body = buildBody();
    const headers = { 'x-forwarded-for': '1.2.3.4' };
    for (let i = 0; i < 10; i++) {
      await POST(makeRequest(body, headers) as unknown as import('next/server').NextRequest);
    }
    const blocked = await POST(makeRequest(body, headers) as unknown as import('next/server').NextRequest);
    expect(blocked.status).toBe(429);
  });
});
