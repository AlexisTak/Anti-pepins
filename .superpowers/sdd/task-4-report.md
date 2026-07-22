# Task 4 Report: Blog pages + metadata + 404 for drafts

## Summary

Implemented the public blog surface: `/blog` index, `/blog/[slug]` post pages, supporting components (PostCard, PostHeader, AISummary), and updated site navigation (header dropdown + footer) to point to the internal blog.

## Files changed

- `app/blog/page.tsx` — blog index, lists all non-draft posts via `PostCard`.
- `app/blog/[slug]/page.tsx` — post page with `generateStaticParams`, `generateMetadata`, JSON-LD registry, Article/Breadcrumb/Speakable/ClaimReview nodes, AI summary, and MDX content.
- `components/blog/PostHeader.tsx` — post title, excerpt, cover, author, date, categories, tags, reading time.
- `components/blog/AISummary.tsx` — TL;DR + bullet points + collapsible FAQ, pushes FAQ entries to JSON-LD registry.
- `components/layout.tsx` — `LEARN_LINKS` Blog now links to `/blog`; `FOOTER_NAV.main` includes Blog after Quiz.
- `components/blog/PostCard.tsx` — already existed; used by index.

## Implementation notes

- Drafts return 404 in production (`process.env.NODE_ENV === 'production'`).
- `generateStaticParams` exports slugs for all non-draft posts via `getAllPosts()`.
- Metadata uses `seo.title`, `seo.description`, `seo.canonical`, `seo.noindex` when present; falls back to post title/excerpt/default canonical. Page titles are suffixed with `| Anti-Pépins` by the root layout title template.
- Canonical and OG/Twitter image URLs are normalized to avoid a double slash when `NEXT_PUBLIC_SITE_URL` ends with `/`.
- Open Graph and Twitter metadata are emitted (image URL points to the future `/api/og/[slug]` route, not implemented in this task).
- JSON-LD is collected in `JsonLdProvider`: initial nodes include Article, BreadcrumbList, Speakable, and optional ClaimReview. FAQ entries from `AISummary` and inline `<FAQ>` MDX components are pushed into the registry and merged into a single `FAQPage` node by `mergeRegistryNodes`. `<HowTo>` components push HowTo nodes the same way.
- No changes to `/analyze`, `/report`, or other non-blog pages.

## Verification

- `npm run dev` started successfully (Next.js 16.2.1 + Turbopack).
- `curl http://localhost:3000/blog` → HTTP 200, renders blog index with seed posts.
- `curl http://localhost:3000/blog/comment-reconnaitre-phishing` → HTTP 200, renders article content and JSON-LD script block containing Article, BreadcrumbList, FAQPage, WebPage (Speakable).
- `curl http://localhost:3000/blog/exemple-arnaque-faux-support` → HTTP 200, JSON-LD includes Article, BreadcrumbList, FAQPage, WebPage (Speakable), and ClaimReview.
- No 500 errors observed.

## Lint / build status

- `npm run lint` reports pre-existing errors in unrelated files (`app/admin/*`, `components/CookieBanner.tsx`, etc.). The new blog files pass lint; the `no-img-element` warning in `PostHeader` is suppressed with an inline comment because cover dimensions are author-controlled and `next/image` sizing is deferred.
- Dev server compiled both pages without TypeScript/runtime errors.

## Commit

- `00ae7ad` — `feat(blog): add /blog index and /blog/[slug] post pages`
- `00ea4fb` — `fix(blog): normalize canonical/OG URLs and allow cover img element`

Both commits include `Co-Authored-By: Claude <noreply@anthropic.com>`.

---

## Fix: server-safe JSON-LD collection (post-review critical issue)

**Issue:** `JsonLdProvider` was a client component (`'use client'`) using React context. `AISummary`, `<FAQ>`, `<HowTo>`, and `<ClaimReview>` pushed JSON-LD nodes via `useJsonLd` during render, so structured data was not emitted in SSR HTML and violated React render rules.

**Fix:**
- Removed `'use client'` from `components/blog/JsonLd.tsx`, `AISummary.tsx`, `FAQ.tsx`, `HowTo.tsx`, and `ClaimReview.tsx`.
- Simplified `JsonLdProvider` to a pass-through wrapper and `JsonLdScript` to accept a `nodes` prop.
- Removed React context and `useJsonLd` entirely.
- Added an optional `push?: (node: JsonLdNode) => void` prop to `AISummary`, `FAQ`, `HowTo`, `ClaimReview`, and `PostContent`.
- In `app/blog/[slug]/page.tsx`, created a mutable `jsonLdNodes` array and a pure `push` function, passed it to `AISummary` and `PostContent`, and rendered `<JsonLdScript nodes={jsonLdNodes} />` after content.
- Wrapped inline MDX components (`FAQ`, `HowTo`, `ClaimReview`) in `lib/blog/mdx.tsx` to bind the `push` function.
- Left `lib/blog/jsonld.ts` builder functions and `mergeRegistryNodes` unchanged.
- Left dead author links (`/blog/auteur/${id}`) untouched per Task 8 plan.

**Files changed:**
- `app/blog/[slug]/page.tsx`
- `components/blog/JsonLd.tsx`
- `components/blog/AISummary.tsx`
- `components/blog/FAQ.tsx`
- `components/blog/HowTo.tsx`
- `components/blog/ClaimReview.tsx`
- `lib/blog/mdx.tsx`

**Verification:**
- `npm test -- --coverage=false lib/blog/__tests__/jsonld.test.ts` → 7/7 passed.
- `npm run dev` + `curl http://localhost:3000/blog/comment-reconnaitre-phishing` → SSR HTML contains `<script type="application/ld+json">` with FAQPage, Article, BreadcrumbList, and WebPage (Speakable).

---

## Fix 2: avoid mutating JSON-LD array captured by `push` closure (re-review lint issue)

**Issue:** In `app/blog/[slug]/page.tsx`, the `push` closure mutated `jsonLdNodes` declared in the component body, triggering `react-hooks/immutability`.

**Fix:**
- Created `lib/blog/jsonld-collector.ts` exposing `createJsonLdCollector(initialNodes)` which returns `{ nodes, push }`. The helper copies the initial array and encapsulates the mutation.
- Refactored `app/blog/[slug]/page.tsx` to use the collector: `const collector = createJsonLdCollector(initialNodes);`, then passed `collector.push` to `AISummary` and `PostContent`, and rendered `<JsonLdScript nodes={collector.nodes} />`.
- Removed the inline `jsonLdNodes` array and `push` closure from the page component.

**Files changed:**
- `lib/blog/jsonld-collector.ts` (new)
- `app/blog/[slug]/page.tsx`

**Verification:**
- `npx eslint app/blog/[slug]/page.tsx lib/blog/jsonld-collector.ts` → no errors.
- `npm test -- --coverage=false lib/blog/__tests__/jsonld.test.ts` → 7/7 passed.
