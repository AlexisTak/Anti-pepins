import { NextRequest } from 'next/server';
import { POST as contactPost } from '@/app/api/contact/route';
import { POST as reportPost } from '@/app/api/report/route';
import { POST as newsletterPost } from '@/app/api/newsletter/route';
import { POST as temoignagePost } from '@/app/api/temoignage/route';
import { createServerSupabaseClient } from '@/lib/supabase/server';

jest.mock('@/lib/ratelimit', () => ({
  checkRateLimit: jest.fn(async () => ({ allowed: true, resetAt: Date.now() + 60_000 })),
  getClientIp: jest.fn(() => '127.0.0.1'),
}));

jest.mock('@/lib/turnstile', () => ({
  isTurnstileToken: jest.fn((token: unknown) => typeof token === 'string' && token.length > 0),
  verifyTurnstileToken: jest.fn(async () => ({ success: true, errorCodes: [] })),
}));

jest.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: jest.fn(),
}));

type InsertPayload = Record<string, unknown>;
type MaybeInsertPayload = InsertPayload | InsertPayload[] | null;

type MockSupabase = {
  from: jest.Mock;
};

function makeMaybeSingle(data: Record<string, unknown> | null) {
  return {
    maybeSingle: jest.fn(async () => ({ data, error: null })),
  };
}

function makeEqChain(data: Record<string, unknown> | null) {
  return {
    eq: jest.fn(() => makeMaybeSingle(data)),
  };
}

function makeRequest(path: string, body: unknown): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function makeInsertSupabase(onInsert?: (table: string, payload: InsertPayload | InsertPayload[]) => void): MockSupabase {
  return {
    from: jest.fn((table: string) => ({
      insert: jest.fn(async (payload: InsertPayload | InsertPayload[]) => {
        onInsert?.(table, payload);
        return { error: null };
      }),
    })),
  };
}

function makeNewsletterSupabase(options?: { existing?: boolean; inserted?: (payload: InsertPayload | InsertPayload[]) => void }): MockSupabase {
  return {
    from: jest.fn((table: string) => {
      if (table !== 'newsletter_subscriptions') {
        throw new Error(`Unexpected table ${table}`);
      }

      return {
        select: jest.fn(() => makeEqChain(options?.existing ? { id: 'existing-id' } : null)),
        insert: jest.fn(async (payload: InsertPayload | InsertPayload[]) => {
          options?.inserted?.(payload);
          return { error: null };
        }),
      };
    }),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('form API routes', () => {
  it('POST /api/contact inserts into contacts', async () => {
    let insertedTable = '';
    let insertedPayload: MaybeInsertPayload = null;

    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeInsertSupabase((table, payload) => {
        insertedTable = table;
        insertedPayload = payload;
      })
    );

    const response = await contactPost(
      makeRequest('/api/contact', {
        fullname: 'Jean Dupont',
        email: 'jean@example.com',
        subject: 'question',
        message: 'Bonjour, je souhaite obtenir plus d informations sur votre service.',
        turnstileToken: 'token-ok',
      })
    );

    expect(response.status).toBe(201);
    expect(insertedTable).toBe('contacts');
    expect(insertedPayload).toMatchObject({
      fullname: 'Jean Dupont',
      email: 'jean@example.com',
      subject: 'question',
    });
  });

  it('POST /api/report accepts other and inserts into reports', async () => {
    let insertedTable = '';
    let insertedPayload: MaybeInsertPayload = null;

    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeInsertSupabase((table, payload) => {
        insertedTable = table;
        insertedPayload = payload;
      })
    );

    const response = await reportPost(
      makeRequest('/api/report', {
        scamType: 'other',
        incidentDate: '2026-04-10',
        description: 'Une Escroquerie inhabituelle avec un faux service client qui demande un virement urgent.',
        amount: '150',
        contactEmail: 'victime@example.com',
        receiveCopy: true,
        needHelp: false,
        turnstileToken: 'token-ok',
      })
    );

    expect(response.status).toBe(201);
    expect(insertedTable).toBe('reports');
    expect(insertedPayload).toMatchObject({
      scam_type: 'other',
      incident_date: '2026-04-10',
      receive_copy: true,
    });
  });

  it('POST /api/newsletter inserts normalized email', async () => {
    let insertedPayload: MaybeInsertPayload = null;

    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeNewsletterSupabase({
        existing: false,
        inserted: (payload) => {
          insertedPayload = payload;
        },
      })
    );

    const response = await newsletterPost(
      makeRequest('/api/newsletter', {
        email: 'TEST@Example.COM',
        turnstileToken: 'token-ok',
      })
    );

    expect(response.status).toBe(201);
    expect(insertedPayload).toMatchObject({
      email: 'test@example.com',
      is_active: true,
    });
  });

  it('POST /api/newsletter hides whether an email is already subscribed', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeNewsletterSupabase({ existing: true })
    );

    const response = await newsletterPost(
      makeRequest('/api/newsletter', {
        email: 'test@example.com',
        turnstileToken: 'token-ok',
      })
    );

    expect(response.status).toBe(201);
    const body = await response.json() as { success: boolean; message: string };
    expect(body.success).toBe(true);
    expect(body.message).toContain('pris en compte');
  });

  it('POST /api/temoignage inserts into temoignages', async () => {
    let insertedTable = '';
    let insertedPayload: MaybeInsertPayload = null;

    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeInsertSupabase((table, payload) => {
        insertedTable = table;
        insertedPayload = payload;
      })
    );

    const response = await temoignagePost(
      makeRequest('/api/temoignage', {
        prenom: 'Julie',
        age: 34,
        scamType: 'autre',
        incidentDate: '2026-04-01',
        content: 'J ai reçu plusieurs messages insistants me demandant de payer des frais pour débloquer un faux gain.',
        turnstileToken: 'token-ok',
      })
    );

    expect(response.status).toBe(201);
    expect(insertedTable).toBe('temoignages');
    expect(insertedPayload).toMatchObject({
      prenom: 'Julie',
      age: 34,
      scam_type: 'autre',
    });
  });
});
