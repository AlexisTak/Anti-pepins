import { NextRequest } from 'next/server';
import { PATCH as contactPatch, DELETE as contactDelete } from '@/app/api/admin/contacts/[id]/route';
import { PATCH as reportPatch, DELETE as reportDelete } from '@/app/api/admin/reports/[id]/route';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getAdminRequestContext } from '@/lib/supabase/auth';
import { sendAdminReply } from '@/lib/admin-reply-email';

jest.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: jest.fn(),
}));

jest.mock('@/lib/supabase/auth', () => ({
  getAdminRequestContext: jest.fn(),
}));

jest.mock('@/lib/admin-reply-email', () => ({
  sendAdminReply: jest.fn(async () => undefined),
}));

jest.mock('@/lib/ratelimit', () => ({
  getClientIp: jest.fn(() => '127.0.0.1'),
  checkRateLimit: jest.fn(async () => ({ allowed: true, remaining: 29, resetAt: Date.now() + 60000 })),
}));

jest.mock('@/lib/admin-audit', () => ({
  logAdminAction: jest.fn(async () => undefined),
}));

function makeRequest(method: 'PATCH' | 'DELETE', path: string, body?: unknown): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

function makeMaybeSingle(data: Record<string, unknown> | null) {
  return {
    maybeSingle: jest.fn(async () => ({ data, error: null })),
  };
}

function makeEqWithSingle(data: Record<string, unknown> | null) {
  return {
    eq: jest.fn(() => makeMaybeSingle(data)),
  };
}

function makeDeleteChain(data: Record<string, unknown> | null) {
  return {
    eq: jest.fn(() => ({
      select: jest.fn(() => makeMaybeSingle(data)),
    })),
  };
}

function makeAdminSupabase(options?: {
  contact?: Record<string, unknown> | null;
  report?: Record<string, unknown> | null;
  contactDeleteData?: Record<string, unknown> | null;
  reportDeleteData?: Record<string, unknown> | null;
}) {
  return {
    from: jest.fn((table: string) => {
      if (table === 'contacts') {
        return {
          select: jest.fn(() => makeEqWithSingle(options?.contact ?? null)),
          update: jest.fn(() => ({
            eq: jest.fn(async () => ({ error: null })),
          })),
          delete: jest.fn(() => makeDeleteChain(options?.contactDeleteData ?? null)),
        };
      }

      if (table === 'reports') {
        return {
          select: jest.fn(() => makeEqWithSingle(options?.report ?? null)),
          update: jest.fn(() => ({
            eq: jest.fn(async () => ({ error: null })),
          })),
          delete: jest.fn(() => makeDeleteChain(options?.reportDeleteData ?? null)),
        };
      }

      throw new Error(`Unexpected table ${table}`);
    }),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  (getAdminRequestContext as jest.Mock).mockResolvedValue({ userId: 'admin-1', userEmail: 'admin@example.com' });
});

describe('admin contacts and reports actions', () => {
  it('PATCH /api/admin/contacts/[id] sends a reply and marks the contact as handled', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeAdminSupabase({
        contact: {
          id: 12,
          email: 'contact@example.com',
          fullname: 'Jean Dupont',
          subject: 'question',
        },
      })
    );

    const response = await contactPatch(
      makeRequest('PATCH', '/api/admin/contacts/12', {
        action: 'reply',
        subject: 'Votre demande',
        message: 'Bonjour, nous revenons vers vous avec une réponse complète.',
      }),
      { params: Promise.resolve({ id: '12' }) }
    );

    expect(response.status).toBe(200);
    expect(sendAdminReply).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'contact@example.com',
        kind: 'contact',
      })
    );
  });

  it('DELETE /api/admin/contacts/[id] removes a contact', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeAdminSupabase({
        contactDeleteData: { id: 12 },
      })
    );

    const response = await contactDelete(
      makeRequest('DELETE', '/api/admin/contacts/12'),
      { params: Promise.resolve({ id: '12' }) }
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as { message: string };
    expect(body.message).toContain('supprimé');
  });

  it('PATCH /api/admin/reports/[id] sends a reply when an email is available', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeAdminSupabase({
        report: {
          id: 8,
          contact_email: 'victime@example.com',
          scam_type: 'phishing',
          incident_date: '2026-04-10',
        },
      })
    );

    const response = await reportPatch(
      makeRequest('PATCH', '/api/admin/reports/8', {
        action: 'reply',
        subject: 'Suite à votre signalement',
        message: 'Bonjour, nous avons bien reçu votre signalement et revenons vers vous avec des conseils.',
      }),
      { params: Promise.resolve({ id: '8' }) }
    );

    expect(response.status).toBe(200);
    expect(sendAdminReply).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'victime@example.com',
        kind: 'report',
      })
    );
  });

  it('DELETE /api/admin/reports/[id] removes a report', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue(
      makeAdminSupabase({
        reportDeleteData: { id: 8 },
      })
    );

    const response = await reportDelete(
      makeRequest('DELETE', '/api/admin/reports/8'),
      { params: Promise.resolve({ id: '8' }) }
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as { message: string };
    expect(body.message).toContain('supprimé');
  });
});