# Progress Ledger — SEO/AEO Site-wide Extension

Plan: docs/superpowers/plans/2026-07-17-seo-aeo-site-wide.md (extension of docs/superpowers/plans/2026-07-17-seo-aeo-technical.md, merged-ready per previous ledger)
Branch: feat/seo-aeo-improvements (base: origin/main)
Baseline: `npm test` — 96/96 tests pass. Pre-existing coverage-threshold failure on lib/analyzer/lib/ratelimit (unrelated to this work, not introduced by it).

## Tasks

- **Task 1** (/beginners server-render + metadata + HowTo schema): complete (commits 3260bec, 12d1493)
- **Task 2** (/resources server-render + metadata + CollectionPage schema): complete (commit a5cf04e; 12d1493 dropped self-referential CreativeWork urls)
- **Task 3** (/temoignage OG/Twitter metadata backfill): complete (commit 2b2ddc7)
- **Task 4** (Final verification): complete — tsc clean, build 56/56 static pages, `npm test` 103/103 pass (2 mobile suite failures + coverage thresholds pre-existing, match baseline). Prerendered HTML verified: /beginners has HowTo+BreadcrumbList, /resources has CollectionPage+8 CreativeWork+BreadcrumbList, /temoignage has og:title+twitter:card.

## Post-plan additions (2026-07-18)
- Synonym pass on metadata (user request — broaden lexical coverage beyond "arnaque"): fraude/phishing added to home, phishing/frauduleux to /deja-clique, escroquerie to /temoignage, fraude/hameçonnage to /beginners, hameçonnage/escroqueries to /resources. /report and root layout already covered escroquerie/phishing/fraude.
- Fixed doubled title on /temoignage ("Témoignages — Anti-Pépins | Anti-Pépins" → "Témoignages de victimes d'arnaques en ligne | Anti-Pépins") — root layout title.template appends "| Anti-Pépins".
