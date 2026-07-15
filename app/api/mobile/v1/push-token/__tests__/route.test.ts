/**
 * @file app/api/mobile/v1/push-token/__tests__/route.test.ts
 *
 * Tests d'intégration de l'endpoint d'enregistrement des tokens push.
 */

import { NextRequest, NextResponse } from 'next/server';
import { POST, DELETE } from '../route';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { authenticateMobileRequest, isMobileAuthError } from '@/lib/mobile/device';

jest.mock('@/lib/supabase/server');
jest.mock('@/lib/ratelimit');
jest.mock('@/lib/mobile/device');

const mockedCreateClient = createServerSupabaseClient as jest.MockedFunction<typeof createServerSupabaseClient>;
const mockedCheckRateLimit = checkRateLimit as jest.MockedFunction<typeof checkRateLimit>;
const mockedGetClientIp = getClientIp as jest.MockedFunction<typeof getClientIp>;
const mockedAuthenticate = authenticateMobileRequest as jest.MockedFunction<typeof authenticateMobileRequest>;
const mockedIsAuthError = isMobileAuthError as jest.MockedFunction<typeof isMobileAuthError>;

const mockUpsert = jest.fn();
const mockDelete = jest.fn();
const mockEq = jest.fn();

function makePostRequest(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/mobile/v1/push-token', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function makeDeleteRequest(): NextRequest {
  return new NextRequest('http://localhost/api/mobile/v1/push-token', {
    method: 'DELETE',
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedAuthenticate.mockReturnValue({ deviceId: 'test-device' });
  mockedIsAuthError.mockImplementation((result) => result instanceof NextResponse);
  mockedGetClientIp.mockReturnValue('127.0.0.1');
  mockedCheckRateLimit.mockResolvedValue({ allowed: true, remaining: 4, resetAt: Date.now() + 60_000 });

  mockUpsert.mockResolvedValue({ error: null });
  mockEq.mockResolvedValue({ error: null });
  mockDelete.mockReturnValue({ eq: mockEq });
  mockedCreateClient.mockReturnValue({
    from: jest.fn().mockReturnValue({ upsert: mockUpsert, delete: mockDelete }),
  } as unknown as ReturnType<typeof createServerSupabaseClient>);
});

describe('POST /api/mobile/v1/push-token', () => {
  it('enregistre un token push Expo valide', async () => {
    const response = await POST(
      makePostRequest({ token: 'ExponentPushToken[abc123]', platform: 'android' }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        device_id: 'test-device',
        token:     'ExponentPushToken[abc123]',
        platform:  'android',
      }),
      { onConflict: 'device_id' },
    );
  });

  it('accepte le format ExpoPushToken', async () => {
    const response = await POST(
      makePostRequest({ token: 'ExpoPushToken[xyz]', platform: 'ios' }),
    );

    expect(response.status).toBe(200);
  });

  it('rejette un token au format arbitraire', async () => {
    const response = await POST(
      makePostRequest({ token: 'pas-un-token-expo', platform: 'ios' }),
    );

    expect(response.status).toBe(400);
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it('rejette une plateforme inconnue', async () => {
    const response = await POST(
      makePostRequest({ token: 'ExponentPushToken[abc]', platform: 'web' }),
    );

    expect(response.status).toBe(400);
  });

  it('renvoie 401 si l\'authentification mobile échoue', async () => {
    mockedAuthenticate.mockReturnValue(NextResponse.json({ error: 'Non autorisé' }, { status: 401 }));

    const response = await POST(
      makePostRequest({ token: 'ExponentPushToken[abc]', platform: 'ios' }),
    );

    expect(response.status).toBe(401);
  });

  it('renvoie 429 si le rate limiting refuse', async () => {
    mockedCheckRateLimit.mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now() + 60_000 });

    const response = await POST(
      makePostRequest({ token: 'ExponentPushToken[abc]', platform: 'ios' }),
    );

    expect(response.status).toBe(429);
  });

  it('renvoie 415 sans Content-Type JSON', async () => {
    const request = new NextRequest('http://localhost/api/mobile/v1/push-token', {
      method: 'POST',
      body: 'token=abc',
    });

    const response = await POST(request);

    expect(response.status).toBe(415);
  });

  it('renvoie 500 si Supabase échoue', async () => {
    mockUpsert.mockResolvedValue({ error: { message: 'db down' } });

    const response = await POST(
      makePostRequest({ token: 'ExponentPushToken[abc]', platform: 'ios' }),
    );

    expect(response.status).toBe(500);
  });
});

describe('DELETE /api/mobile/v1/push-token', () => {
  it('supprime le token de l\'appareil', async () => {
    const response = await DELETE(makeDeleteRequest());

    expect(response.status).toBe(200);
    expect(mockEq).toHaveBeenCalledWith('device_id', 'test-device');
  });

  it('renvoie 401 si l\'authentification mobile échoue', async () => {
    mockedAuthenticate.mockReturnValue(NextResponse.json({ error: 'Non autorisé' }, { status: 401 }));

    const response = await DELETE(makeDeleteRequest());

    expect(response.status).toBe(401);
  });

  it('renvoie 500 si Supabase échoue', async () => {
    mockEq.mockResolvedValue({ error: { message: 'db down' } });

    const response = await DELETE(makeDeleteRequest());

    expect(response.status).toBe(500);
  });
});
