import { NextRequest } from 'next/server';
import { POST as postChatMessage } from '@/app/api/chat/message/route';
import { GET as getChatSession } from '@/app/api/chat/session/[sessionId]/route';
import { SENDER_ROLE } from '@/types/chat';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { generateSessionSecret } from '@/lib/chat-session';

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

describe('chat session security - server-side secrets', () => {
  
  it('returns a session secret when creating a new session', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue({
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({ 
              data: null, 
              error: { code: 'PGRST116' } 
            }),
          }),
        }),
        insert: jest.fn().mockResolvedValue({ 
          data: null, 
          error: null 
        }),
      }),
    } as any);

    const response = await postChatMessage(new NextRequest('http://localhost:3000/api/chat/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: MESSAGE_ID,
        sessionId: SESSION_ID,
        text: 'Premier message',
        sender: SENDER_ROLE.USER,
        timestamp: '2026-04-15T10:00:00.000Z',
      }),
    }));

    expect(response.status).toBe(201);
    const body = await response.json() as { ok: boolean; sessionSecret?: string };
    expect(body.ok).toBe(true);
    expect(body.sessionSecret).toBeDefined();
    expect(typeof body.sessionSecret).toBe('string');
    expect(body.sessionSecret?.length).toBe(64);
  });

  it('requires session secret for subsequent messages on existing session', async () => {
    const testSecret = generateSessionSecret();
    
    (createServerSupabaseClient as jest.Mock).mockReturnValue({
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { 
                session_secret: testSecret, 
                expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() 
              },
              error: null,
            }),
          }),
        }),
      }),
    } as any);

    const response = await postChatMessage(new NextRequest('http://localhost:3000/api/chat/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: MESSAGE_ID,
        sessionId: SESSION_ID,
        text: 'Deuxième message',
        sender: SENDER_ROLE.USER,
        timestamp: '2026-04-15T10:00:01.000Z',
      }),
    }));

    expect(response.status).toBe(403);
  });

  it('allows message submission when correct session secret is provided', async () => {
    const testSecret = generateSessionSecret();
    
    (createServerSupabaseClient as jest.Mock).mockReturnValue({
      from: jest.fn().mockImplementation((tableName: string) => {
        if (tableName === 'chat_sessions') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: { 
                    session_secret: testSecret, 
                    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() 
                  },
                  error: null,
                }),
              }),
            }),
          };
        }
        // For 'messages' table
        return {
          insert: jest.fn().mockResolvedValue({ 
            data: null, 
            error: null 
          }),
        };
      }),
    } as any);

    const response = await postChatMessage(new NextRequest('http://localhost:3000/api/chat/message', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-chat-session-secret': testSecret,
      },
      body: JSON.stringify({
        id: MESSAGE_ID,
        sessionId: SESSION_ID,
        text: 'Deuxième message',
        sender: SENDER_ROLE.USER,
        timestamp: '2026-04-15T10:00:01.000Z',
      }),
    }));

    expect(response.status).toBe(201);
  });

  it('refuses history access without session secret', async () => {
    (createServerSupabaseClient as jest.Mock).mockReturnValue({
      from: jest.fn(),
    } as any);

    const response = await getChatSession(
      new NextRequest(`http://localhost:3000/api/chat/session/${SESSION_ID}`),
      { params: Promise.resolve({ sessionId: SESSION_ID }) }
    );

    expect(response.status).toBe(403);
  });

  it('allows history access with correct session secret', async () => {
    const testSecret = generateSessionSecret();
    
    (createServerSupabaseClient as jest.Mock).mockReturnValue({
      from: jest.fn().mockImplementation((tableName: string) => {
        if (tableName === 'chat_sessions') {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue({
                  data: { 
                    session_secret: testSecret, 
                    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() 
                  },
                  error: null,
                }),
              }),
            }),
          };
        }
        // For 'chat_messages' table
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              order: jest.fn().mockResolvedValue({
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
              }),
            }),
          }),
        };
      }),
    } as any);

    const response = await getChatSession(
      new NextRequest(`http://localhost:3000/api/chat/session/${SESSION_ID}`, {
        headers: {
          'x-chat-session-secret': testSecret,
        },
      }),
      { params: Promise.resolve({ sessionId: SESSION_ID }) }
    );

    expect(response.status).toBe(200);
    const body = await response.json() as { messages: Array<{ sessionId: string }> };
    expect(Array.isArray(body.messages)).toBe(true);
  });

  it('refuses history access with incorrect session secret', async () => {
    const correctSecret = generateSessionSecret();
    const wrongSecret = generateSessionSecret();
    
    (createServerSupabaseClient as jest.Mock).mockReturnValue({
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { 
                session_secret: correctSecret, 
                expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() 
              },
              error: null,
            }),
          }),
        }),
      }),
    } as any);

    const response = await getChatSession(
      new NextRequest(`http://localhost:3000/api/chat/session/${SESSION_ID}`, {
        headers: {
          'x-chat-session-secret': wrongSecret,
        },
      }),
      { params: Promise.resolve({ sessionId: SESSION_ID }) }
    );

    expect(response.status).toBe(403);
  });
});
