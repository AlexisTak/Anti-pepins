/**
 * @file lib/__tests__/admin-route-guard.test.ts
 *
 * Le garde-fou remplace un bloc « auth puis rate limit » qui était recopié dans
 * chaque route admin — et dont chaque copie passait l'IP brute comme clé, si
 * bien que toutes les sections du panel se partageaient un seul compteur.
 */

import { guardAdminRoute } from '@/lib/admin-route-guard';
import { checkRateLimit } from '@/lib/ratelimit';
import { getAdminRequestContext } from '@/lib/supabase/auth';

jest.mock('@/lib/ratelimit');
jest.mock('@/lib/supabase/auth');

const mockedCheckRateLimit = checkRateLimit as jest.MockedFunction<typeof checkRateLimit>;
const mockedGetAdminContext = getAdminRequestContext as jest.MockedFunction<
  typeof getAdminRequestContext
>;

const ADMIN = { userId: 'admin-uuid-1', userEmail: 'admin@example.com' };

beforeEach(() => {
  jest.clearAllMocks();
  mockedGetAdminContext.mockResolvedValue(ADMIN);
  mockedCheckRateLimit.mockResolvedValue({
    allowed: true,
    remaining: 99,
    resetAt: Date.now() + 60_000,
  });
});

describe('guardAdminRoute', () => {
  it('refuse un appelant non administrateur avec un 403', async () => {
    mockedGetAdminContext.mockResolvedValue(null);

    const guard = await guardAdminRoute({ scope: 'admin-reports:list', max: 100 });

    expect(guard.ok).toBe(false);
    if (guard.ok) throw new Error('garde inattendue');
    expect(guard.response.status).toBe(403);
    await expect(guard.response.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  it('ne consomme aucun quota quand l’appelant n’est pas administrateur', async () => {
    mockedGetAdminContext.mockResolvedValue(null);

    await guardAdminRoute({ scope: 'admin-reports:list', max: 100 });

    expect(mockedCheckRateLimit).not.toHaveBeenCalled();
  });

  it('compte par identifiant admin, jamais par IP', async () => {
    await guardAdminRoute({ scope: 'admin-reports:list', max: 100 });

    expect(mockedCheckRateLimit).toHaveBeenCalledWith('admin-reports:list:admin-uuid-1', {
      max: 100,
      windowMs: 60_000,
    });
  });

  it('cloisonne deux portées distinctes', async () => {
    await guardAdminRoute({ scope: 'admin-reports:list', max: 100 });
    await guardAdminRoute({ scope: 'admin-contacts:list', max: 100 });

    const [firstKey] = mockedCheckRateLimit.mock.calls[0];
    const [secondKey] = mockedCheckRateLimit.mock.calls[1];
    expect(firstKey).not.toBe(secondKey);
  });

  it('renvoie 429 avec un en-tête Retry-After quand le quota est dépassé', async () => {
    mockedCheckRateLimit.mockResolvedValue({
      allowed: false,
      remaining: 0,
      resetAt: Date.now() + 30_000,
    });

    const guard = await guardAdminRoute({ scope: 'admin-reports:list', max: 100 });

    expect(guard.ok).toBe(false);
    if (guard.ok) throw new Error('garde inattendue');
    expect(guard.response.status).toBe(429);
    expect(Number(guard.response.headers.get('Retry-After'))).toBeGreaterThan(0);
    await expect(guard.response.json()).resolves.toEqual({ error: 'Trop de requêtes.' });
  });

  it('expose le contexte admin quand tout passe', async () => {
    const guard = await guardAdminRoute({ scope: 'admin-reports:list', max: 100 });

    expect(guard.ok).toBe(true);
    if (!guard.ok) throw new Error('garde inattendue');
    expect(guard.admin).toEqual(ADMIN);
  });

  it('laisse la route imposer son propre message de refus', async () => {
    mockedGetAdminContext.mockResolvedValue(null);

    const guard = await guardAdminRoute({
      scope: 'admin-analyze:import',
      max: 5,
      unauthorizedMessage: 'Accès refusé.',
    });

    if (guard.ok) throw new Error('garde inattendue');
    await expect(guard.response.json()).resolves.toEqual({ error: 'Accès refusé.' });
  });

  it('accepte une fenêtre personnalisée', async () => {
    await guardAdminRoute({ scope: 'admin-import:run', max: 5, windowMs: 3_600_000 });

    expect(mockedCheckRateLimit).toHaveBeenCalledWith('admin-import:run:admin-uuid-1', {
      max: 5,
      windowMs: 3_600_000,
    });
  });
});
