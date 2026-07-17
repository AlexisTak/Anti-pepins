# SEO/AEO Technical Improvements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close four concrete SEO/AEO gaps on the web app: unblock AI crawlers, complete the sitemap, generate real Open Graph share images, and add `HowTo` structured data + full metadata to `/deja-clique`.

**Architecture:** Small, independent edits to existing Next.js file-convention modules (`app/robots.ts`, `app/sitemap.ts`) plus new file-convention OG image generators (`app/**/opengraph-image.tsx` using `next/og`'s `ImageResponse`) and metadata additions to two page components. No new dependencies, no schema/data model changes.

**Tech Stack:** Next.js 16 App Router, TypeScript, `next/og` (`ImageResponse`), Jest + ts-jest for unit tests.

## Global Constraints

- Site base URL: `https://anti-pepins.biscuits-ia.com` (`SITE_NAME` = "Anti-Pépins").
- Brand colors (from `app/globals.css`): `--color-brand-50: #F0FDF4`, `--color-brand-600: #16A34A`, `--color-brand-700: #15803D`.
- Locale: `fr-FR` everywhere (`inLanguage`, `alternates.languages`).
- Do not touch legal/utility pages (`/cgu`, `/rgpd`, `/mentions-legales`, `/accessibilite`, `/politique-cookies`, `/support`) — out of scope per spec.
- Do not remove `app/layout.tsx`'s `openGraph.images`/`twitter.images` fallback (`/logo.webp`) — it's still the only OG image for pages with no dedicated generator (e.g. `/temoignage`, `/docs/sdk`, `/api-sdk/demande`), which are out of scope for dedicated OG images in this plan.
- Existing test convention: Jest, `testMatch: ['**/*.test.ts']`, `ts-jest`, `moduleNameMapper` resolves `@/*` to repo root. Tests can live next to the module they test.

---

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

### Task 3: Default Open Graph image + home page cleanup

**Files:**
- Create: `app/opengraph-image.tsx`
- Modify: `app/page.tsx:24-55` (remove stale explicit OG/Twitter images)

**Interfaces:**
- Consumes: `public/logo.webp` (existing asset, read from disk at build time).
- Produces: a static-generated `image/png` served at `GET /opengraph-image` (1200×630), auto-wired by Next into the root route's `openGraph.images`/`twitter.images`, overriding any explicit `images` array on that same route per Next's file-convention precedence.

- [ ] **Step 1: Create the default OG image generator**

Create `app/opengraph-image.tsx`:

```tsx
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const runtime = 'nodejs';
export const alt = "Anti-Pépins — Analysez un message suspect en quelques secondes";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image(): Promise<ImageResponse> {
  const logoData = await readFile(join(process.cwd(), 'public', 'logo.webp'));
  const logoSrc = `data:image/webp;base64,${logoData.toString('base64')}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundImage: 'linear-gradient(135deg, #F0FDF4 0%, #FFFFFF 60%, #DCFCE7 100%)',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={120} height={120} style={{ borderRadius: 24 }} alt="" />
        <div style={{ display: 'flex', marginTop: 32, fontSize: 64, fontWeight: 700, color: '#0F172A' }}>
          Anti-Pépins
        </div>
        <div style={{ display: 'flex', marginTop: 16, fontSize: 32, color: '#15803D', fontWeight: 600 }}>
          Analysez un message suspect en 5 secondes
        </div>
      </div>
    ),
    { ...size }
  );
}
```

- [ ] **Step 2: Remove the now-redundant explicit images from the home page**

Edit `app/page.tsx` — in the `openGraph` block, delete the `images` array (lines 35-42):

```typescript
    images: [
      {
        url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
        width: 1200,
        height: 630,
        alt: 'Logo Anti-Pépins',
      },
    ],
