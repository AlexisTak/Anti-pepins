import type { TurnstileServerValidationResponse } from '@marsidev/react-turnstile';

export interface VerifyTurnstileResult {
  success: boolean;
  errorCodes?: string[];
}

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export function isTurnstileToken(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export async function verifyTurnstileToken(
  token: unknown,
  remoteIp?: string,
): Promise<VerifyTurnstileResult> {
  if (typeof token !== 'string' || token.trim().length === 0) {
    return {
      success: false,
      errorCodes: ['missing-input-response'],
    };
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    throw new Error('Missing TURNSTILE_SECRET_KEY environment variable.');
  }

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
