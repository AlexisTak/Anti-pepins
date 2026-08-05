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

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return normalized === 'localhost' || normalized === '127.0.0.1' || normalized === '::1';
}

export function isLocalhostRequest(request: NextRequest | Request | null | undefined): boolean {
  if (!request) return false;

  try {
    const requestHostname = new URL(request.url).hostname;
    if (!isLoopbackHostname(requestHostname)) return false;

    const host = request.headers.get('host');
    if (!host) return true;

    return isLoopbackHostname(new URL(`http://${host}`).hostname);
  } catch {
    return false;
  }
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
    const allowed = process.env.NODE_ENV !== 'production' && isLocalhostRequest(request);
    return {
      success: allowed,
      errorCodes: allowed ? [] : ['invalid-input-response'],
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
