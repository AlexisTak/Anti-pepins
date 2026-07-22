# Blog MDX — Design Spec

**Date:** 2026-07-22
**Branch:** `feat/blog-mdx`
**Status:** Approved (brainstorm complete, awaiting implementation plan)

## 1. Goal

Add a public blog to Anti-Pepins built on MDX files in the repo, with full SEO, SMO, SXO and AEO coverage. Posts are written in French, stored in `content/blog/`, validated at build time by Zod, rendered with `next-mdx-remote/rsc` as static pages.

## 2. Non-goals (v1)

- Decap / Sveltia CMS. Authors edit MDX in the repo via VS Code with MDX extension and a JSON schema for frontmatter.
- Comments.
- In-site blog search.
- Newsletter gating of posts.
- English translations. Frontmatter has a `locale` field reserved but unused.
- ISR / draft preview mode. Authors preview drafts via `npm run dev` only.
- Programmatic SEO page generator (e.g., `/blog/arnaque-<type>` from scam data).

## 3. Decisions

| Question | Decision |
| --- | --- |
| Source of posts | File-based MDX in repo (`content/blog/*.mdx`) |
| Authoring | VS Code + MDX extension + JSON schema for frontmatter |
| Renderer | `next-mdx-remote/rsc` |
| Taxonomy | categories + tags + author |
| Language | French only |
| Feeds | RSS + Atom + IndexNow integration |
| SXO | Sticky TOC + reading progress bar |
| SMO | Per-post dynamic OG via `/api/og/[slug]`, share row, author card |
| AEO | JSON-LD Speakable + FAQ + HowTo + ClaimReview, `llms.txt` + `/blog/[slug]/md` endpoint, AI Summary block, Fact-check / ClaimReview markup |

## 4. URLs

