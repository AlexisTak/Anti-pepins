### Task 1: Unblock AI crawlers in `robots.ts`

**Files:**
- Modify: `app/robots.ts`
- Test: `app/robots.test.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: `robots()` (default export, unchanged signature) now returns a `rules` array with a single entry instead of two.

- [ ] **Step 1: Write the failing test**

Create `app/robots.test.ts`:

```typescript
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
      expect.arrayContaining(['/api/', '/studio/', '/_next/', '/admin/'])
    );
  });

  it('still references the sitemap and host', () => {
    const result = robots();
    expect(result.sitemap).toBe('https://anti-pepins.biscuits-ia.com/sitemap.xml');
    expect(result.host).toBe('https://anti-pepins.biscuits-ia.com');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest app/robots.test.ts`
Expected: FAIL on the first test — `blockedAgents` contains `'GPTBot'` etc. (the current rule blocks them).

- [ ] **Step 3: Remove the AI-crawler-blocking rule**

Edit `app/robots.ts` — replace the whole `rules` array (currently has two entries) with just the wildcard rule:

```typescript
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/studio/',
          '/_next/',
          '/admin/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
```

Also delete the now-stale comment above it (`// Bloque les bots qui ignorent noindex et spamment les crawl budgets`) and its associated rule block — both are removed by the replacement above.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest app/robots.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add app/robots.ts app/robots.test.ts
git commit -m "fix(seo): unblock AI crawlers for AEO visibility"
```

---

