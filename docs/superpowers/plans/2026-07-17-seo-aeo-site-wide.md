# Site-wide SEO/AEO/SXO extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `/beginners`, `/resources`, and `/temoignage` real metadata and structured data by fixing the root cause on the first two — an unnecessary `'use client'` directive that structurally blocks Next.js `metadata` export and forces full client-side rendering — then backfilling the OG/Twitter gap on `/temoignage`.

**Architecture:** Each page gets a `Metadata` export (title/description/OG/Twitter/canonical) plus page-scoped JSON-LD rendered via `next/script`, following the exact shape already used on `app/deja-clique/page.tsx` (the closest sibling: a single static content page, no client interactivity). `/beginners` and `/resources` additionally drop `'use client'` since grep confirmed zero hooks/handlers/browser APIs in either file — the directive was doing nothing but blocking metadata.

**Tech Stack:** Next.js 16 App Router, TypeScript, `next/script` for JSON-LD, no new dependencies.

## Global Constraints

- Site base URL: `https://anti-pepins.biscuits-ia.com` (no shared constant exists in the codebase — every page defines it locally; follow that convention).
- Root layout (`app/layout.tsx:46-49`) sets `title.template: '%s | Anti-Pépins'`. Any page-level `metadata.title` string gets `| Anti-Pépins` appended automatically — do **not** put "Anti-Pépins" inside the plain `title` field (avoids the doubled `"... — Anti-Pépins | Anti-Pépins"` seen on `/deja-clique` and `/temoignage`, a pre-existing issue on other pages, not this plan's scope to fix elsewhere). `openGraph.title`/`twitter.title` are NOT templated — including "— Anti-Pépins" there is fine and matches existing convention.
- No manual `openGraph.images`/`twitter.images` array unless the route has its own `opengraph-image.tsx` — none of the three pages in this plan get one, so omit `images` entirely and let the root `app/opengraph-image.tsx` fallback apply (same convention as `/deja-clique`).
- JSON-LD rendered via `<Script id="..." type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA) }} />` from `next/script`, one `Script` per schema object — matches `app/deja-clique/page.tsx:207-211`.
- No automated test coverage targets metadata/schema output anywhere in this codebase (confirmed in the prior merged SEO/AEO spec). Verification here is: `npx tsc --noEmit` clean, `npm run build` succeeds, then grep the prerendered static HTML in `.next/server/app/<route>.html` for the expected `<title>` and `"@type"` values — this file is Next's actual static output, so it's a direct check of what ships, not a proxy.

---

### Task 1: `/beginners` — server-render + metadata + HowTo schema

**Files:**
- Modify: `app/beginners/page.tsx`

**Interfaces:**
- Consumes: nothing from other tasks (independent page).
- Produces: nothing consumed by other tasks.

- [ ] **Step 1: Remove `'use client'` and add metadata + schema imports/consts**

Replace lines 1–32 of `app/beginners/page.tsx` (the `'use client'` directive through the end of the import block) with:

```tsx
// app/beginners/page.tsx
// Guide pour les non-technophiles.
// Vocabulaire simple, phrases courtes, peur d'être perdu adressée frontalement.

import type { Metadata } from 'next';
import Script from 'next/script';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CircleHelp,
  Clock,
  Eye,
  Flag,
  Gift,
  KeyRound,
  Lightbulb,
  Lock,
  Mail,
  Megaphone,
  Phone,
  ScanSearch,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { InfoBox, ExampleCard } from '@/components/AccessibilityHelper';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/beginners`;

export const metadata: Metadata = {
  title: 'Guide débutant : reconnaître et signaler une arnaque',
  description:
    "Vous n'êtes pas à l'aise avec l'informatique ? Ce guide simple explique, étape par étape et sans jargon, comment reconnaître une arnaque en ligne et la signaler.",
  openGraph: {
    title: 'Guide débutant : reconnaître et signaler une arnaque — Anti-Pépins',
    description:
      "Étape par étape et sans jargon technique : comment reconnaître une arnaque en ligne et la signaler en toute sécurité.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Guide débutant : reconnaître et signaler une arnaque — Anti-Pépins',
    description:
      "Étape par étape et sans jargon technique : comment reconnaître une arnaque en ligne et la signaler en toute sécurité.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: {
      'fr-FR': PAGE_URL,
      fr: PAGE_URL,
    },
  },
};
```

This is a pure text replacement: the `'use client'` line and its blank line are dropped, the two new imports (`Metadata` type, `Script`) are added before the `lucide-react` import block, and the metadata export block is appended after all imports. Nothing else in the import list changes.

- [ ] **Step 2: Add JSON-LD schema consts right before the default export**

Find `export default function HowToReportPage(): React.JSX.Element {` (originally line 108, now shifted later by the inserted block). Insert immediately before it:

```tsx
const BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Guide débutant', item: PAGE_URL },
  ],
};

