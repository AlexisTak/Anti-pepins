# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # start dev server (Next.js)
npm run build      # production build
npm run lint       # ESLint
npm test           # Jest
npm run types:supabase  # regenerate types/supabase.ts from Supabase schema
```

## Git Workflow

**Une branche par fonctionnalité** — Chaque nouvelle feature doit être développée dans sa propre branche :

```bash
git checkout main
git checkout -b feat/<nom-de-la-feature>
# ... développement, commits atomiques ...
git push -u origin feat/<nom-de-la-feature>
```

Conventions de nommage :
- `feat/<description>` — nouvelle fonctionnalité
- `fix/<description>` — correction de bug
- `docs/<description>` — documentation
- `refactor/<description>` — refactorisation sans changement fonctionnel

Toujours créer la branche depuis `main` (ou la branche de développement désignée).

Tests live in `lib/analyzer/__tests__/`, `lib/__tests__/` and `app/api/**/__tests__/`. `evaluation.test.ts` scores the analyzer against a labelled corpus (`fixtures/corpus.ts`) and fails if precision or recall regress — run it after any change to scoring, regexes or keywords.

## Required environment variables

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
UPSTASH_REDIS_REST_URL     # optional — rate limiting est désactivé si absent
UPSTASH_REDIS_REST_TOKEN    # optional — rate limiting est désactivé si absent
MISTRAL_API_KEY          # optional — enables AI analysis in lib/analyzer/ai.ts
```

## Architecture overview

**Stack:** Next.js 16 App Router · React 19 · TypeScript · Supabase · Tailwind 4 · Upstash Redis

### Public surface

The site is an anti-scam platform. Key user flows:

- `/analyze` — paste a URL, email, phone, or message to check for scams
- `/report` — submit a scam report (saved to Supabase `reports` table)
- `/temoignage` — submit a testimonial (saved to `temoignages`, requires moderation)
- `/contact` — contact form (saved to `contacts`)
- Help widget (`components/help-widget.tsx`) — floating button on all pages that directs victims to specialist associations. The platform does **not** handle individual cases.

### Admin panel (`/admin`)

Protected server-side by `proxy.ts` — requires a Supabase user with `profiles.role === 'admin'`. Sections: reports (with a **Confirm** action that blacklists the entities cited in a report), lists (blacklist/whitelist management), contacts, newsletter, testimonials, analysis history. Separate pages: `/admin/stats`, `/admin/quiz`.

**Session liveness** (`lib/admin-session.ts`): the admin session dies when the last admin tab closes. An open tab heartbeats every 20s (`hooks/useAdminSessionHeartbeat.ts`, mounted by `app/admin/layout.tsx`); `proxy.ts` revokes any session whose heartbeat has stopped.

Built on liveness rather than `beforeunload` on purpose — the browser cannot distinguish a tab close from a reload, so signing out on that event would log the admin out on every refresh.

⚠️ **Requires `UPSTASH_REDIS_REST_URL` / `_TOKEN`.** Without them the mechanism is inert and the session survives tab closure (logged as an error in production).

There is no volunteer role or dashboard — moderation is done by admins.

### Analyzer (`lib/analyzer/`)

Self-contained analysis engine. Entry point: `lib/analyzer/index.ts`. Internally:

- **Regex rules** per type (`url.ts`, `email.ts`, `phone.ts`, `message.ts`)
- **Scoring** combines regex + optional Mistral AI results (`ai.ts`)
- **Lists** (`database.ts`) — blacklist/whitelist, backed by Supabase, cached in memory per cold start (`loadListsFromSupabase()`)
- **Entity extraction** (`extract.ts`) — pulls URLs/emails/phones out of a message so the URL pipeline sees them too
- **Threat intel** (`threat-intel.ts`) — Safe Browsing, domain age via RDAP, shortener resolution. Disabled under test.
- **Feedback loop** (`feedback.ts`) — confirmed reports feed the blacklist; URLs corroborated by 3 independent reports are blacklisted automatically. Emails/phones never are — a victim's own contact details appear in her own account of the scam.

Exposed via `POST /api/analyze` (public) with admin-gated actions (`manage-list`, `import`, and most GET actions).

### Rate limiting

**Il n'y en a plus.** `lib/ratelimit/` et `@upstash/ratelimit` ont été retirés du projet : un token Upstash invalide faisait échouer `checkRateLimit`, qui était fail-closed en production, ce qui renvoyait 429 sur toutes les routes — panel admin et formulaires publics compris.

Ce qui borne encore l'usage :

- **Turnstile** sur `/api/analyze` (actions `analyze` et `report`), `/api/contact`, `/api/newsletter`, `/api/temoignage`
- **Quota cumulé par clé API** sur `/api/sdk/v1/analyze` (`incrementUsageAndCheckQuota`, en base Supabase). Le plafond par minute (`api_keys.rate_limit`) n'est plus appliqué.
- **Rôle admin** via `guardAdminRoute` (`lib/admin-route-guard.ts`) sur les routes `/api/admin` et les actions admin de `/api/analyze`
- **Limiteur en mémoire** (`lib/rate-limit.ts`, `checkRateLimit`) sur `/api/sdk/request` uniquement (10 req/min/IP) — indépendant d'Upstash, ne fail-close pas. Ne protège qu'une seule instance serverless à la fois, donc pas de garantie globale.

`getClientIp` vit désormais dans `lib/client-ip.ts` — utilisé par le journal d'audit admin et la vérification Turnstile.

⚠️ Hors `/api/sdk/request`, aucune route n'est plafonnée en nombre d'appels. Les formulaires sans Turnstile et les routes admin reposent uniquement sur le captcha ou l'authentification.

`UPSTASH_REDIS_REST_URL` / `_TOKEN` restent utilisés par `lib/admin-session.ts` (vivacité de session admin), qui échoue en mode ouvert si Redis est indisponible.

### Supabase clients

| File                     | Key used       | Purpose                                  |
| ------------------------ | -------------- | ---------------------------------------- |
| `lib/supabase/server.ts` | service role   | Server-side DB writes (singleton)        |
| `app/admin/server.ts`    | anon + cookies | SSR auth session for admin pages         |
| `lib/supabase/auth.ts`   | anon + cookies | `isAdminRequest()` helper for API routes |

### Validation pattern

API routes follow this order: rate limit → Content-Type check → parse body → validate (Zod or custom) → DB insert. Input sanitization strips HTML tags and control characters before storage.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
