/**
 * @file lib/__tests__/admin-route-guard.test.ts
 *
 * Le garde-fou centralise le contrôle de rôle recopié dans chaque route admin.
 * Il portait aussi un quota par administrateur, retiré avec le rate limiting.
 */

import { guardAdminRoute } from '@/lib/admin-route-guard';
import { getAdminRequestContext } from '@/lib/supabase/auth';

jest.mock('@/lib/supabase/auth');

const mockedGetAdminContext = getAdminRequestContext as jest.MockedFunction<
  typeof getAdminRequestContext
>;

const ADMIN = { userId: 'admin-uuid-1', userEmail: 'admin@example.com' };

beforeEach(() => {
  jest.clearAllMocks();
  mockedGetAdminContext.mockResolvedValue(ADMIN);
});

describe('guardAdminRoute', () => {
  it('refuse un appelant non administrateur avec un 403', async () => {
    mockedGetAdminContext.mockResolvedValue(null);

    const guard = await guardAdminRoute();

    expect(guard.ok).toBe(false);
    if (guard.ok) throw new Error('garde inattendue');
    expect(guard.response.status).toBe(403);
    await expect(guard.response.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  it('laisse la route imposer son propre message de refus', async () => {
    mockedGetAdminContext.mockResolvedValue(null);

    const guard = await guardAdminRoute({ unauthorizedMessage: 'Accès refusé.' });

    if (guard.ok) throw new Error('garde inattendue');
    await expect(guard.response.json()).resolves.toEqual({ error: 'Accès refusé.' });
  });

  it('expose le contexte admin quand le rôle est valide', async () => {
    const guard = await guardAdminRoute();

    expect(guard.ok).toBe(true);
    if (!guard.ok) throw new Error('garde inattendue');
    expect(guard.admin).toEqual(ADMIN);
  });
});
