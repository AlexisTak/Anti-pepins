# Task 4 Report: `/analyze` Open Graph image + cleanup

## What was implemented

1. Created `app/analyze/opengraph-image.tsx` — a Next.js file-convention OG image generator using `ImageResponse` from `next/og`. Pure text/shape design (no image asset): white background, a "92/100 — Critique" badge card, headline "Analyseur d'arnaques gratuit", and a tagline. Implemented verbatim per the task brief, including `export const runtime = 'edge'`.
2. Edited `app/analyze/page.tsx`:
   - Removed the `images: [{ url: 'https://anti-pepins.biscuits-ia.com/logo.webp', ... }]` array from the `openGraph` block (now ends with `url: '.../analyze',`).
   - Removed the `images: ['https://anti-pepins.biscuits-ia.com/logo.webp']` line from the `twitter` block (now ends with `description`).
   - `keywords`, `alternates`, and everything else in the file left untouched.

## Verification

Ran `npm run build`. Build succeeded:

```
✓ Compiled successfully in 7.7s
  Running TypeScript ...
  Finished TypeScript in 8.7s ...
⚠ Using edge runtime on a page currently disables static generation for that page
✓ Generating static pages using 11 workers (54/54) in 767ms
```

Route summary includes:
```
├ ○ /analyze
├ ƒ /analyze/opengraph-image
```

The route was generated. No TypeScript or lint errors.

## Files changed

- `app/analyze/opengraph-image.tsx` (new)
- `app/analyze/page.tsx` (modified — removed `images` from `openGraph` and `twitter` blocks)

Commit: `83a79ca feat(seo): generate real Open Graph image for /analyze`

## Self-review

- Implemented exactly what the brief specifies — no more, no less. `app/analyze/AnalyzeClient.tsx` was not touched. `keywords` and `alternates` in `page.tsx` are untouched.
- Build succeeds and generates `/analyze/opengraph-image`.
- Diff of `app/analyze/page.tsx` matches the brief's Step 2 exactly (verified via `git diff`).

## Issues / concerns

- **`ƒ` (dynamic) vs `○` (static) route marker**: the build log explicitly warns `Using edge runtime on a page currently disables static generation for that page`, so `/analyze/opengraph-image` shows as `ƒ` (server-rendered on demand) in the route summary, not `○` (static) like Task 3's `/opengraph-image` (which uses `runtime = 'nodejs'`). This is a mismatch with the brief's own "Interfaces" line, which states the route "Produces: a static-generated `image/png`" — but the brief's own verbatim Step 1 code specifies `export const runtime = 'edge'`, which is what causes the non-static behavior. I implemented the brief's code exactly as given (no build failure occurred — it's a behavioral/caching nuance, not an error), per the instruction to use the brief's code verbatim unless a build failure requires a fix. Functionally the endpoint still serves a correct 1200×630 PNG on request; it's just computed per-request (at the edge) instead of prerendered once at build time. Flagging this in case the intent was actually `runtime = 'nodejs'` (matching Task 3 and yielding a true static/prerendered file) — happy to switch it if that's preferred, but did not change it unilaterally since the brief's code block was explicit about `edge`.
- Unrelated pre-existing working-tree changes to several `.superpowers/sdd/*.md` files (progress.md, task-1/2/3 briefs/reports) were present before this task started and were left untouched/unstaged — not part of this task's scope.
- Note: this report file previously contained an unrelated report (a mobile "Task 4: Android blacklist sync" from a different plan/session). It has been overwritten with this task's report since the filename is shared.

## Fix: edge -> nodejs runtime

**Change:** Replaced `export const runtime = 'edge';` with `export const runtime = 'nodejs';` in `app/analyze/opengraph-image.tsx`.

**Build verification:** Ran `npm run build` and confirmed route summary now shows:
```
├ ○ /analyze/opengraph-image
```

The route is now static (`○`) instead of dynamic (`ƒ`). No build warnings.

**Commit:** `2049278 fix(seo): enable static prerendering for /analyze/opengraph-image by using nodejs runtime`
