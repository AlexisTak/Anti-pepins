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

Mobile (Expo SDK 57):

```bash
cd mobile
npm install
npx expo start              # dev with Expo Go
npx expo run:android        # custom dev client (Android)
npx expo run:ios            # custom dev client (iOS, macOS only)
eas build --profile development  # EAS Build (requires EAS projectId)
```

Tests live in `lib/analyzer/__tests__/` and `app/api/mobile/v1/**/__tests__/`. `evaluation.test.ts` scores the analyzer against a labelled corpus (`fixtures/corpus.ts`) and fails if precision or recall regress — run it after any change to scoring, regexes or keywords.

## Required environment variables

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
UPSTASH_REDIS_REST_URL     # optional — rate limiting est désactivé si absent
UPSTASH_REDIS_REST_TOKEN    # optional — rate limiting est désactivé si absent
MISTRAL_API_KEY          # optional — enables AI analysis in lib/analyzer/ai.ts
MOBILE_APP_KEY           # optional — shared key required from the mobile app (x-app-key header); check skipped if unset
```

## Architecture overview

**Stack:** Next.js 16 App Router · React 19 · TypeScript · Supabase · Tailwind 4 · Upstash Redis

### Mobile API (`/api/mobile/v1/`) et app (`mobile/`)

`mobile/` est une app Expo (React Native, SDK 57) — exclue du tsconfig racine,
elle a son propre `package.json`/`tsconfig.json`. Voir `mobile/README.md` et
`PLAN_APP_MOBILE.md`.

Le code partagé vit dans `packages/shared/` (types + schémas Zod) et est consommé
par l'app mobile et les routes `/api/mobile/v1/` via l'alias `@anti-pepins/shared`.

**Endpoints :**
| Méthode | Route | Usage |
| --- | --- | --- |
| POST | `/api/mobile/v1/analyze` | Analyse (URL, message, email, phone) |
| POST | `/api/mobile/v1/report` | Signalement |
| POST | `/api/mobile/v1/push-token` | Register/unregister token push (opt-in) |
| GET | `/api/mobile/v1/blacklist/phones` | Sync blacklist phones (E.164 + ETag) |
| GET | `/api/mobile/v1/config` | `minAppVersion` + feature flags |

**Sécurité :** `x-app-key` (comparé à `MOBILE_APP_KEY`) + `x-device-id` (UUID v4)
comme clé de rate limiting. Voir `lib/mobile/device.ts`.

### Public surface

The site is an anti-scam platform. Key user flows:

- `/analyze` — paste a URL, email, phone, or message to check for scams
- `/report` — submit a scam report (saved to Supabase `reports` table)
- `/temoignage` — submit a testimonial (saved to `temoignages`, requires moderation)
- `/contact` — contact form (saved to `contacts`)
- Help widget (`components/help-widget.tsx`) — floating button on all pages that directs victims to specialist associations. The platform does **not** handle individual cases.

### Mobile API (`/api/mobile/v1/`) and app (`mobile/`)

`mobile/` is a separate Expo (React Native, SDK 57) app — excluded from the root tsconfig, it has its own `package.json`/`tsconfig.json`. See `mobile/README.md` and `PLAN_APP_MOBILE.md`.

Shared code lives in `packages/shared/` (types + Zod schemas) and is consumed by both the mobile app and the `/api/mobile/v1/` routes via the `@anti-pepins/shared` alias (TypeScript path mapping + webpack alias in `next.config.ts`).

Mobile routes are versioned under `app/api/mobile/v1/` because store releases can't hotfix a broken contract. They replace Turnstile (web-only widget) with:

- `x-app-key` header checked against `MOBILE_APP_KEY` env var (skipped if unset — dev mode)
- `x-device-id` (UUID v4) as the rate-limit key — mobile IPs are CGNAT-shared, so limiting by IP alone would mass-false-positive. IP limits remain as a coarse backstop. Helpers in `lib/mobile/device.ts`.

Endpoints: `analyze` (POST), `report` (POST), `blacklist/phones` (GET — E.164 sorted + ETag, designed for the iOS Call Directory constraint that lists must be pre-synced and numerically ordered), `config` (GET — minAppVersion kill-switch + feature flags).

The mobile app uses a **custom development client** (`expo-dev-client`) and EAS Build (see `mobile/eas.json`). Native features planned in later phases (CallKit/SMS extensions, share extension) cannot run in Expo Go.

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

`lib/ratelimit/index.ts` — async `checkRateLimit(key, { max, windowMs })` backed by Upstash sliding window. All API routes use this. The old `lib/ratelimit/ratelimit.ts` (exports `contactRatelimit`) is a legacy file kept for reference.

⚠️ **Temporairement permissif** : si `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` ne sont pas renseignés, le rate limiting est désactivé avec un avertissement dans les logs. Cela permet au site de fonctionner le temps de provisionner Upstash. Une fois les variables ajoutées, la protection se réactive automatiquement. En production, si Redis devient indisponible après initialisation, le comportement reste fail-closed.

### Supabase clients

| File                     | Key used       | Purpose                                  |
| ------------------------ | -------------- | ---------------------------------------- |
| `lib/supabase/server.ts` | service role   | Server-side DB writes (singleton)        |
| `app/admin/server.ts`    | anon + cookies | SSR auth session for admin pages         |
| `lib/supabase/auth.ts`   | anon + cookies | `isAdminRequest()` helper for API routes |

### Validation pattern

API routes follow this order: rate limit → Content-Type check → parse body → validate (Zod or custom) → DB insert. Input sanitization strips HTML tags and control characters before storage.