- `/blog` — paginated index, 12 per page, `datePublished` desc. Excludes drafts in production.
- `/blog/[slug]` — post. 404 in production if `draft: true`.
- `/blog/[slug]/md` — Route handler. Returns raw MDX (with YAML frontmatter prepended). `Content-Type: text/markdown; charset=utf-8`. Cache-Control `public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`.
- `/blog/categorie/[cat]` — paginated, sorted desc.
- `/blog/tag/[tag]` — paginated, sorted desc.
- `/blog/auteur/[author]` — author header + their posts.
- `/blog/rss.xml`, `/blog/atom.xml` — 10 latest non-draft posts.
- `/api/og/[slug]` — edge `ImageResponse`, 1200x630. Cache-Control `public, max-age=3600, s-maxage=86400, immutable`.
- `/llms.txt` — generated at build, format per [llmstxt.org](https://llmstxt.org).

## 5. Frontmatter schemas

### 5.1 `PostFrontmatter` (Zod, validated at build time)

```ts
PostFrontmatter = z.object({
  title: z.string().min(1).max(120),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),      // derived from filename if absent
  excerpt: z.string().min(40).max(280),
  datePublished: z.string().datetime(),                     // ISO 8601
  dateModified: z.string().datetime().optional(),
  author: z.string().min(1),                                // matches content/authors/<id>.mdx id
  categories: z.array(z.string().min(1)).min(1).max(3),
  tags: z.array(z.string().min(1)).max(8).default([]),
  cover: z.object({
    src: z.string().min(1),
    alt: z.string().min(1),
    credit: z.string().optional(),
  }).optional(),
  draft: z.boolean().default(false),
  // AEO
  aiSummary: z.object({
    tldr: z.string().min(20).max(280),
    bullets: z.array(z.string().min(5).max(180)).min(2).max(5),
    faq: z.array(z.object({
      q: z.string().min(5),
      a: z.string().min(10).max(500),
    })).min(1).max(5),
  }),
  // SEO
  seo: z.object({
    title: z.string().min(1).max(70).optional(),
    description: z.string().min(40).max(200).optional(),
    canonical: z.string().url().optional(),
    noindex: z.boolean().default(false),
  }).default({}),
  // SMO
  social: z.object({
    ogImage: z.string().optional(),
    twitterCard: z.enum(['summary', 'summary_large_image']).default('summary_large_image'),
  }).default({}),
  // AEO - optional ClaimReview
  claimReview: z.object({
    claim: z.string().min(10),
    verdict: z.enum(['False', 'Mostly False', 'Mixture', 'Mostly True', 'True']),
    claimReviewedPublisher: z.string().optional(),
    claimReviewedUrl: z.string().url().optional(),
  }).optional(),
});
```

### 5.2 `AuthorFrontmatter`

```ts
AuthorFrontmatter = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  bio: z.string().min(20).max(400),
  avatar: z.string().min(1).optional(),
  links: z.object({
    x: z.string().url().optional(),
    linkedin: z.string().url().optional(),
    website: z.string().url().optional(),
  }).default({}),
});
```

**Build-time guard:** if a post references an `author` with no matching `content/authors/<id>.mdx`, the build fails.

## 6. File layout

```
.vscode/
  settings.json
  blog.schema.json
content/
  authors/
    alexis.mdx
    _index.ts                                  # re-exports of all authors
  blog/
    exemple-arnaque-faux-support.mdx
    comment-reconnaitre-phishing.mdx
lib/
  blog/
    schema.ts
    loader.ts
    mdx.tsx
    toc.ts
    related.ts
    feeds.ts
    llms.ts
    jsonld.ts
    types.ts
    __tests__/
      loader.test.ts
      feeds.test.ts
      jsonld.test.ts
      related.test.ts
app/
  blog/
    page.tsx
    [slug]/
      page.tsx
      md/route.ts
    categorie/[cat]/page.tsx
    tag/[tag]/page.tsx
    auteur/[author]/page.tsx
    rss.xml/route.ts
    atom.xml/route.ts
  api/
    og/[slug]/route.tsx
  llms.txt/route.ts
components/
  blog/
    PostCard.tsx
    PostHeader.tsx
    AuthorCard.tsx
    ShareButtons.tsx
    TableOfContents.tsx
    ReadingProgress.tsx
    AISummary.tsx
    RelatedPosts.tsx
    Callout.tsx
    ScamExample.tsx
    FAQ.tsx
    HowTo.tsx
    ClaimReview.tsx
    JsonLd.tsx
    index.ts
docs/
  blog/
    authoring.md
tests/
  e2e/
    blog.spec.ts
    blog-a11y.spec.ts
```

**Invariants**
- Every post MUST pass Zod `PostFrontmatter` or build fails.
- `lib/blog/loader.ts` is the only file that touches the filesystem. Everything else goes through it.
- `lib/blog/jsonld.ts` is the only place that emits JSON-LD. Components push structured data via a small registry consumed by the post page.

## 7. Loader contract

`lib/blog/loader.ts` exports:

```ts
getAllPosts(opts?: { includeDrafts?: boolean }): Post[]
getPostBySlug(slug: string, opts?: { includeDrafts?: boolean }): Post | null
getPostsByCategory(cat: string, opts?): Post[]
getPostsByTag(tag: string, opts?): Post[]
getPostsByAuthor(authorId: string, opts?): Post[]
getAllCategories(): { name: string; count: number }[]
getAllTags(): { name: string; count: number }[]
getAuthor(id: string): Author | null
```

`Post` = `{ frontmatter, slug, content, headings, excerpt, wordCount, readingTimeMin }` where `content` is the raw MDX string and `headings` is the TOC tree.

## 8. Per-page data flow on `/blog/[slug]`

1. RSC reads post via `getPostBySlug`.
2. Compute `related` (top 4 by Jaccard similarity on `categories ∪ tags`, excluding drafts and current post).
3. Render `<MDXRemote source={content} components={mdxComponents} options={{ mdxOptions: { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeSlug, rehypeAutolinkHeadings, [rehypeShiki, { themes: { light, dark } }]] } }} />`.
4. Below MDX: `<ArticleJsonLd />`, `<BreadcrumbJsonLd />`, optional `<ClaimReviewJsonLd />` if `claimReview` set. Inline `FAQ` / `HowTo` MDX components push to the same JSON-LD registry. Speakable selector = `.post-prose p:first-of-type, .post-prose h2:first-of-type`.
5. `<AISummary />` at top (TL;DR + bullets + FAQ). FAQ inside the summary also feeds the same `FAQPage` JSON-LD (deduped by question text).
6. Sticky `<TableOfContents />` (desktop ≥ 1024px) + `<ReadingProgress />` (client component, IntersectionObserver, respects `prefers-reduced-motion`).
7. `<ShareButtons url={absoluteUrl} title={title} />`.
8. `<AuthorCard author={post.author} />`.
9. `<RelatedPosts posts={related} />`.
10. CTA strip: 2 buttons → `/analyze`, `/report` (existing `Button` from `components/ui.tsx`).
11. `<script type="application/ld+json">` block at end of body with all collected JSON-LD nodes merged in a single array.

## 9. SEO specifics

- `<title>` = `seo.title ?? title` + ` | Anti-Pepins`.
- `<meta name="description">` = `seo.description ?? excerpt`.
- `<link rel="canonical">` = `seo.canonical ?? ${SITE_URL}/blog/${slug}`.
- `noindex` if `seo.noindex === true` or (`draft === true` and `NODE_ENV === 'production'`).
- `<meta name="robots">` = `index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1` unless `noindex`.
- Open Graph: `og:type=article`, `og:title`, `og:description`, `og:url`, `og:image=${SITE_URL}/api/og/${slug}`, `og:image:width=1200`, `og:image:height=630`, `og:locale=fr_FR`, `og:site_name=Anti-Pepins`, `article:published_time`, `article:modified_time`, `article:author`, `article:section=categories[0]`, `article:tag=tags[*]`.
- Twitter: `summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:site` if configured.
- JSON-LD emitted per post, in order:
  - `Article` (with `author` → `Person`, `publisher` → site `Organization`, `image`, `datePublished`, `dateModified`, `mainEntityOfPage`, `headline`, `description`, `keywords = categories + tags`, `inLanguage = fr-FR`).
  - `BreadcrumbList`: `Accueil > Blog > <Catégorie> > <Titre>`.
  - `FAQPage` if any FAQ block exists (from `aiSummary.faq` + MDX `<FAQ>`).
  - `HowTo` if any `<HowTo>` MDX block exists.
  - `ClaimReview` if `claimReview` set, requires `claimReviewedPublisher` or `claimReviewedUrl`.
  - `WebPage.speakable` iframed.
- Sitemap: `app/sitemap.ts` extended with `/blog`, `/blog/categorie/*`, `/blog/tag/*`, `/blog/auteur/*`, `/blog/[slug]`. Per URL: `lastModified = dateModified ?? datePublished`, `changeFrequency = 'monthly'`, `priority = 0.7` for posts / `0.5` for taxonomies. Existing entries untouched.
- `robots.ts` extended: allow `/blog/`, allow `/llms.txt`, allow `/api/og/`, disallow `/admin/`, disallow `/api/`.

## 10. SMO specifics

- `/api/og/[slug]/route.tsx` edge runtime, `ImageResponse` (Satori) with:
  - Background: site primary.
  - Title (Inter, 64px, max 3 lines, ellipsis).
  - Excerpt (24px, 2 lines).
  - Author name + publish date (small, bottom).
  - Logo + `anti-pepins.fr` URL.
- `ShareButtons` (client): X, LinkedIn, Facebook, WhatsApp, copy-link. Uses `navigator.share` on mobile when available, falls back to per-network `window.open`. No third-party script.
- `AuthorCard`: avatar, name, bio, X / LinkedIn / website icons. Linked to `/blog/auteur/<id>`.

## 11. SXO specifics

- `TableOfContents` (client, ≥1024px): extracted from h2/h3 of rendered MDX, scroll-spy via IntersectionObserver, smooth-scroll, active state. Collapsed by default on mobile. Renders as `<nav aria-label="Sommaire">`.
- `ReadingProgress` (client, ≤2KB): thin top bar, `scrollY / (docHeight - viewportHeight)`. `role="progressbar"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax`. Respects `prefers-reduced-motion`.
- `RelatedPosts` (server): top 4 by Jaccard similarity on `(categories ∪ tags)`. Excludes current post and drafts.
- Inline CTA strip (server): 2 buttons → `/analyze`, `/report` (existing `Button` from `components/ui.tsx`).
- Reading signals: optional scroll-depth event → Vercel Analytics `track('blog_scroll_depth', { slug, pct: 25|50|75|100 })`. Throttled once per threshold per session. Behind env flag `NEXT_PUBLIC_BLOG_ANALYTICS=1` to keep cookie-consent posture clean. Event only fires if cookie consent allows analytics.

## 12. AEO specifics

- `AISummary` (server-rendered, above TOC): 1-sentence TL;DR + 3-bullet list + collapsible FAQ. `<aside aria-label="Résumé">`. TL;DR + bullets also embedded as `<meta name="description">` if `seo.description` is absent.
- `llms.txt` generated at build, format:
  ```
  # Anti-Pepins
  > Plateforme anti-arnaques (FR).
  ## Posts
  - [Titre](https://anti-pepins.fr/blog/slug): extrait…
  ```
- `md` endpoint: full MDX raw, `Content-Type: text/markdown; charset=utf-8`. Frontmatter re-prepended as a YAML block.
- Speakable JSON-LD: `.post-prose > p:first-of-type, .post-prose > h2:nth-of-type(1)`.
- Author entity: every post's `Article.author` is a `Person` with `url=/blog/auteur/<id>`, `sameAs=[social links]`. SameAs links help LLM entity disambiguation.
- `ClaimReview` for debunk posts: only emitted if frontmatter `claimReview` set. `verdict` validated against the 5 allowed values (Google Fact-Check schema). Skipped silently if neither `claimReviewedPublisher` nor `claimReviewedUrl` is provided.

## 13. Build / cache

- `generateStaticParams` over all non-draft posts + all category / tag / author combos.
- `revalidate = false` (fully static).
- Drafts only via `draftMode()` preview route — out of scope for v1.
- Cache headers:
  - `/blog/[slug]` — `public, max-age=0, s-maxage=3600, stale-while-revalidate=86400`.
  - `/blog/[slug]/md` — `public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`.
  - `/api/og/[slug]` — `public, max-age=3600, s-maxage=86400, immutable`.
  - `/blog/rss.xml`, `/blog/atom.xml` — `public, max-age=900, s-maxage=3600`.

## 14. Robots / Sitemap edges

- Drafts: no `<a>` linking to them anywhere; sitemap / feeds / `llms.txt` skip them; `/blog/[slug]` returns 404 in production.
- Cover image: if present, included in Article JSON-LD `image` array alongside the OG image.

## 15. Consent interaction

- The blog features themselves set no cookies. Share buttons and OG routes are static / edge.
- The scroll-depth event only fires if `NEXT_PUBLIC_BLOG_ANALYTICS=1` and the visitor has accepted analytics. If `lib/cookie-consent.ts` does not already exist, add a minimal helper (≤30 LOC) reading consent from `document.cookie` or `localStorage`.

## 16. Seed content (ships with PR)

1. `content/authors/alexis.mdx` — author profile.
2. `content/blog/comment-reconnaitre-phishing.mdx` — generic "how to spot phishing". Categories: `premiers-pas`. Tags: `phishing`, `email`. Includes `<FAQ>`. No ClaimReview.
3. `content/blog/exemple-arnaque-faux-support.mdx` — fake Microsoft / Apple support scam walkthrough. Categories: `arnaques-connues`. Tags: `faux-support`, `arnaque-telephone`. Includes `<Callout>`, `<ScamExample>`, `<FAQ>`, `claimReview` set (verdict: False).

These 2 posts exercise every component and every JSON-LD type in tests, so unit tests + a11y + E2E have real fixtures.

## 17. Navigation integration

### Header (`components/layout.tsx`)

The existing dropdown under "Apprendre" already lists "Blog", but it currently links to the external site `https://biscuits-ia.com/blog`. This is replaced by the internal `/blog` route.

```ts
const LEARN_LINKS: readonly NavLink[] = [
  { href: '/quiz',         label: 'Quiz' },
  { href: '/faq',          label: 'Questions fréquentes' },
  { href: '/beginners',    label: 'Guide débutants' },
  { href: '/temoignage',   label: 'Témoignages' },
  { href: '/resources',    label: 'Ressources' },
  { href: '/blog',         label: 'Blog' },          // changed from external
] as const;
```

Behavior:
- Desktop (≥md): "Blog" appears inside the "Apprendre" dropdown.
- Mobile: "Blog" appears inside the mobile "Apprendre" accordion.
- Active state: `usePathname()` matches `/blog*` and marks "Apprendre" active, or marks "Blog" itself active when the mobile accordion is open.

### Footer (`components/layout.tsx`)

Add "Blog" to the `FOOTER_NAV.main` column, after "Quiz":

```ts
main: [
  { name: 'Accueil',              href: '/' },
  { name: 'Analyser un message',  href: '/analyze' },
  { name: 'Signaler une arnaque', href: '/report' },
  { name: 'Quiz',                 href: '/quiz' },
  { name: 'Blog',                 href: '/blog' },
],
```

### Breadcrumb JSON-LD

`/blog/[slug]` already emits `BreadcrumbList: Accueil > Blog > <Catégorie> > <Titre>`. The "Blog" entry points to `${SITE_URL}/blog`, so the internal blog index is explicitly declared in structured data as well.

## 18. Dependencies (added)

```
next-mdx-remote ^5     # RSC
gray-matter             # frontmatter parse
remark-gfm
rehype-slug
rehype-autolink-headings
rehype-shiki            # lazy-loaded
feed                    # RSS + Atom
reading-time
```

All MIT, no native deps. `shiki` themes restricted to `github-light` and `github-dark`.

## 18. Risks + mitigations

| Risk | Mitigation |
| --- | --- |
| Build perf with 100+ posts | `React.cache` per slug; single shiki theme pair; `revalidate = false`. |
| Draft leak via feed / sitemap | Centralised `includeDrafts` opt; tests assert no draft in feed / sitemap / llms.txt. |
| MDX RCE | `next-mdx-remote` server-side, no `eval`; rehype plugins whitelisted; no `dangerouslySetInnerHTML` in MDX components. |
| JSON-LD validity | Unit tests assert object shape (required Article / FAQ / HowTo / ClaimReview fields). No validator dep. |
| OG route abuse | Edge runtime + immutable cache. No DB hits. |
| Authoring friction | JSON schema + 2 example posts + `docs/blog/authoring.md`. |
| Mobile share fallback | `navigator.share` only on click. No preload, no popup blocker. |
| CSP & OG image route | `next/og` Satori needs `unsafe-inline` style, already in CSP. No change. |
| Cookie banner | Scroll-depth event only fires after `cookieconsent_status === 'allow'`. |
| A11y | TOC = `<nav aria-label="Sommaire">`. Reading progress = `role="progressbar"`. AI summary = `<aside aria-label="Résumé">`. All MDX components keyboard-navigable. |

## 19. Phases (shippable increments)

1. Skeleton + loader. Deps, `content/`, `lib/blog/{schema,loader,toc}.ts`, Zod build-time validation, error if author missing.
2. Render & routes. `/blog`, `/blog/[slug]`, taxonomy pages, `generateStaticParams`, 404 logic for drafts.
3. MDX components. `Callout`, `ScamExample`, `FAQ`, `HowTo`, `ClaimReview` + JSON-LD registry. `<MDXRemote>` with `remark-gfm`, `rehype-slug`, `rehype-autolink-headings`, `rehype-shiki` (light + dark).
4. SEO. Per-page `<head>` via Next 16 `metadata` export, JSON-LD nodes, sitemap + robots extensions, `noindex` for drafts.
5. SMO. `/api/og/[slug]` edge `ImageResponse`, `ShareButtons`, `AuthorCard`, OG / Twitter meta.
6. SXO. `TableOfContents`, `ReadingProgress`, `RelatedPosts`, CTA strip, scroll-depth event behind flag.
7. AEO. `AISummary`, `/llms.txt` route, `/blog/[slug]/md` route, Speakable JSON-LD, author `Person` entity.
8. Feeds + IndexNow. RSS + Atom routes, extend `scripts/indexnow-submit.mjs` to accept `--type=blog` and submit new slugs (manual, no auto-push).
9. Authoring DX. `.vscode/settings.json` (MDX lang + frontmatter JSON schema), `docs/blog/authoring.md`.
10. Tests + a11y. `loader.test.ts`, `feeds.test.ts`, `jsonld.test.ts`, `related.test.ts`, Playwright smoke (`/blog`, `/blog/[slug]`, taxonomy page render + TOC scroll-spy + share button presence). axe-core a11y on `/blog/[slug]`.

## 20. Files written / edited

### New files

```
.vscode/settings.json
.vscode/blog.schema.json
content/blog/exemple-arnaque-faux-support.mdx
content/blog/comment-reconnaitre-phishing.mdx
content/authors/alexis.mdx
content/authors/_index.ts
lib/blog/schema.ts
lib/blog/loader.ts
lib/blog/mdx.tsx
lib/blog/toc.ts
lib/blog/related.ts
lib/blog/feeds.ts
lib/blog/llms.ts
lib/blog/jsonld.ts
lib/blog/types.ts
lib/blog/__tests__/loader.test.ts
lib/blog/__tests__/feeds.test.ts
lib/blog/__tests__/jsonld.test.ts
lib/blog/__tests__/related.test.ts
app/blog/page.tsx
app/blog/[slug]/page.tsx
app/blog/[slug]/md/route.ts
app/blog/categorie/[cat]/page.tsx
app/blog/tag/[tag]/page.tsx
app/blog/auteur/[author]/page.tsx
app/blog/rss.xml/route.ts
app/blog/atom.xml/route.ts
app/api/og/[slug]/route.tsx
app/llms.txt/route.ts
components/blog/PostCard.tsx
components/blog/PostHeader.tsx
components/blog/AuthorCard.tsx
components/blog/ShareButtons.tsx
components/blog/TableOfContents.tsx
components/blog/ReadingProgress.tsx
components/blog/AISummary.tsx
components/blog/RelatedPosts.tsx
components/blog/Callout.tsx
components/blog/ScamExample.tsx
components/blog/FAQ.tsx
components/blog/HowTo.tsx
components/blog/ClaimReview.tsx
components/blog/JsonLd.tsx
components/blog/index.ts
docs/blog/authoring.md
tests/e2e/blog.spec.ts
tests/e2e/blog-a11y.spec.ts
```

### Edited files

```
package.json                                  → add deps + scripts
tsconfig.json                                 → add path alias "@/blog" if not present
app/sitemap.ts                                → merge blog URLs
app/robots.ts                                 → allow /blog, /llms.txt, /api/og
scripts/indexnow-submit.mjs                   → accept --type=blog + slug list
lib/cookie-consent.ts                         → new tiny helper (only if not in repo)
README.md                                     → "Blog" section + commands
components/layout.tsx                         → point LEARN_LINKS Blog to /blog; add Blog to FOOTER_NAV.main
```

### Scripts added to `package.json`

```
"blog:new": "node scripts/blog-new.mjs <slug>"    → scaffolds MDX from template
```

## 21. Open questions

None at design time. All decisions are resolved.
