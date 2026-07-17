# SEO/AEO technical improvements — design

Status: approved
Scope: web app only (`app/`). Mobile ASO and Core Web Vitals/Lighthouse audit are separate future sub-projects, not covered here.

## Context

Site already has a solid SEO baseline: per-page `metadata`, Open Graph, Twitter cards, `Organization`/`WebSite`/`FAQPage` JSON-LD, `robots.ts`, `sitemap.ts`. This spec closes four concrete gaps found during audit, prioritized for SEO/AEO/SMO leverage over effort.

## 1. AEO — unblock AI crawlers

`app/robots.ts` currently has a rule blocking `GPTBot`, `CCBot`, `anthropic-ai`, `Google-Extended` from the whole site. This directly prevents answer engines (ChatGPT, Perplexity, Claude, Google AI Overviews) from indexing/citing the site — the opposite of AEO. User has confirmed: visibility in AI answers is worth more than training-data protection for this public-good anti-scam content.

**Change:** remove that bot-blocking rule entirely. Keep the existing `disallow: ['/api/', '/studio/', '/_next/', '/admin/']` rule for `userAgent: '*'` unchanged.

## 2. Sitemap completeness

`app/sitemap.ts` lists 16 static pages but is missing four real, linked, indexable pages:

- `/deja-clique` — priority 0.8 (high-intent "I already clicked" traffic, changeFrequency monthly)
- `/transparence` — priority 0.5 (changeFrequency monthly)
- `/docs/sdk` — priority 0.4 (changeFrequency monthly)
- `/api-sdk/demande` — priority 0.4 (changeFrequency monthly)

**Change:** add these four entries to `staticPages` in `app/sitemap.ts`, following the existing entry shape (`url`, `lastModified: new Date()`, `changeFrequency`, `priority`).

Not added: `/quiz/results` (dynamic, no canonical content to index), `/admin/*` (gated).

## 3. Real Open Graph images

Every page currently falls back to `openGraph.images` / `twitter.images` pointing at `/logo.webp` — a 512×512 square logo, not a share card. `app/layout.tsx:87` already flags this with `// TODO: remplacer par une vraie og-image.png 1200×630`.

**Change:** use Next.js's file-based OG image generation (`opengraph-image.tsx`, `ImageResponse` from `next/og`) instead of a static designed asset — no designer needed, output is code-generated and stays in sync with copy changes.

- One shared/default template at `app/opengraph-image.tsx` (1200×630): logo + site name + tagline, used as the fallback for any route without its own.
- `app/analyze/opengraph-image.tsx`: score-card visual (echoes the hero mock already on the homepage — risk badge + verdict).
- `app/deja-clique/opengraph-image.tsx`: urgency framing ("Vous avez cliqué ? Voici les 6 étapes").

Each page's `metadata.openGraph.images` / `metadata.twitter.images` referencing `/logo.webp` gets removed where a generated image takes over (Next auto-wires `opengraph-image.tsx` into the route's metadata — no manual `images` array needed for those routes).

## 4. Structured data + metadata backfill on high-value pages

`/deja-clique` is a 6-numbered-step recovery guide with zero structured data and only bare `title`/`description` (no `openGraph`, no `twitter`, no `alternates.canonical`). It's a strong candidate for AEO answer-box placement on "que faire si j'ai cliqué sur un lien suspect" and similar queries.

**Change:**
- Add `HowTo` JSON-LD to `/deja-clique`, mapped from the existing `STEPS` data array (title/body per step) already defined in that page — `@type: HowTo`, `step: HowToStep[]`.
- Add `openGraph`, `twitter`, and `alternates.canonical` to `/deja-clique` and `/transparence` metadata, following the same shape used on `/faq` and `/analyze`.

## Out of scope

- Mobile app ASO (store listing, `app.json`, keywords/screenshots) — separate sub-project.
- Core Web Vitals / Lighthouse audit (SXO) — separate sub-project.
- Legal/utility pages (`/cgu`, `/rgpd`, `/mentions-legales`, `/accessibilite`, `/politique-cookies`, `/support`) — boilerplate, low SEO value, not touched.
- `BreadcrumbList` schema — nice-to-have, not high-value enough to bundle here.

## Testing

No existing test coverage targets metadata/schema output. Verification is manual: `npm run build` succeeds, inspect generated `/sitemap.xml` and `/robots.txt` output, validate JSON-LD via a spot-check (structure matches schema.org `HowTo`), and visually confirm generated OG images render correctly (e.g. via a local request to `/opengraph-image` and `/analyze/opengraph-image`).