```

so `openGraph` ends with `siteName` (no trailing `images` key), and in the `twitter` block, delete the `images` line:

```typescript
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
```

so `twitter` ends with `description` (no trailing `images` key).

- [ ] **Step 3: Verify with a production build**

Run: `npm run build`
Expected: build succeeds; output includes a generated route for `/opengraph-image` (look for `○ /opengraph-image` or similar in the route summary). A build failure here means the `ImageResponse` JSX or the `logo.webp` read is broken — fix before continuing.

- [ ] **Step 4: Commit**

```bash
git add app/opengraph-image.tsx app/page.tsx
git commit -m "feat(seo): generate real Open Graph image for the homepage"
```

---

### Task 4: `/analyze` Open Graph image + cleanup

**Files:**
- Create: `app/analyze/opengraph-image.tsx`
- Modify: `app/analyze/page.tsx:8-25`

**Interfaces:**
- Consumes: nothing (text/shape only, no image asset).
- Produces: a static-generated `image/png` at `GET /analyze/opengraph-image` (1200×630), auto-wired into `/analyze`'s metadata.

- [ ] **Step 1: Create the analyze OG image generator**

Create `app/analyze/opengraph-image.tsx`:

```tsx
import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = "Analyseur d'arnaques gratuit — Anti-Pépins";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image(): Promise<ImageResponse> {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFFFFF',
          padding: 80,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FEF2F2',
            border: '4px solid #FECACA',
            borderRadius: 24,
            padding: '32px 48px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 96,
              height: 96,
              marginRight: 24,
              borderRadius: 48,
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            92
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: '#B91C1C', textTransform: 'uppercase' }}>
              Critique — 92/100
            </div>
            <div style={{ display: 'flex', fontSize: 32, fontWeight: 700, color: '#0F172A' }}>
              Ne cliquez pas sur ce lien
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', marginTop: 48, fontSize: 56, fontWeight: 700, color: '#0F172A', textAlign: 'center' }}>
          Analyseur d&apos;arnaques gratuit
        </div>
        <div style={{ display: 'flex', marginTop: 16, fontSize: 28, color: '#475569' }}>
          Anti-Pépins — IA + 200 règles, résultat en 5 secondes
        </div>
      </div>
    ),
    { ...size }
  );
}
```

- [ ] **Step 2: Remove the now-redundant explicit images from `/analyze` metadata**

Edit `app/analyze/page.tsx` — in the `openGraph` block, delete the `images` array (currently lines 13-18):

```typescript
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'Analyseur d\'arnaques - Anti-Pépins',
    }],
```

so `openGraph` ends with `url: 'https://anti-pepins.biscuits-ia.com/analyze',` (no trailing `images` key), and in the `twitter` block, delete the `images` line (currently line 24):

```typescript
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
```

so `twitter` ends with `description` (no trailing `images` key).

- [ ] **Step 3: Verify with a production build**

Run: `npm run build`
Expected: build succeeds; route summary includes `/analyze/opengraph-image`.

- [ ] **Step 4: Commit**

```bash
git add app/analyze/opengraph-image.tsx app/analyze/page.tsx
git commit -m "feat(seo): generate real Open Graph image for /analyze"
```

---

### Task 5: `/deja-clique` — OG image, HowTo schema, full metadata

**Files:**
- Create: `app/deja-clique/opengraph-image.tsx`
- Create: `app/deja-clique/howto-schema.ts`
- Test: `app/deja-clique/howto-schema.test.ts`
- Modify: `app/deja-clique/page.tsx:23-27` (metadata), and page body (wire in the JSON-LD script)

**Interfaces:**
- Consumes: `EmergencyStep` shape already defined in `app/deja-clique/page.tsx` (`{ num, title, body, icon, cta, timing, critical }`) — `buildHowToSchema` only needs `title` and `body` from each step, passed as `{ title: string; body: string }[]` to keep the schema module decoupled from the `LucideIcon` type.
- Produces: `buildHowToSchema(steps: { title: string; body: string }[]): Record<string, unknown>` (named export from `app/deja-clique/howto-schema.ts`), returning a schema.org `HowTo` object. Also a static-generated `image/png` at `GET /deja-clique/opengraph-image`.

- [ ] **Step 1: Write the failing test for the HowTo schema builder**

Create `app/deja-clique/howto-schema.test.ts`:

```typescript
import { buildHowToSchema } from './howto-schema';

