import robots from './robots';

describe('robots', () => {
  it('does not block AI crawlers (AEO)', () => {
    const result = robots();
    const blockedAgents = result.rules
      ? (Array.isArray(result.rules) ? result.rules : [result.rules])
          .filter((rule) => {
            const disallow = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
            return disallow.includes('/');
          })
          .flatMap((rule) => (Array.isArray(rule.userAgent) ? rule.userAgent : [rule.userAgent]))
      : [];

    expect(blockedAgents).not.toContain('GPTBot');
    expect(blockedAgents).not.toContain('anthropic-ai');
    expect(blockedAgents).not.toContain('CCBot');
    expect(blockedAgents).not.toContain('Google-Extended');
  });

  it('still blocks internal routes for all crawlers', () => {
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules : [result.rules];
    const wildcardRule = rules.find((rule) => rule.userAgent === '*');

    expect(wildcardRule?.disallow).toEqual(
      expect.arrayContaining(['/api/', '/studio/', '/admin/'])
    );
    expect(wildcardRule?.disallow).not.toContain('/_next/');
  });

  it('still references the sitemap and host', () => {
    const result = robots();
    expect(result.sitemap).toBe('https://anti-pepins.vercel.app/sitemap.xml');
    expect(result.host).toBe('https://anti-pepins.vercel.app');
  });
});
