# Task 2 Report

Status: DONE
Commit: 2ef1642d79a14d899d7c1b3c331b5e05f3bad87f

## Files created

- `lib/blog/schema.ts` — `PostFrontmatter` and `AuthorFrontmatter` Zod schemas + `validatePostFrontmatter` / `validateAuthorFrontmatter` helpers.
- `lib/blog/types.ts` — `Post`, `Author`, `HeadingNode` TypeScript interfaces.
- `lib/blog/loader.ts` — filesystem loader with `getAllPosts`, `getPostBySlug`, `getPostsByCategory`, `getPostsByTag`, `getPostsByAuthor`, `getAllCategories`, `getAllTags`, `getAuthor`; uses `gray-matter`, `reading-time`, `React.cache`, and author build-time guard.
- `lib/blog/toc.ts` — `extractHeadings(mdxSource)` returning a nested h2/h3 tree with slugified ids.
- `lib/blog/related.ts` — `getRelatedPosts(current, all, count?)` using Jaccard similarity on categories ∪ tags.
- `lib/blog/__tests__/loader.test.ts`
- `lib/blog/__tests__/related.test.ts`

## Commands run

```bash
npm test -- --coverage=false lib/blog/__tests__/loader.test.ts lib/blog/__tests__/related.test.ts
npx eslint lib/blog/schema.ts lib/blog/types.ts lib/blog/toc.ts lib/blog/related.ts lib/blog/loader.ts lib/blog/__tests__/loader.test.ts lib/blog/__tests__/related.test.ts
```

## Outputs

Tests:

```
Test Suites: 2 passed, 2 total
Tests:       14 passed, 14 total
Snapshots:   0 total
Time:        ~4s
```

ESLint: no errors on the new files.

## Concerns

- `npm test` (full suite) still fails because of pre-existing mobile TypeScript errors (`CallScreening` not exported from `expo-modules-core`) and because running only the new blog tests does not satisfy the global coverage thresholds for `lib/analyzer` / `lib/ratelimit`. The targeted blog tests pass.
- The `includeDrafts` loader test skips its meaningful assertion when no draft fixture exists; currently there is no draft post, so that branch is a no-op.
- The design spec shows `.default({})` on the `seo` and `social` objects. In Zod v4, nested defaulted fields make the outer default object require those values, so the schemas use `.default({ noindex: false })` and `.default({ twitterCard: 'summary_large_image' as const })` to keep the same runtime behavior and type-safe inference.

## Fix (sync loader signatures)

Reviewer found `lib/blog/loader.ts` exported async functions, while the brief and design spec require synchronous signatures. Rewrote the loader with synchronous `fs.readdirSync` / `fs.readFileSync` APIs, kept `gray-matter`, `reading-time`, Zod validation, sorting, author build-time guard, and `React.cache` memoization. Updated `lib/blog/__tests__/loader.test.ts` to remove `async`/`await`.

Command run:

```bash
npm test -- --coverage=false lib/blog/__tests__/loader.test.ts lib/blog/__tests__/related.test.ts
```

Output:

```
Test Suites: 2 passed, 2 total
Tests:       14 passed, 14 total
Snapshots:   0 total
Time:        ~4s
```
