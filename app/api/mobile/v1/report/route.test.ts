/**
 * @file app/api/mobile/v1/report/route.test.ts
 *
 * Signalement mobile : auth par clé API, limite par appareil, validation.
 * Pas de Turnstile ici (contrairement à /api/report) — voir l'en-tête de route.ts.
 */

import type { NextRequest } from 'next/server';
import { POST } from './route';
import { validateApiKey, incrementUsageAndCheckQuota, isValidApiKeyFormat } from '@/lib/api-keys';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { recordReportEntities, loadListsFromSupabase } from '@/lib/analyzer';

jest.mock('@/lib/api-keys');
jest.mock('@/lib/supabase/server');
jest.mock('@/lib/analyzer', () => ({
  recordReportEntities: jest.fn().mockResolvedValue(undefined),
  loadListsFromSupabase: jest.fn().mockResolvedValue(undefined),
}));

const mockedIsValidApiKeyFormat = isValidApiKeyFormat as jest.MockedFunction<typeof isValidApiKeyFormat>;
const mockedValidateApiKey = validateApiKey as jest.MockedFunction<typeof validateApiKey>;
const mockedIncrementUsage = incrementUsageAndCheckQuota as jest.MockedFunction<typeof incrementUsageAndCheckQuota>;
const mockedCreateSupabaseServerClient = createServerSupabaseClient as jest.MockedFunction<typeof createServerSupabaseClient>;

// lib/rate-limit garde son état en mémoire pour tout le fichier de test : chaque
// test utilise un deviceId distinct pour ne pas hériter du quota d'un test précédent.
let deviceIdCounter = 0;
function freshDeviceId(): string {
  deviceIdCounter += 1;
  return `11111111-2222-4333-8444-${deviceIdCounter.toString().padStart(12, '0')}`;
}

function buildBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    deviceId: freshDeviceId(),
    scamType: 'phishing',
    incidentDate: '2026-08-01',
    description: 'Un message frauduleux prétendant venir de ma banque me demandait mes codes.',
    ...overrides,
  };
}

function makeRequest(body: Record<string, unknown>, headers?: Record<string, string>): NextRequest {
  return new Request('http://localhost:3000/api/mobile/v1/report', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ap_sk_testtesttesttesttesttesttesttesttesttest',
      ...headers,
    },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedIsValidApiKeyFormat.mockReturnValue(true);
  mockedValidateApiKey.mockResolvedValue({ valid: true, key: { id: 'key-1' } } as never);
  mockedIncrementUsage.mockResolvedValue({ success: true });
  mockedCreateSupabaseServerClient.mockReturnValue({
    from: jest.fn().mockReturnValue({
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: { id: 42 }, error: null }),
        }),
      }),
    }),
  } as unknown as ReturnType<typeof createServerSupabaseClient>);
});

describe('POST /api/mobile/v1/report', () => {
  it('accepte un signalement valide', async () => {
    const response = await POST(makeRequest(buildBody()));
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({ success: true });
    expect(recordReportEntities).toHaveBeenCalled();
    expect(loadListsFromSupabase).toHaveBeenCalled();
  });

  it('refuse sans clé API', async () => {
    const response = await makeUnauthenticated(buildBody());
    expect(response.status).toBe(401);
  });

  it('refuse une clé API invalide', async () => {
    mockedValidateApiKey.mockResolvedValue({ valid: false, error: 'not_found', message: 'Clé inconnue' });
    const response = await POST(makeRequest(buildBody()));
    expect(response.status).toBe(401);
  });

  it('refuse au-delà du quota de la clé', async () => {
    mockedIncrementUsage.mockResolvedValue({ success: false, error: 'Quota dépassé' });
    const response = await POST(makeRequest(buildBody()));
    expect(response.status).toBe(429);
  });

  it("exige un deviceId au format UUID", async () => {
    const response = await POST(makeRequest(buildBody({ deviceId: 'not-a-uuid' })));
    expect(response.status).toBe(400);
  });

  it('limite le nombre de signalements par appareil', async () => {
    const body = buildBody();
    for (let i = 0; i < 3; i++) {
      await POST(makeRequest(body));
    }
    const blocked = await POST(makeRequest(body));
    expect(blocked.status).toBe(429);
  });

  it('rejette une description trop courte', async () => {
    const response = await POST(makeRequest(buildBody({ description: 'trop court' })));
    expect(response.status).toBe(422);
  });

  it("rejette un type d'arnaque invalide", async () => {
    const response = await POST(makeRequest(buildBody({ scamType: 'not-a-type' })));
    expect(response.status).toBe(422);
  });
});

async function makeUnauthenticated(body: Record<string, unknown>) {
  const request = new Request('http://localhost:3000/api/mobile/v1/report', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
  return POST(request);
}
