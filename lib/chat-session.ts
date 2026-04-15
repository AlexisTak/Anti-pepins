const SESSION_COOKIE_PREFIX = 'chat_session_';
const SESSION_COOKIE_TTL_SECONDS = 60 * 60 * 24 * 30;

function getChatSessionSigningSecret(): string {
  return (
    process.env.CHAT_SESSION_SECRET?.trim()
    || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    || ''
  );
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function getChatSessionCookieName(sessionId: string): string {
  return `${SESSION_COOKIE_PREFIX}${sessionId}`;
}

export function getChatSessionCookieOptions(): {
  readonly httpOnly: true;
  readonly sameSite: 'lax';
  readonly secure: boolean;
  readonly path: '/';
  readonly maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_COOKIE_TTL_SECONDS,
  };
}

export async function createChatSessionProof(sessionId: string): Promise<string | null> {
  const secret = getChatSessionSigningSecret();
  if (!secret || crypto?.subtle === undefined) {
    return null;
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(sessionId));
  return bytesToHex(new Uint8Array(signature));
}

export async function isValidChatSessionProof(sessionId: string, proof: string | undefined): Promise<boolean> {
  if (typeof proof !== 'string' || proof.length === 0) {
    return false;
  }

  const expectedProof = await createChatSessionProof(sessionId);
  if (expectedProof?.length !== proof.length) {
    return false;
  }

  let mismatch = 0;
  for (let index = 0; index < expectedProof.length; index += 1) {
    mismatch |= (expectedProof.codePointAt(index) ?? 0) ^ (proof.codePointAt(index) ?? 0);
  }

  return mismatch === 0;
}