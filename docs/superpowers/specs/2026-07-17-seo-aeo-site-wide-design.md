# Site-wide SEO/AEO/SXO extension — design

Status: approved
Scope: web app only (`app/`). Mobile ASO is explicitly out of scope (app not yet published to any store — see prior spec and project memory). Legal/utility pages stay out of scope, consistent with the prior spec's decision.

## Context

Follows `2026-07-17-seo-aeo-technical-design.md` (merged) and the just-completed `/analyze` rework, which moved that page's SEO content from a client component into the server `page.tsx` for crawlability and lighter client JS. That same audit surfaced two pages with the identical structural problem, plus one metadata gap:

1. `app/beginners/page.tsx` and `app/resources/page.tsx` are both marked `'use client'` at the page root, despite having **zero** client-side interactivity — no `useState`/`useEffect`/event handlers/browser APIs anywhere in either file (verified by grep). This is dead weight with two costs:
   - Next.js only allows `metadata` export from Server Components, so `'use client'` structurally blocks these pages from having any `metadata`, `openGraph`, `twitter`, canonical, or schema.org at all — confirmed zero matches for any of these.
   - Both pages fully client-render ~320–360 lines of static content, shipping unnecessary JS and delaying first paint — an SXO/Core Web Vitals cost, the same class of problem the `/analyze` rework just fixed.
2. `app/temoignage/page.tsx` has `metadata` but no `openGraph`/`twitter`/`alternates.canonical` block, so shares link previews fall back to the generic root image/title instead of page-specific ones.
3. `/beginners` and `/resources` are exactly the educational/how-to content AEO answer engines (ChatGPT, Perplexity, Google AI Overviews) surface for queries like "comment reconnaître une arnaque", "c'est quoi le phishing pour un débutant", "guide arnaque en ligne" — but currently carry zero structured data to make that content machine-legible.

## 1. `/beginners`, `/resources`: server-render + metadata + schema

**Change:** remove `'use client'` from both `app/beginners/page.tsx` and `app/resources/page.tsx`. No behavior changes — neither file uses anything that requires a Client Component. This alone fixes the SXO problem (content now server-rendered) and unblocks `metadata` export.

Add `metadata` to both, same shape as `/deja-clique`: `title`, `description`, `keywords`, `openGraph`, `twitter`, `alternates.canonical`. No dedicated OG image proposed for either — they fall back to the root `app/opengraph-image.tsx` (no manual `images` array, matching the established convention).

Add schema.org JSON-LD:
- `/beginners`: `Article` (it's a single educational guide — warning signs + a numbered reporting walkthrough) + `BreadcrumbList`.
- `/resources`: `CollectionPage` with an `ItemList` of the guide categories already defined in `GuideCategory[]` in that file, + `BreadcrumbList`.

## 2. `/temoignage`: metadata backfill

**Change:** add `openGraph`, `twitter`, `alternates.canonical` to the existing `metadata` export, following the shape used on `/faq` and `/analyze`. No schema.org for this page — testimonial content is user-submitted and moderated, not a source of truth for an `AggregateRating`/`Review` schema (that would need real aggregate numbers wired in server-side, which is a separate, bigger change).

## Out of scope

- Mobile app ASO (store listing, keywords, screenshots) — app isn't published yet.
- Legal/utility pages (`/cgu`, `/rgpd`, `/mentions-legales`, `/accessibilite`, `/politique-cookies`, `/support`) — unchanged, per prior spec (boilerplate, low SEO value).
- `/quiz`, `/report` — already have `metadata`/OpenGraph; transactional/tool pages, not touched.
- Dedicated OG images for `/beginners`/`/resources` — root fallback is sufficient until either page shows real search traffic; can be a follow-up.
- Any further Core Web Vitals work beyond the `/beginners`/`/resources` server-render fix — no other page was found with the same client/server misclassification.

## Testing

Same verification approach as the prior spec (no existing test coverage targets metadata/schema output):
- `npm run build` succeeds, `npx tsc --noEmit` clean.
- Visually confirm `/beginners` and `/resources` render identically after dropping `'use client'` (removing the directive changes render location, not markup — but confirm no console errors from a stray client-only API).
- Spot-check the generated JSON-LD shape for `Article`/`CollectionPage`/`BreadcrumbList` against schema.org.
- Inspect `/beginners` and `/resources` in view-source (or `curl`) to confirm content is present in the initial server-rendered HTML, not just after hydration.