const HOWTO_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'Comment reconnaître et signaler une arnaque, étape par étape',
  description:
    "Guide simple pour signaler une arnaque en ligne sans jargon technique, en 4 étapes.",
  step: SIGNAL_STEPS.map((s) => ({
    '@type': 'HowToStep',
    position: Number(s.num),
    name: s.title,
    text: [s.desc, ...s.items].join(' '),
  })),
};

```

This references `SIGNAL_STEPS`, which is already defined earlier in the same file (originally lines 56–94) — no changes needed to that array.

- [ ] **Step 3: Render the two `Script` tags at the top of the component**

Change:

```tsx
export default function HowToReportPage(): React.JSX.Element {
  return (
    <MainLayout>
      <div className="bg-slate-50 py-12">
```

to:

```tsx
export default function HowToReportPage(): React.JSX.Element {
  return (
    <MainLayout>
      <Script
        id="beginners-howto-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOWTO_SCHEMA) }}
      />
      <Script
        id="beginners-breadcrumb-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_SCHEMA) }}
      />
      <div className="bg-slate-50 py-12">
```

The rest of the file (everything from the original `<div className="bg-slate-50 py-12">` onward) is unchanged.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit -p tsconfig.json`
Expected: no output (clean exit).

- [ ] **Step 5: Build and verify the prerendered output**

Run: `npm run build`
Expected: build succeeds, `/beginners` listed as `○ (Static)` in the route table.

Then run:
```bash
grep -o "<title>[^<]*</title>" .next/server/app/beginners.html
grep -o '"@type":"[A-Za-z]*"' .next/server/app/beginners.html | sort | uniq -c
```
Expected:
- Title contains `Guide débutant : reconnaître et signaler une arnaque | Anti-Pépins`
- Type counts now include `HowTo` (×1) and `BreadcrumbList` (×1) in addition to the pre-existing site-wide `Organization`/`WebSite`/`ImageObject`/`PostalAddress` (×1 each, from the root layout).

- [ ] **Step 6: Commit**

```bash
git add app/beginners/page.tsx
git commit -m "feat(seo): server-render /beginners, add metadata and HowTo schema"
```

---

### Task 2: `/resources` — server-render + metadata + CollectionPage schema

**Files:**
- Modify: `app/resources/page.tsx`

**Interfaces:**
- Consumes: nothing from other tasks (independent page).
- Produces: nothing consumed by other tasks.

- [ ] **Step 1: Remove `'use client'` and add metadata + schema imports/consts**

Replace lines 1–29 of `app/resources/page.tsx` (the `'use client'` directive through the end of the import block) with:

```tsx
// app/resources/page.tsx
// Bibliothèque de guides V2. Catégorise les arnaques les plus courantes
// avec un parcours d'urgence en tête.

import type { Metadata } from 'next';
import Script from 'next/script';
import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building2,
  ChevronRight,
  CreditCard,
  FileWarning,
  Heart,
  HeartHandshake,
  Mail,
  Plane,
  ScanSearch,
  Shield,
  ShoppingCart,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { HelpBox } from '@/components/FormComponents';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/resources`;

export const metadata: Metadata = {
  title: 'Ressources & guides anti-arnaque',
  description:
    "Bibliothèque de guides gratuits pour identifier, éviter et signaler les arnaques en ligne : phishing, arnaques sentimentales, faux e-commerce, démarches administratives.",
  openGraph: {
    title: 'Ressources & guides anti-arnaque — Anti-Pépins',
    description:
      "Guides gratuits par type d'arnaque : phishing, arnaques sentimentales, faux e-commerce, démarches administratives. Plus le parcours d'urgence si vous avez déjà cliqué.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ressources & guides anti-arnaque — Anti-Pépins',
    description:
      "Guides gratuits par type d'arnaque : phishing, arnaques sentimentales, faux e-commerce, démarches administratives.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: {
      'fr-FR': PAGE_URL,
      fr: PAGE_URL,
    },
  },
};
```

Only the `'use client'` line/blank line is removed and the `Metadata`/`Script` imports plus the metadata block are added — the rest of the import list and the two component functions (`GuideCard`, `FaqAccordion`) below it are untouched.

- [ ] **Step 2: Add JSON-LD schema consts right before the default export**

Find `export default function ResourcesPage(): React.JSX.Element {` and insert immediately before it:

```tsx
const BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Ressources & guides', item: PAGE_URL },
  ],
};

const COLLECTION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'Ressources & guides — Anti-Pépins',
  description:
    "Bibliothèque de guides gratuits pour identifier, éviter et signaler les arnaques en ligne.",
  url: PAGE_URL,
  hasPart: GUIDE_CATEGORIES.flatMap((cat) =>
    cat.guides.map((g) => ({
      '@type': 'CreativeWork',
      name: g.title,
      description: g.desc,
      url: `${SITE_URL}${g.href}`,
    })),
  ),
};

```

This references `GUIDE_CATEGORIES`, already defined earlier in the same file (originally lines 106–139) — no changes needed to that array.

- [ ] **Step 3: Render the two `Script` tags at the top of the component**

Change:

```tsx
export default function ResourcesPage(): React.JSX.Element {
  return (
    <MainLayout>
      {/* Hero */}
```

to:

```tsx
export default function ResourcesPage(): React.JSX.Element {
  return (
    <MainLayout>
      <Script
        id="resources-collection-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(COLLECTION_SCHEMA) }}
      />
      <Script
        id="resources-breadcrumb-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_SCHEMA) }}
      />
      {/* Hero */}
```

The rest of the file is unchanged.

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit -p tsconfig.json`
Expected: no output (clean exit).

- [ ] **Step 5: Build and verify the prerendered output**

Run: `npm run build`
Expected: build succeeds, `/resources` listed as `○ (Static)` in the route table.

Then run:
```bash
grep -o "<title>[^<]*</title>" .next/server/app/resources.html
grep -o '"@type":"[A-Za-z]*"' .next/server/app/resources.html | sort | uniq -c
```
Expected:
- Title contains `Ressources & guides anti-arnaque | Anti-Pépins`
- Type counts now include `CollectionPage` (×1), `CreativeWork` (×8 — one per guide across the 4 categories × 2 guides each), and `BreadcrumbList` (×1), in addition to the pre-existing site-wide schemas.

- [ ] **Step 6: Commit**

```bash
git add app/resources/page.tsx
git commit -m "feat(seo): server-render /resources, add metadata and CollectionPage schema"
```

---

### Task 3: `/temoignage` — OG/Twitter metadata backfill

**Files:**
- Modify: `app/temoignage/page.tsx:7-12`

**Interfaces:**
- Consumes: nothing from other tasks (independent page).
- Produces: nothing consumed by other tasks.

- [ ] **Step 1: Add `openGraph`/`twitter` to the existing metadata export**

Change:

```tsx
export const metadata: Metadata = {
  title: 'Témoignages — Anti-Pépins',
  description:
    "Découvrez les témoignages de personnes qui ont été confrontées à des arnaques en ligne et qui ont choisi de partager leur expérience.",
  alternates: { canonical: '/temoignage' },
};
```

to:

```tsx
export const metadata: Metadata = {
  title: 'Témoignages — Anti-Pépins',
  description:
    "Découvrez les témoignages de personnes qui ont été confrontées à des arnaques en ligne et qui ont choisi de partager leur expérience.",
  openGraph: {
    title: 'Témoignages — Anti-Pépins',
    description:
      "Des personnes racontent comment elles ont été confrontées à une arnaque en ligne, et ce qu'elles ont fait pour y faire face.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/temoignage',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Témoignages — Anti-Pépins',
    description:
      "Des personnes racontent comment elles ont été confrontées à une arnaque en ligne, et ce qu'elles ont fait pour y faire face.",
  },
  alternates: { canonical: '/temoignage' },
};
```

Existing `title`, `description`, and `alternates.canonical` are untouched — this is an additive change.

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit -p tsconfig.json`
Expected: no output (clean exit).

- [ ] **Step 3: Build and verify the prerendered output**

Run: `npm run build`
Expected: build succeeds, `/temoignage` listed as `○ (Static)` in the route table.

Then run:
```bash
grep -o 'property="og:title"[^/]*' .next/server/app/temoignage.html
grep -o 'name="twitter:card"[^/]*' .next/server/app/temoignage.html
```
Expected: both `og:title` and `twitter:card` meta tags are present in the output (they are absent before this change — confirm by checking the same command on the pre-change file if in doubt).

- [ ] **Step 4: Commit**

```bash
git add app/temoignage/page.tsx
git commit -m "fix(seo): add OG/Twitter metadata to /temoignage"
```

---

### Task 4: Final verification

**Files:** none (verification only).

**Interfaces:** none.

- [ ] **Step 1: Full test suite**

Run: `npm test -- --silent`
Expected: same baseline as before this plan — 103/103 real tests pass; the two `mobile/` suite failures (`expo-modules-core` missing `CallScreening` export) and the global coverage-threshold failure are pre-existing and unrelated (confirmed in `.superpowers/sdd/progress.md` baseline and re-confirmed during Phase A of this SEO work).

- [ ] **Step 2: Full production build**

Run: `npm run build`
Expected: succeeds, `/beginners`, `/resources`, `/temoignage` all show as `○ (Static)`.

- [ ] **Step 3: Confirm no regressions on the two converted pages**

Visually diff is not automated — open `.next/server/app/beginners.html` and `.next/server/app/resources.html` and confirm the visible content (headings, guide cards, FAQ items) matches what was in the pre-change client-rendered version. Since removing `'use client'` only changes *where* the JSX renders (server vs. client), not the JSX itself, the markup should be identical modulo the added `<script type="application/ld+json">` tags and updated `<title>`/`<meta>` tags.
