/**
 * @file app/api/mobile/v1/report/__tests__/route.test.ts
 *
 * Tests d'intégration de l'endpoint mobile de signalement.
 */

import { NextRequest, NextResponse } from 'next/server';
import { POST } from '../route';
import { getHistoryById, markAsReported, addReportedScam } from '@/lib/analyzer';
import type { AnalysisHistory } from '@/lib/analyzer';
import { checkRateLimit, getClientIp } from '@/lib/ratelimit';
import { authenticateMobileRequest, isMobileAuthError } from '@/lib/mobile/device';

jest.mock('@/lib/analyzer');
jest.mock('@/lib/ratelimit');
jest.mock('@/lib/mobile/device');

const mockedGetHistoryById = getHistoryById as jest.MockedFunction<typeof getHistoryById>;
const mockedMarkAsReported = markAsReported as jest.MockedFunction<typeof markAsReported>;
const mockedAddReportedScam = addReportedScam as jest.MockedFunction<typeof addReportedScam>;
const mockedCheckRateLimit = checkRateLimit as jest.MockedFunction<typeof checkRateLimit>;
const mockedGetClientIp = getClientIp as jest.MockedFunction<typeof getClientIp>;
const mockedAuthenticate = authenticateMobileRequest as jest.MockedFunction<typeof authenticateMobileRequest>;
const mockedIsAuthError = isMobileAuthError as jest.MockedFunction<typeof isMobileAuthError>;

function makeRequest(body: unknown): NextRequest {
  return new NextRequest('http://localhost/api/mobile/v1/report', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function successRateLimit() {
  mockedCheckRateLimit.mockResolvedValue({ allowed: true, remaining: 4, resetAt: Date.now() + 60_000 });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedAuthenticate.mockReturnValue({ deviceId: 'test-device' });
  mockedIsAuthError.mockImplementation((result) => result instanceof NextResponse);
  mockedGetClientIp.mockReturnValue('127.0.0.1');
  successRateLimit();
  mockedMarkAsReported.mockResolvedValue(true);
  mockedAddReportedScam.mockResolvedValue({
    id: 'scam-1',
    value: 'https://example.com',
    type: 'url',
    score: 75,
    scamTypes: ['phishing'],
    details: 'Signalement utilisateur (mobile)',
    reportedAt: new Date().toISOString(),
  });
});

const fakeHistory: AnalysisHistory = {
  id: 'abc-123',
  inputValue: 'https://example.com',
  inputType: 'url',
  score: 75,
  risk: 'dangerous',
  scamTypes: ['phishing'],
  timestamp: new Date().toISOString(),
  reported: false,
};

describe('POST /api/mobile/v1/report', () => {
  it('signale une analyse existante', async () => {
    mockedGetHistoryById.mockResolvedValue(fakeHistory);

    const response = await POST(makeRequest({ analysisId: 'abc-123' }));

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(mockedMarkAsReported).toHaveBeenCalledWith('abc-123');
    expect(mockedAddReportedScam).toHaveBeenCalledWith(
      fakeHistory.inputValue,
      fakeHistory.inputType,
      fakeHistory.score,
      fakeHistory.scamTypes,
      'Signalement utilisateur (mobile)',
    );
  });

  it('signale avec des détails personnalisés', async () => {
    mockedGetHistoryById.mockResolvedValue(fakeHistory);

    await POST(makeRequest({ analysisId: 'abc-123', details: '  SMS reçu ce matin  ' }));

    expect(mockedAddReportedScam).toHaveBeenCalledWith(
      fakeHistory.inputValue,
      fakeHistory.inputType,
      fakeHistory.score,
      fakeHistory.scamTypes,
      'SMS reçu ce matin',
    );
  });

  it('renvoie 404 si l\'analyse est introuvable', async () => {
    mockedGetHistoryById.mockResolvedValue(undefined);

    const response = await POST(makeRequest({ analysisId: 'missing' }));

    expect(response.status).toBe(404);
    expect(mockedMarkAsReported).not.toHaveBeenCalled();
  });

  it('renvoie 401 si l\'authentification mobile échoue', async () => {
    mockedAuthenticate.mockReturnValue(NextResponse.json({ error: 'Non autorisé' }, { status: 401 }));

    const response = await POST(makeRequest({ analysisId: 'abc-123' }));

    expect(response.status).toBe(401);
  });

  it('renvoie 429 si le rate limiting refuse', async () => {
    mockedCheckRateLimit.mockImplementation(async (key) =>
      key.toString().includes('device')
        ? { allowed: false, remaining: 0, resetAt: Date.now() + 60_000 }
        : { allowed: true, remaining: 29, resetAt: Date.now() + 60_000 },
    );

    const response = await POST(makeRequest({ analysisId: 'abc-123' }));

    expect(response.status).toBe(429);
  });

  it('renvoie 400 si le corps est invalide', async () => {
    const response = await POST(makeRequest({ details: 'sans analysisId' }));

    expect(response.status).toBe(400);
    expect(mockedGetHistoryById).not.toHaveBeenCalled();
  });
});
