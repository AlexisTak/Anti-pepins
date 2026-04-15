import { createHmac } from 'node:crypto';
import { NextRequest } from 'next/server';
import { POST as sendNewsletterPost } from '@/app/api/send-newsletter/route';
import { createServerSupabaseClient } from '@/lib/supabase/server';

let sendMailMock: jest.Mock;
let fetchMock: jest.Mock;
let redisSetMock: jest.Mock;

jest.mock('nodemailer', () => ({
  __esModule: true,
  default: {
    createTransport: jest.fn(() => ({
      sendMail: (...args: unknown[]) => sendMailMock(...args),
    })),
  },
}));

jest.mock('@/sanity/client', () => ({
  client: {
    fetch: (query: string) => fetchMock(query),
  },
}));

jest.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: jest.fn(),
}));

jest.mock('@upstash/redis', () => ({
  Redis: jest.fn(() => ({
    set: (...args: unknown[]) => redisSetMock(...args),
  })),
}));

function makeRequest(options?: { body?: Record<string, unknown>; timestamp?: string; signature?: string; idempotencyKey?: string }): NextRequest {
  const body = options?.body ?? {};
  const rawBody = JSON.stringify(body);

  return new NextRequest('http://localhost:3000/api/send-newsletter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.timestamp ? { 'x-webhook-timestamp': options.timestamp } : {}),
      ...(options?.signature ? { 'x-webhook-signature': options.signature } : {}),
      ...(options?.idempotencyKey ? { 'x-idempotency-key': options.idempotencyKey } : {}),
    },
    body: rawBody,
  });
}

function makeSignedRequest(body: Record<string, unknown> = {}, overrides?: { timestamp?: string; idempotencyKey?: string; signature?: string }): NextRequest {
  const rawBody = JSON.stringify(body);
  const timestamp = overrides?.timestamp ?? String(Date.now());
  const signature = overrides?.signature ?? createHmac('sha256', process.env.NEWSLETTER_WEBHOOK_SECRET ?? '')
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  return makeRequest({
    body,
    timestamp,
    signature,
    idempotencyKey: overrides?.idempotencyKey ?? 'idem-key-1234567890',
  });
}

function makeNewsletterSendSupabase() {
  return {
    from: jest.fn((table: string) => {
      if (table !== 'newsletter_subscriptions') {
        throw new Error(`Unexpected table ${table}`);
      }

      return {
        select: jest.fn(() => ({
          eq: jest.fn(async () => ({
            data: [{ email: 'abonne@example.com', unsubscribe_token: 'token-123' }],
            error: null,
          })),
        })),
      };
    }),
  };
}

const ORIGINAL_ENV = process.env;

beforeEach(() => {
  jest.clearAllMocks();
  sendMailMock = jest.fn(async () => undefined);
  redisSetMock = jest.fn(async () => 'OK');
  fetchMock = jest.fn(async () => ({
    _id: 'post-1',
    title: 'Alerte test',
    slug: { current: 'alerte-test' },
    publishedAt: '2026-04-15T10:00:00.000Z',
  }));
  process.env = {
    ...ORIGINAL_ENV,
    NEWSLETTER_WEBHOOK_SECRET: 'super-secret',
    UPSTASH_REDIS_REST_URL: 'https://redis.test',
    UPSTASH_REDIS_REST_TOKEN: 'token-test',
    NEXT_PUBLIC_SITE_URL: 'https://anti-pepins.test',
    EMAIL_FROM_NAME: 'Anti Pepins',
    EMAIL_FROM: 'noreply@anti-pepins.test',
    EMAIL_HOST: 'smtp.test',
    EMAIL_PORT: '587',
    EMAIL_USER: 'user',
    EMAIL_PASS: 'pass',
    EMAIL_SECURE: 'false',
  };
  (createServerSupabaseClient as jest.Mock).mockReturnValue(makeNewsletterSendSupabase());
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe('newsletter webhook security', () => {
  it('returns 503 when NEWSLETTER_WEBHOOK_SECRET is missing', async () => {
    delete process.env.NEWSLETTER_WEBHOOK_SECRET;

    const response = await sendNewsletterPost(makeSignedRequest());

    expect(response.status).toBe(503);
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('returns 401 when the webhook signature is invalid', async () => {
    const response = await sendNewsletterPost(makeSignedRequest({}, { signature: 'wrong-signature' }));

    expect(response.status).toBe(401);
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('returns 409 when the idempotency key has already been used', async () => {
    redisSetMock.mockResolvedValueOnce(null);

    const response = await sendNewsletterPost(makeSignedRequest());

    expect(response.status).toBe(409);
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('sends newsletter when signature and idempotency key are valid', async () => {
    const response = await sendNewsletterPost(makeSignedRequest());

    expect(response.status).toBe(200);
    expect(sendMailMock).toHaveBeenCalledTimes(1);
  });
});