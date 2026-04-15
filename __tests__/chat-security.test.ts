import { NextRequest } from 'next/server';
import { POST as postChatMessage } from '@/app/api/chat/message/route';
import { GET as getChatSession } from '@/app/api/chat/session/[sessionId]/route';
import { SENDER_ROLE } from '@/types/chat';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createChatSessionProof, getChatSessionCookieName } from '@/lib/chat-session';

jest.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: jest.fn(),
}));

jest.mock('@/lib/ratelimit', () => ({
  checkRateLimit: jest.fn(async () => ({ allowed: true, resetAt: Date.now() + 60_000 })),
  getClientIp: jest.fn(() => '127.0.0.1'),
}));

const SESSION_ID = '123e4567-e89b-42d3-a456-426614174000';
const MESSAGE_ID = '123e4567-e89b-42d3-a456-426614174001';
const ORIGINAL_ENV = process.env;

function makeInsertSupabase() {
  return {
    from: jest.fn(() => ({
      insert: jest.fn(async () => ({ error: null })),
    })),
  };
}

function makeSelectSupabase() {
  const order = jest.fn(async () => ({
    data: [
      {
        id: MESSAGE_ID,
        session_id: SESSION_ID,
        text: 'Bonjour',
        sender: SENDER_ROLE.USER,
        timestamp: '2026-04-15T10:00:00.000Z',
      },
    ],
    error: null,
  }));
  const eq = jest.fn(() => ({ order }));
  const select = jest.fn(() => ({ eq }));

  return {
    from: jest.fn(() => ({
      select,
    })),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  process.env = {
    ...ORIGINAL_ENV,
    SUPABASE_SERVICE_ROLE_KEY: 'service-role-test-secret',
  };
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe('chat session security', () => {
  it('sets a signed httpOnly session proof cookie when saving a visitor message', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue(makeInsertSupabase());

    const response = await postChatMessage(new NextRequest('http://localhost:3000/api/chat/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: MESSAGE_ID,
        sessionId: SESSION_ID,
        text: 'Bonjour',
        sender: SENDER_ROLE.USER,
        timestamp: '2026-04-15T10:00:00.000Z',
      }),
    }));

    expect(response.status).toBe(201);
    expect(response.headers.get('set-cookie')).toContain(getChatSessionCookieName(SESSION_ID));
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
  });

  it('refuses chat history access without the signed session proof cookie', async () => {
    const response = await getChatSession(
      new NextRequest(`http://localhost:3000/api/chat/session/${SESSION_ID}`),
      { params: Promise.resolve({ sessionId: SESSION_ID }) }
    );

    expect(response.status).toBe(403);
  });

  it('returns chat history when the signed session proof cookie is present', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue(makeSelectSupabase());
    const proof = await createChatSessionProof(SESSION_ID);

    const response = await getChatSession(
      new NextRequest(`http://localhost:3000/api/chat/session/${SESSION_ID}`, {
        headers: {
          cookie: `${getChatSessionCookieName(SESSION_ID)}=${proof}`,
        },
      }),
      { params: Promise.resolve({ sessionId: SESSION_ID }) }
    );

    expect(response.status).toBe(200);
    const body = await response.json() as { messages: Array<{ sessionId: string }> };
    expect(body.messages).toHaveLength(1);
    expect(body.messages[0]?.sessionId).toBe(SESSION_ID);
  });
});