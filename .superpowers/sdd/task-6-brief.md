### Task 6: `/transparence` metadata backfill

**Files:**
- Modify: `app/transparence/page.tsx:21-25`

**Interfaces:**
- Consumes: nothing new.
- Produces: nothing consumed by later tasks — this is the last task.

- [ ] **Step 1: Replace the metadata export**

Edit `app/transparence/page.tsx` — replace the existing `metadata` export (lines 21-25) with:

```typescript
export const metadata: Metadata = {
  title: 'Transparence — Comment fonctionne Anti-Pépins',
  description:
    "Comment fonctionne notre moteur d'analyse, qui nous sommes, comment nous finançons, quelles données nous collectons. Aucune boîte noire.",
  openGraph: {
    title: 'Transparence — Anti-Pépins',
    description:
      "Comment fonctionne notre moteur d'analyse, qui nous sommes, comment nous finançons, quelles données nous collectons.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/transparence',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Transparence — Anti-Pépins',
    description:
      "Comment fonctionne notre moteur d'analyse, qui nous sommes, comment nous finançons, quelles données nous collectons.",
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/transparence',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/transparence',
      fr: 'https://anti-pepins.biscuits-ia.com/transparence',
    },
  },
};
```

(No dedicated OG image for this route — it inherits `app/opengraph-image.tsx` from Task 3 as its fallback, since it has no `opengraph-image.tsx` of its own and no explicit `images` array.)

- [ ] **Step 2: Verify with a production build**

Run: `npm run build`
Expected: build succeeds, no new errors.

- [ ] **Step 3: Commit**

```bash
git add app/transparence/page.tsx
git commit -m "fix(seo): add OG/Twitter metadata and canonical to /transparence"
```

---

## Final verification

- [ ] Run `npm test` — full suite passes.
- [ ] Run `npm run build` — succeeds, route summary shows `/opengraph-image`, `/analyze/opengraph-image`, `/deja-clique/opengraph-image`.
- [ ] Run `npm run lint` — no new errors.
- [ ] Start `npm run dev`, visit `http://localhost:3000/robots.txt` — confirm no `GPTBot`/`anthropic-ai`/`CCBot`/`Google-Extended` disallow rule, confirm `/admin/`, `/api/`, `/studio/`, `/_next/` still disallowed for `*`.
- [ ] Visit `http://localhost:3000/sitemap.xml` — confirm `/deja-clique`, `/transparence`, `/docs/sdk`, `/api-sdk/demande` are present.
- [ ] Visit `http://localhost:3000/opengraph-image`, `/analyze/opengraph-image`, `/deja-clique/opengraph-image` directly in a browser — confirm each renders a 1200×630 PNG.
- [ ] View source on `/deja-clique` — confirm a `<script id="howto-jsonld" type="application/ld+json">` tag is present with valid JSON.
