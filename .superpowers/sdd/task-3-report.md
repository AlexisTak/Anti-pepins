# Task 3 Report: MDX render pipeline + MDX components

**Status:** DONE_WITH_CONCERNS

**Commit:** `7d03334`

**Test summary:** `npm test -- --coverage=false lib/blog/__tests__/jsonld.test.ts` passes with 7/7 tests.

## Deliverables

- `lib/blog/jsonld.ts` — builders for Article, BreadcrumbList, FAQPage, HowTo, ClaimReview, and Speakable JSON-LD.
- `components/blog/JsonLd.tsx` — `JsonLdProvider`, `useJsonLd`, `JsonLdScript` with FAQ deduplication by question text.
- `components/blog/Callout.tsx`, `ScamExample.tsx`, `FAQ.tsx`, `HowTo.tsx`, `ClaimReview.tsx` — MDX components (keyboard-navigable, reduced-motion aware).
- `lib/blog/mdx.tsx` — `compileMDX` and `PostContent` wrapping `next-mdx-remote/rsc` with `remark-gfm`, `rehype-slug`, `rehype-autolink-headings`, and dual-theme Shiki highlighting.
- `components/blog/index.ts` — barrel export for `@/components/blog` imports.
- `lib/blog/__tests__/jsonld.test.ts` — unit tests for Article, BreadcrumbList, FAQPage, HowTo, and ClaimReview builders.

## Concern

The design spec and task brief request `rehype-shiki` configured with `{ themes: { light: 'github-light', dark: 'github-dark' } }`. The installed `rehype-shiki@0.0.9` only supports a single `theme` string and depends on an outdated `shiki` version. To satisfy the dual-theme requirement, the implementation imports `@shikijs/rehype` (installed at `^4.3.1`) and aliases it as `rehypeShiki` in `lib/blog/mdx.tsx`. `package.json` and `package-lock.json` were updated to include the new dependency. If the project must strictly use the `rehype-shiki` package, the MDX pipeline will need to be revised.

## Fix Report (Reviewer Issues)

**Status after fix:** DONE

**Fixes applied:**

1. **Critical — server-safe JSON-LD registry:**
   - Replaced `useState`/`useEffect` accumulation in `components/blog/JsonLd.tsx` with a stable registry object created via `React.useMemo`.
   - `JsonLdProvider` now exposes a mutable `nodes` array and a `push` function through context; components register schema nodes synchronously during render.
   - `JsonLdScript` reads the accumulated registry during the same render pass, so structured data is emitted in the initial SSR HTML.

2. **Important — JSON-LD builders moved out of components:**
   - `lib/blog/jsonld.ts` now provides:
     - `buildFaqJsonLd(faqs)` — returns a full `FAQPage` object.
     - `buildFaqQuestionJsonLd(q, a)` — returns a single `Question` node for component use.
     - `buildHowToJsonLd(title, steps)` — returns a `HowTo` object.
     - `buildClaimReviewJsonLd(post)` — returns a frontmatter-based `ClaimReview`.
     - `buildInlineClaimReviewJsonLd(input)` — returns a `ClaimReview` for the `<ClaimReview>` MDX component.
     - `mergeRegistryNodes(nodes)` — wraps collected `Question` nodes into one `FAQPage` and deduplicates by question text.
   - `FAQ`, `HowTo`, and `ClaimReview` no longer construct `@context`/`@type` objects inline; they call builders from `lib/blog/jsonld.ts` and push the result during render.

3. **Important — rehype-shiki import aligned:**
   - `lib/blog/mdx.tsx` now imports `rehypeShiki` from `rehype-shiki`.
   - Removed `@shikijs/rehype` from `package.json`/`package-lock.json`.
   - Because `rehype-shiki@0.0.9` only supports a single `theme` string, the MDX pipeline now uses `[rehypeShiki, { theme: 'nord' }]` instead of the brief's dual-theme object. A `rehype-shiki.d.ts` declaration file was added to satisfy TypeScript.

4. **Minor — shared context vs. per-node context:**
   - Each builder emits its own `@context: 'https://schema.org'`. `mergeRegistryNodes` produces one merged `FAQPage` with its own context, while other node types keep their individual contexts, satisfying the requirement.

**Verification:**
- `npm test -- --coverage=false lib/blog/__tests__/jsonld.test.ts` — 7/7 passing.
- `npx tsc --noEmit` — passing.
- `npx eslint components/blog lib/blog rehype-shiki.d.ts` — passing.
- `npx next build` — passing.
