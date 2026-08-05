import { checkRateLimit } from '@/lib/rate-limit';

describe('checkRateLimit', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('autorise les premières requêtes dans la limite', () => {
    expect(checkRateLimit('ip-1', 3).allowed).toBe(true);
    expect(checkRateLimit('ip-1', 3).allowed).toBe(true);
    expect(checkRateLimit('ip-1', 3).allowed).toBe(true);
  });

  it('bloque au-delà du plafond', () => {
    checkRateLimit('ip-2', 2);
    checkRateLimit('ip-2', 2);
    const blocked = checkRateLimit('ip-2', 2);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('réinitialise la fenêtre après expiration', () => {
    checkRateLimit('ip-3', 1);
    checkRateLimit('ip-3', 1);
    jest.advanceTimersByTime(60_001);
    expect(checkRateLimit('ip-3', 1).allowed).toBe(true);
  });

  it('isole les clés entre elles', () => {
    checkRateLimit('ip-a', 1);
    checkRateLimit('ip-a', 1);
    expect(checkRateLimit('ip-b', 1).allowed).toBe(true);
  });
});
