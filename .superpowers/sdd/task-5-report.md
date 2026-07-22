# Task 5 Report: `/deja-clique` — OG image, HowTo schema, full metadata

## What was implemented

1. **`app/deja-clique/howto-schema.ts`** (new) — `buildHowToSchema(steps: { title: string; body: string }[]): Record<string, unknown>`, returning a schema.org `HowTo` object with one `HowToStep` per input step (1-indexed `position`).
2. **`app/deja-clique/howto-schema.test.ts`** (new) — two tests: ordered step mapping, and empty-input edge case. Written verbatim from the brief.
3. **`app/deja-clique/page.tsx`** (modified):
   - Added `import Script from 'next/script';` and `import { buildHowToSchema } from './howto-schema';` after the existing `ActionStep` type import.
   - Replaced the bare `metadata` export (title + description only) with a full `Metadata` object: `openGraph` (title/description/type/url), `twitter` (summary_large_image card), `alternates.canonical` + `alternates.languages` (fr-FR, fr).
   - Added `const howToSchema = buildHowToSchema(STEPS.map((s) => ({ title: s.title, body: s.body })));` right after the `actionSteps` declaration.
   - Added a `<Script id="howto-jsonld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} />` as the first child of `<MainLayout>`, before the `{/* Hero — bandeau d'urgence sobre */}` comment.
   - Nothing else in the file was touched — STEPS/HELP_LINES/FAQ arrays and all JSX below the Script tag are untouched (verified via diff).
4. **`app/deja-clique/opengraph-image.tsx`** (new) — `runtime = 'nodejs'`, 1200x630 `ImageResponse`, pure text/shapes (no image asset, no satori decode risk). Verbatim from the brief.

## TDD Evidence for `buildHowToSchema`

**RED** — `npx jest app/deja-clique/howto-schema.test.ts` (before creating `howto-schema.ts`):
```
FAIL app/deja-clique/howto-schema.test.ts
  ● Test suite failed to run
    app/deja-clique/howto-schema.test.ts:1:34 - error TS2307: Cannot find module './howto-schema' or its corresponding type declarations.
Test Suites: 1 failed, 1 total
Tests:       0 total
```
Matches the expected failure in the brief.

**GREEN** — same command, after creating `howto-schema.ts`:
```
Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
```
(Exit code 1 on this single-file run is only the global Jest coverage-threshold gate — statements/branches/lines below the repo-wide 58/45/60% floor when only one small file's tests run — not a test failure. This is expected and resolves once the full suite runs.)

## Build verification

`npm run build` — succeeded. Route table includes:
```
├ ○ /deja-clique
├ ○ /deja-clique/opengraph-image
```
Both are static (`○`), confirming `runtime = 'nodejs'` did not disable prerendering (unlike the `edge` runtime pitfall from Task 4). The pre-existing `⚠ Using edge runtime on a page currently disables static generation for that page` warning is unrelated to this task (some other route already using `edge`), not from any file touched here.

## Full suite verification

`npm test`:
```
Test Suites: 2 failed, 11 passed, 13 total
Tests:       103 passed, 103 total
```
The 2 failing suites are `mobile/src/__tests__/blacklist-sync.test.ts` and `mobile/src/hooks/__tests__/useCallScreening.test.ts`, both failing on `TS2305: Module '"expo-modules-core"' has no exported member 'CallScreening'` — a pre-existing TypeScript issue in the mobile app, unrelated to `/deja-clique`. Confirmed pre-existing by stashing this task's changes and re-running those two suites against the base commit: identical failure. No regressions introduced by this task. All 103 individual tests pass (0 failed), including the 2 new `howto-schema.test.ts` tests.

## Files changed

- `app/deja-clique/howto-schema.ts` (new)
- `app/deja-clique/howto-schema.test.ts` (new)
- `app/deja-clique/opengraph-image.tsx` (new)
- `app/deja-clique/page.tsx` (modified — imports, metadata, `howToSchema` const, `<Script>` tag only)

## Self-review findings

- `buildHowToSchema` signature and output shape match the brief exactly (`@context`, `@type`, `name`, `description`, `step[]` with `@type`/`position`/`name`/`text`).
- `<Script>` is the first child of `<MainLayout>`, immediately before the hero comment — confirmed via diff.
- Diff of `page.tsx` shows only the specified additions: 2 imports, metadata replacement, one const, one Script tag. STEPS/HELP_LINES/FAQ arrays and all downstream JSX are byte-identical to before.
- Only the 4 intended files were staged and committed (verified `git status --short` before commit; the pre-existing unstaged `.superpowers/sdd/*.md` changes from earlier tasks were left alone).
- A `PostToolUse` hook flagged `dangerouslySetInnerHTML` as a general XSS warning. Assessed as a false positive here: the injected string is `JSON.stringify()` of an object built entirely from the static, hardcoded `STEPS` array defined in the same file — no user input reaches this path. This is also the standard Next.js pattern for embedding JSON-LD.

## Issues or concerns

None. Build and full test suite both verified with no regressions. Note: this report file (`task-5-report.md`) previously contained an unrelated report from a different "Task 5" (mobile background sync work) — it has been overwritten with this task's report as instructed by the task brief's report-path.
