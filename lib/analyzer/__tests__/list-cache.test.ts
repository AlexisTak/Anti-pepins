const select = jest.fn();

jest.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: () => ({ from: () => ({ select }) }),
}));

import { loadListsFromSupabase, resetLoadFlag } from '../database';

const okRows = { data: [], error: null };

describe('loadListsFromSupabase', () => {
  beforeEach(() => {
    select.mockReset();
    resetLoadFlag();
    jest.useRealTimers();
  });

  it('ne recharge pas avant la fin du TTL, puis recharge', async () => {
    jest.useFakeTimers({ now: 0 });
    jest.setSystemTime(1_000);
    select.mockResolvedValue(okRows);

    await loadListsFromSupabase();
    await loadListsFromSupabase();
    expect(select).toHaveBeenCalledTimes(2); // blacklist + whitelist

    jest.setSystemTime(1_000 + 5 * 60_000 + 1);
    await loadListsFromSupabase();
    expect(select).toHaveBeenCalledTimes(4);
  });

  it("réessaie au prochain appel après un échec", async () => {
    select.mockResolvedValue({ data: null, error: { message: 'down' } });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await loadListsFromSupabase();
    select.mockResolvedValue(okRows);
    await loadListsFromSupabase();
    expect(select).toHaveBeenCalledTimes(4);
  });
});
