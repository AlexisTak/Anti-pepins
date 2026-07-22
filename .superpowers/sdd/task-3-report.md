# Task 3 Report: Default Open Graph image + home page cleanup

## What I implemented

1. **Created `app/opengraph-image.tsx`** — a Next.js file-convention OG image
   generator using `ImageResponse` from `next/og`, producing a static
   1200×630 `image/png` at `GET /opengraph-image`.

2. **Modified `app/page.tsx`** — removed the explicit `images` array from the
   `openGraph` block (lines 35-42 in the original) and the `images` line from
   the `twitter` block, exactly as specified in the brief. `openGraph` now
   ends with `siteName`, `twitter` now ends with `description`. Nothing else
   in the file was touched.

3. **Deviation from the brief's verbatim code (see "Issue found and fixed"
   below):** the `Image()` function converts `public/logo.webp` to PNG with
   `sharp` before building the data URI, instead of embedding the WebP bytes
   directly. `sharp` was promoted from an already-installed transitive
   dependency (Next's optional image-optimization lib) to an explicit
   `dependencies` entry in `package.json`, since app code now imports it
   directly. This only updated `package-lock.json`'s metadata for the
   already-resolved `sharp@0.34.5` (no new package installed, no version
   change).

`app/layout.tsx` was not touched.

## Issue found and fixed

The brief's verbatim code (embedding `public/logo.webp` as a
`data:image/webp;base64,...` URI directly in the `<img>` tag) **fails the
production build**:

```
Error occurred prerendering page "/opengraph-image". Read more: https://nextjs.org/docs/messages/prerender-error
TypeError: u2 is not iterable
    at ignore-listed frames
Export encountered an error on /opengraph-image/route: /opengraph-image, exiting the build.
```

I isolated the cause with a binary search:
- A minimal `ImageResponse` with no `<img>` at all -> build succeeds.
- Adding the `<img>` tag back with the WebP data URI -> build fails with the
  same error.
- Converting the same bytes to a PNG data URI via `sharp` (same JSX
  structure, same file, same everything else) -> build succeeds.

Root cause: `next/og`'s `ImageResponse` (backed by `satori`) in this
Next.js 16.2.1 install cannot decode this WebP file's data URI during
static prerendering. The brief's Step 3 explicitly anticipated a build
failure in this exact area ("A build failure here means the ImageResponse
JSX or the logo.webp read is broken — fix before continuing"), so I
resolved it in-place rather than escalating: read `logo.webp` as before,
but transcode to PNG with `sharp` (already present in `node_modules` via
Next's own dependency tree) before constructing the data URI. This is a
minimal, self-contained fix — no other part of the brief's design changed
(same gradient, same layout, same text, same 1200×630 output).

## Verification

```
npm run build
```

Final relevant output:

```
✓ Compiled successfully in 8.1s
  Running TypeScript ...
  Finished TypeScript in 8.7s ...
  Collecting page data using 11 workers ...
  Generating static pages using 11 workers (54/54) in 719ms
  Finalizing page optimization ...

Route (app)
┌ ○ /
├ ○ /_not-found
...
├ ○ /opengraph-image
...
```

`○ /opengraph-image` appears in the static route list — build succeeds with
exit code 0.

Also ran `npx eslint app/opengraph-image.tsx app/page.tsx` — 0 errors. The
one warning on `app/page.tsx` (`'Image' is defined but never used`) is
pre-existing and unrelated to this change (confirmed via `git stash` — it
exists identically before my edits).

## Files changed

- `app/opengraph-image.tsx` (new)
- `app/page.tsx` (removed `images` from `openGraph` and `twitter` metadata blocks)
- `package.json` (added `sharp` to `dependencies`)
- `package-lock.json` (metadata-only update reflecting `sharp` as a direct dependency; no version bump, no new install)

Commit: `59d499b0c5d82dd7871c30fd622260661118cce9` —
"feat(seo): generate real Open Graph image for the homepage"

## Self-review

- Implemented the brief's `app/page.tsx` edit verbatim (byte-for-byte match
  of the intended diff).
- `app/opengraph-image.tsx` matches the brief's design (same layout, colors,
  text, size) except for the WebP->PNG transcoding step needed to make the
  build actually pass — this is a targeted fix to an underlying library
  incompatibility, not a redesign.
- `app/layout.tsx` was not touched (verified via `git status` / diff — only
  the four files above changed).
- Build succeeds and `/opengraph-image` is generated as a static route.
- No unrelated files were staged/committed; the pre-existing unstaged
  changes to `.superpowers/sdd/*` (progress notes, other task briefs/reports)
  were left alone.

## Concerns

- The brief's exact verbatim code (embedding WebP directly) does not work
  in this Next.js/satori version — flagging this prominently since it's a
  deviation from "use it verbatim." The fix required adding a new explicit
  dependency (`sharp`) that wasn't part of the original spec. If this is
  undesirable (e.g. bundle-size concerns for serverless functions, since
  `sharp` is a native binary), an alternative would be to pre-convert
  `logo.webp` to a `logo-og.png` static asset at commit time instead of
  transcoding at request time — happy to switch to that approach if
  preferred, but it deviates further from the brief's "read from disk at
  build time" framing and adds a new binary asset to the repo.
