import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyze } from '../index';

afterEach(() => vi.unstubAllGlobals());

describe('destination SDK distante', () => {
  it('requires an explicit endpoint before sending analysis content', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);

    await analyze('synthetic content', { apiKey: 'fixture-only' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('honors an explicit endpoint override', async () => {
    const apiEndpoint = 'https://instance.example.invalid/analyze';
    const fetch = vi.fn(async () => Response.json({ data: { risk: 'uncertain' } }));
    vi.stubGlobal('fetch', fetch);

    await expect(analyze('synthetic content', { apiKey: 'fixture-only', apiEndpoint }))
      .resolves.toMatchObject({ risk: 'uncertain' });
    expect(fetch).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledWith(apiEndpoint, expect.objectContaining({ method: 'POST' }));
  });
});
