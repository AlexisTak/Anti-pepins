import { NextRequest } from 'next/server';
import { GET as getAdminSessions } from '@/app/api/admin/chat/sessions/route';
import { GET as getAdminSession } from '@/app/api/admin/chat/session/[sessionId]/route';
import { POST as replyToAdminSession } from '@/app/api/admin/chat/session/[sessionId]/reply/route';
import { DELETE as deleteAdminMessages } from '@/app/api/admin/chat/messages/route';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getAdminRequestContext } from '@/lib/supabase/auth';
import { logAdminAction } from '@/lib/admin-audit';

jest.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: jest.fn(),
}));

jest.mock('@/lib/supabase/auth', () => ({
  getAdminRequestContext: jest.fn(),
}));

jest.mock('@/lib/admin-audit', () => ({
  logAdminAction: jest.fn(async () => undefined),
}));

jest.mock('@/lib/ratelimit', () => ({
  getClientIp: jest.fn(() => '127.0.0.1'),
  checkRateLimit: jest.fn(async () => ({ allowed: true, remaining: 29, resetAt: Date.now() + 60000 })),
}));

const SESSION_ID = '123e4567-e89b-42d3-a456-426614174000';

function asAdmin() {
  (getAdminRequestContext as jest.Mock).mockResolvedValue({
    userId: 'admin-1',
    userEmail: 'admin@example.com',
  });
}

describe('admin chat API security', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects unauthenticated access to the admin sessions endpoint', async () => {
    (getAdminRequestContext as jest.Mock).mockResolvedValue(null);

    const response = await getAdminSessions();

    expect(response.status).toBe(401);
  });

  it('rejects invalid session identifiers on the admin session endpoint', async () => {
    asAdmin();

    const response = await getAdminSession(
      new NextRequest(`http://localhost:3000/api/admin/chat/session/not-a-uuid`),
      { params: Promise.resolve({ sessionId: 'not-a-uuid' }) }
    );

    expect(response.status).toBe(400);
  });

  it('persists an admin reply server-side and logs the action', async () => {
    asAdmin();
    (createServerSupabaseClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        insert: jest.fn(async () => ({ error: null })),
      })),
    });

    const response = await replyToAdminSession(
      new NextRequest(`http://localhost:3000/api/admin/chat/session/${SESSION_ID}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Réponse admin' }),
      }),
      { params: Promise.resolve({ sessionId: SESSION_ID }) }
    );

    expect(response.status).toBe(201);
    expect(logAdminAction).toHaveBeenCalledWith(
      'chat.reply',
      SESSION_ID,
      expect.objectContaining({ adminUserId: 'admin-1' }),
      '127.0.0.1'
    );
  });

  it('deletes admin chat messages server-side and logs the action', async () => {
    asAdmin();
    (createServerSupabaseClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        delete: jest.fn(() => ({
          neq: jest.fn(async () => ({ error: null })),
        })),
      })),
    });

    const response = await deleteAdminMessages(
      new NextRequest('http://localhost:3000/api/admin/chat/messages', { method: 'DELETE' })
    );

    expect(response.status).toBe(200);
    expect(logAdminAction).toHaveBeenCalledWith(
      'chat.clear',
      'chat_messages',
      { adminUserId: 'admin-1' },
      '127.0.0.1'
    );
  });
});