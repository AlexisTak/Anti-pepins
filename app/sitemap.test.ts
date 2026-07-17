import sitemap from './sitemap';

describe('sitemap', () => {
  it('includes all previously-missing high-value pages', async () => {
    const result = await sitemap();
    const urls = result.map((entry) => entry.url);

    expect(urls).toContain('https://anti-pepins.biscuits-ia.com/deja-clique');
    expect(urls).toContain('https://anti-pepins.biscuits-ia.com/transparence');
    expect(urls).toContain('https://anti-pepins.biscuits-ia.com/docs/sdk');
    expect(urls).toContain('https://anti-pepins.biscuits-ia.com/api-sdk/demande');
  });

  it('has no duplicate URLs', async () => {
    const result = await sitemap();
    const urls = result.map((entry) => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
