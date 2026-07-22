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
- Metadata uses `seo.title`, `seo.description`, `seo.canonical`, `seo.noindex` when present; falls back to post title/excerpt/default canonical. Page titles are suffixed with `| Anti-Pepins` per design spec.
- Open Graph and Twitter metadata are emitted (image URL points to future `/api/og/[slug]` route, not implemented here).
- JSON-LD is collected in `JsonLdProvider`: initial nodes include Article, BreadcrumbList, Speakable, and optional ClaimReview. FAQ entries from `AISummary` and inline `<FAQ>` MDX components are pushed into the registry and merged into a single `FAQPage` node by `mergeRegistryNodes`. `<HowTo>` components push HowTo nodes the same way.
- No changes to `/analyze`, `/report`, or other non-blog pages.

## Verification

- `npm run dev` started successfully (Next.js 16.2.1 + Turbopack).
- `curl http://localhost:3000/blog` → HTTP 200, renders blog index with seed posts.
- `curl http://localhost:3000/blog/comment-reconnaitre-phishing` → HTTP 200, renders article content and JSON-LD script block.
- No 500 errors observed.

## Lint / build status

- `npm run lint` reports pre-existing errors in unrelated files (`app/admin/*`, `components/CookieBanner.tsx`, etc.). The only new blog-related warning is `no-img-element` in `PostHeader` (acceptable for cover images without known dimensions; optimizing to `next/image` is deferred).
- Dev server compiled both pages without TypeScript/runtime errors.

## Commit

Committed with conventional message including `Co-Authored-By: Claude <noreply@anthropic.com>`.
