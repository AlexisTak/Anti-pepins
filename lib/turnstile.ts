import type { TurnstileServerValidationResponse } from '@marsidev/react-turnstile';
import { getRequiredEnv } from '@/lib/env';
import type { NextRequest } from 'next/server';

export interface VerifyTurnstileResult {
  success: boolean;
  errorCodes?: string[];
}

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export function isTurnstileToken(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isLocalhostRequest(request: NextRequest | Request | null | undefined): boolean {
  if (!request) return false;

  const host = request.headers.get('host');
  const referer = request.headers.get('referer');
  const origin = request.headers.get('origin');

  return host === 'localhost' ||
         Boolean(host && host.startsWith('localhost:')) ||
         Boolean(referer && referer.includes('localhost')) ||
         Boolean(origin && origin.includes('localhost'));
}

export async function verifyTurnstileToken(
  token: unknown,
  remoteIp?: string,
  request?: NextRequest | Request | null | undefined,
): Promise<VerifyTurnstileResult> {
  if (typeof token !== 'string' || token.trim().length === 0) {
    return {
      success: false,
      errorCodes: ['missing-input-response'],
    };
  }

  if (token === 'localhost-development-token') {
    return {
      success: isLocalhostRequest(request),
    };
  }

  const secret = getRequiredEnv('TURNSTILE_SECRET_KEY');

  const params = new URLSearchParams({
    secret,
    response: token.trim(),
  });

  if (remoteIp) {
    params.append('remoteip', remoteIp);
  }

  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body: params,
    });

    const data = (await response.json()) as TurnstileServerValidationResponse;
    return {
      success: data.success === true,
      errorCodes: data['error-codes'] ?? [],
    };
  } catch (error) {
    console.error('[Turnstile] validation failed', error);
    return {
      success: false,
      errorCodes: ['network-error'],
    };
  }
}