describe('buildHowToSchema', () => {
  it('builds a schema.org HowTo with one HowToStep per input step, in order', () => {
    const steps = [
      { title: 'Coupez Internet', body: 'Déconnectez-vous du Wi-Fi.' },
      { title: 'Changez vos mots de passe', body: 'Boîte mail en priorité.' },
    ];

    const schema = buildHowToSchema(steps);

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('HowTo');
    expect(Array.isArray(schema.step)).toBe(true);
    expect((schema.step as unknown[]).length).toBe(2);
    expect(schema.step).toEqual([
      { '@type': 'HowToStep', position: 1, name: 'Coupez Internet', text: 'Déconnectez-vous du Wi-Fi.' },
      { '@type': 'HowToStep', position: 2, name: 'Changez vos mots de passe', text: 'Boîte mail en priorité.' },
    ]);
  });

  it('returns an empty step array for no input steps', () => {
    const schema = buildHowToSchema([]);
    expect(schema.step).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest app/deja-clique/howto-schema.test.ts`
Expected: FAIL — `Cannot find module './howto-schema'`.

- [ ] **Step 3: Implement the schema builder**

Create `app/deja-clique/howto-schema.ts`:

```typescript
interface HowToStepInput {
  title: string;
  body: string;
}

export function buildHowToSchema(steps: HowToStepInput[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: "J'ai déjà cliqué — que faire ? Les 6 étapes immédiates",
    description:
      "Les gestes à faire dans l'ordre après avoir cliqué sur un lien suspect : limiter les dégâts, prévenir votre banque et porter plainte.",
    step: steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.title,
      text: s.body,
    })),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest app/deja-clique/howto-schema.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Wire the schema into the page and add full metadata**

Edit `app/deja-clique/page.tsx`:

Add imports at the top (after the existing `import type { ActionStep } from '@/components/ds';`):

```typescript
import Script from 'next/script';
import { buildHowToSchema } from './howto-schema';
```

Replace the existing `metadata` export (lines 23-27) with:

```typescript
export const metadata: Metadata = {
  title: 'J\'ai déjà cliqué — que faire ? Les 6 étapes immédiates',
  description:
    "Vous avez cliqué sur un lien suspect ? Voici les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
  openGraph: {
    title: "J'ai déjà cliqué — que faire ? — Anti-Pépins",
    description:
      "Voici les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/deja-clique',
  },
  twitter: {
    card: 'summary_large_image',
    title: "J'ai déjà cliqué — que faire ? — Anti-Pépins",
    description:
      "Voici les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/deja-clique',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/deja-clique',
      fr: 'https://anti-pepins.biscuits-ia.com/deja-clique',
    },
  },
};
```

Inside `DejaCliquePage`, right after the `actionSteps` declaration (after the closing `}));` of the `STEPS.map` call, add:

```typescript
  const howToSchema = buildHowToSchema(STEPS.map((s) => ({ title: s.title, body: s.body })));
```

Then, as the first child inside the returned `<MainLayout>` (right after `<MainLayout>` opens, before the `{/* Hero — bandeau d'urgence sobre */}` comment), add:

```tsx
      <Script
        id="howto-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
```

- [ ] **Step 6: Create the deja-clique OG image generator**

Create `app/deja-clique/opengraph-image.tsx`:

```tsx
import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'Vous avez cliqué ? Voici les 6 étapes — Anti-Pépins';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image(): Promise<ImageResponse> {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFFBEB',
          borderTop: '16px solid #FCD34D',
          padding: 80,
        }}
      >
        <div style={{ display: 'flex', fontSize: 28, fontWeight: 700, color: '#B45309', textTransform: 'uppercase', letterSpacing: 2 }}>
          Pas de panique
        </div>
        <div style={{ display: 'flex', marginTop: 24, fontSize: 64, fontWeight: 700, color: '#0F172A', textAlign: 'center' }}>
          Vous avez cliqué ?
        </div>
        <div style={{ display: 'flex', marginTop: 16, fontSize: 40, fontWeight: 600, color: '#B45309', textAlign: 'center' }}>
          Les 6 étapes immédiates à suivre
        </div>
        <div style={{ display: 'flex', marginTop: 40, fontSize: 28, color: '#475569' }}>
          Anti-Pépins — Guide gratuit, sans inscription
        </div>
      </div>
    ),
    { ...size }
  );
}
```

- [ ] **Step 7: Verify with a production build**

Run: `npm run build`
Expected: build succeeds; route summary includes `/deja-clique/opengraph-image`.

- [ ] **Step 8: Run the full test suite**

Run: `npm test`
Expected: PASS — all suites including the new `app/deja-clique/howto-schema.test.ts` pass, no regressions in `lib/analyzer` tests.

- [ ] **Step 9: Commit**

```bash
git add app/deja-clique/opengraph-image.tsx app/deja-clique/howto-schema.ts app/deja-clique/howto-schema.test.ts app/deja-clique/page.tsx
git commit -m "feat(seo): HowTo schema, full OG/Twitter metadata and OG image for /deja-clique"
```

---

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
