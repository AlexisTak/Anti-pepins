### Task 2: Complete the sitemap

**Files:**
- Modify: `app/sitemap.ts`
- Test: `app/sitemap.test.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: `sitemap()` (default export, unchanged signature `async () => MetadataRoute.Sitemap`) now includes 4 more URLs, for a total of 20.

- [ ] **Step 1: Write the failing test**

Create `app/sitemap.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest app/sitemap.test.ts`
Expected: FAIL — none of the 4 URLs are present yet.

- [ ] **Step 3: Add the missing entries**

Edit `app/sitemap.ts` — append these four entries to `staticPages`, right after the `/temoignage` entry (before `/about`):

```typescript
  {
    url: `${SITE_URL}/deja-clique`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/transparence`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/docs/sdk`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.4,
  },
  {
    url: `${SITE_URL}/api-sdk/demande`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.4,
  },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest app/sitemap.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add app/sitemap.ts app/sitemap.test.ts
git commit -m "fix(seo): add deja-clique, transparence, docs/sdk, api-sdk/demande to sitemap"
```

---

