# 🔍 Audit complet — Anti-Pépins

> Date : 2026-07-13 · Stack : Next.js 16.2.1 · React 19 · Supabase · Tailwind 4 · Upstash
> Périmètre : ~82 fichiers TS/TSX (~26 000 lignes), 25 pages, 21 routes API.
> Suivi : cocher les cases au fur et à mesure. Priorités : 🔴 critique · 🟠 important · 🟡 recommandé · 🟢 mineur.

---

## 1. 🔐 Sécurité

### 🔴 Critique

- [ ] **`.env.local` commité dans git avec secrets réels** (présent dans HEAD malgré `.gitignore`). Contient : `MISTRAL_API_KEY`, `EMAIL_PASS` (SMTP OVH), `gouve_api_key`, `TURNSTILE_SECRET_KEY`, IDs Cloudflare.
  **Actions obligatoires, dans cet ordre :**
  1. [ ] Révoquer/régénérer TOUTES les clés exposées (Mistral, SMTP, Turnstile, data.gouv, Cloudflare) — **action manuelle requise**
  2. [x] `git rm --cached .env.local` ✅ fait le 2026-07-13 (le fichier reste sur disque, plus suivi par git)
  3. [ ] Purger l'historique (`git filter-repo` ou BFG) puis force-push — **action manuelle requise**
  4. [x] `.gitignore` couvre `.env*.local` (déjà le cas)
- [x] **HSTS cassé** : `next.config.ts` déclarait le header `"Strict-Transport-Header"` au lieu de `Strict-Transport-Security` → HSTS jamais émis. ✅ Corrigé le 2026-07-13.

### 🟠 Important

- [ ] **CSP affaiblie** : `script-src` contient `'unsafe-inline'` **et** `'unsafe-eval'` (`next.config.ts:18-19`). Objectif : supprimer `unsafe-eval`, remplacer `unsafe-inline` par nonces/hashes (les JSON-LD inline sont les principaux bloquants).
- [x] **`/api/admin/**` non couvert par `proxy.ts`** — ✅ Corrigé le 2026-07-13 : `/api/admin/:path*` ajouté au matcher ; les routes API renvoient 401 JSON (pas de redirection login).
- [ ] **Bypass Turnstile localhost** via token magique `'localhost-development-token'` (`lib/turnstile.ts:41-45`). Vérifier qu'il est bien inerte en production (gated sur NODE_ENV/host).

### 🟡 Recommandé

- [ ] Unifier la validation sur **Zod partout** : seuls `temoignage`, `quiz` et `ai.ts` l'utilisent. `contact`, `report`, `volunteer`, `newsletter` = validateurs maison ; `analyze` = type guards manuels.
- [ ] `app/api/quiz/route.ts:84` : `.parse` (throw) au lieu de `.safeParse` → erreur Zod avalée par le catch générique (réponse 500 au lieu de 400 détaillé).
- [ ] Non-null assertions sur env (`lib/supabase/auth.ts:13-14,71-72`) : remplacer par une validation d'env au démarrage.

### ✅ Points sains

- Service role key jamais exposée côté client (aucun `NEXT_PUBLIC_` détourné, placeholder dans `.env.local`).
- Rate limiting Upstash sur les 21 routes, fail-closed en prod.
- Turnstile sur contact/temoignage/report/analyze. BotID via proxy. Protection ReDoS dans l'analyzer.
- Headers présents : `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` (DENY sur /admin).

---

## 2. 🚀 Performance & Optimisation

### 🟠 Important

- [x] **Dépendances mortes désinstallées** — ✅ 2026-07-13 : `styled-components`, stack Sanity complète, `@portabletext/react` supprimés (**1198 packages retirés de node_modules**). `remotePatterns cdn.sanity.io` retiré de `next.config.ts`.
- [x] **`getPreviousVerificationCount` inefficace** — ✅ 2026-07-13 : `{ count: 'exact', head: true }` + lecture de `count` (plus de rapatriement de lignes).
- [x] **`handleReport`** — ✅ 2026-07-13 : nouvelle fonction `getHistoryById()` (requête ciblée Supabase + cache mémoire) remplace `getHistory(100)` + `.find()`.
- [ ] **Awaits séquentiels dans `analyze` POST** (`:717-785`) : `analyze()` → count → enrich → saveToHistory → analyzeContextLinks → saveToHistory. Paralléliser ce qui est indépendant (`Promise.all`).
- [x] **`components/chat.tsx` / framer-motion** — ✅ 2026-07-13 : `ChatWidget` chargé via `next/dynamic` (`ssr: false`) dans `components/layout.tsx` → framer-motion sorti du bundle initial.

### 🟡 Recommandé

- [ ] **37/82 fichiers en `"use client"`**, dont des pages purement statiques : `app/resources/page.tsx` (261 l.), `app/beginners/page.tsx` (éditorial), `TestimonialsList.tsx` (données statiques du parent). Convertir en server components → moins de JS client.
- [x] **`loading.tsx`** — ✅ 2026-07-13 : ajoutés sur `analyze`, `quiz`, `admin`. (Directives de cache/streaming : toujours à évaluer au cas par cas.)
- [ ] **Aucun dynamic import** dans tout le projet. Candidats : chat widget, `AnalyzeClient` (3 059 lignes), admin.
- [ ] **Découper les fichiers géants** : `AnalyzeClient.tsx` 3 059 l., `admin/page.tsx` 1 345 l., `api/analyze/route.ts` 1 079 l.
- [x] Preconnect `fonts.gstatic.com` inutile — ✅ 2026-07-13 : link supprimé de `app/layout.tsx`. (Entrée `font-src` CSP à nettoyer avec le chantier CSP.)
- [ ] Ajouter `experimental.optimizePackageImports` pour les libs UI si pertinent ; `poweredByHeader: false`.

### ✅ Points sains

- `next/font` (Space Grotesk + DM Sans, swap, preload, subsets latin) — pas de requête Google Fonts runtime.
- Images : `next/image` partout sauf 1 `<img>` justifié (aperçu base64 upload). `public/` léger (logo.webp 16 Ko + SVG).
- `runtime = 'edge'` sur les routes publiques (mais voir §4 incohérence database).
- Imports nommés (pas de barrel-import de libs entières). Source maps prod désactivées.

---

## 3. 🔎 SEO

### 🟠 Important

- [x] **`app/sitemap.ts` désynchronisé des routes réelles** — ✅ Corrigé le 2026-07-13 : 17 routes réelles (URLs fantômes `/signalement`, `/a-propos`, `/politique-confidentialite` remplacées par `/report`, `/about`, `/politique-cookies`, `/rgpd` ; 10 pages manquantes ajoutées ; bloc `robotsTxt` mort supprimé).
- [x] **Assets référencés mais absents de `public/`** — ✅ 2026-07-13 : références cassées supprimées/remplacées. OG/Twitter pointent `/logo.webp` (512×512, card `summary`) en attendant une vraie og-image ; refs `/icon.svg`, `/apple-touch-icon.png`, `/favicon-32x32.png`, `/screenshot1.webp` retirées.
  - [ ] Reste : créer une vraie `og-image.png` 1200×630 + icônes PWA (192/512) et rétablir les références.
- [x] **`robots.ts` référence `/api/sitemap-images`** — ✅ 2026-07-13 : référence supprimée.
- [x] **Canonical manquant sur ~12 pages** — ✅ 2026-07-13 : ajouté sur `accessibilite`, `cgu`, `contact`, `mentions-legales`, `politique-cookies`, `rgpd`, `support`, `temoignage`, `quiz`, `quiz/results` (+ `noindex`), `beginners`, `resources` (via nouveau `app/resources/layout.tsx`).
- [x] **`generateMetadata` sur `quiz/[id]`** — ✅ 2026-07-13 : nouveau `app/quiz/[id]/layout.tsx` (titre, description, canonical dynamique). Admin/* et dashboards volontairement sans metadata (non indexés).

### 🟡 Recommandé

- [x] **Incohérences JSON-LD** — ✅ 2026-07-13 : `sameAs` unifié (`twitter.com/antipepins`, `github.com/AlexisTak/Anti-pepins`) ; SearchAction vers `/recherche` (inexistante) supprimée.
- [ ] OG images de `about`/`support` annoncent encore de fausses dimensions — à corriger avec la vraie OG image 1200×630. (`contact` corrigé : domaine erroné `anti-pepins.fr` remplacé + dimensions réelles.)
- [x] Token Bing placeholder — ✅ 2026-07-13 : retiré.
- [x] Typo description racine `"Escroqueriesen ligne"` — ✅ 2026-07-13 : corrigée.
- [ ] Manifest : mêmes 16 Ko `logo.webp` déclaré en 192 **et** 512. Générer de vraies icônes PWA. (Screenshot fantôme retiré du manifest ✅.)

### ✅ Points sains

- Metadata racine très complète (metadataBase, template, OG, twitter, robots, verification Google).
- 17 pages avec `export const metadata`. `lang="fr"` correct. JSON-LD Organization + WebSite présents.
- `robots.ts` bloque admin/api + bots IA.

---

## 4. 🧩 Architecture & fiabilité

### 🔴 Critique

- [x] **État in-memory sur runtime Edge** — ✅ 2026-07-13 : `reportedScams` persisté dans la nouvelle table Supabase `reported_scams` (insert + lecture, fallback mémoire) ; `getDatabaseStats()` calcule désormais les compteurs côté DB (`count head:true` en `Promise.all`).
  - [ ] **Reste : appliquer la migration** `supabase/migrations/20260713000000_create_reported_scams.sql` dans Supabase (SQL Editor ou `supabase db push`), puis `npm run types:supabase` pour resynchroniser les types (ajoutés manuellement en attendant).

### 🟠 Important

- [ ] **Zéro test** malgré Jest configuré avec seuils de coverage (branches 45 / lines 60). `npm test` échoue (aucun fichier). Priorité : `lib/analyzer/**` (cœur métier, pur, facile à tester) et `lib/ratelimit/**` — ce que `jest.config.ts` cible déjà.
- [x] **Aucun `error.tsx` par segment** — ✅ 2026-07-13 : `app/error.tsx` ajouté (boundary racine avec bouton réessayer + retour accueil).

### 🟡 Recommandé

- [x] **Fichiers/artefacts sortis de git** — ✅ 2026-07-13 : `coverage/`, `out/`, `lighthouse-report.html`, scripts de démo et `.env.local` untrackés (`git rm --cached`, fichiers conservés sur disque) ; `.gitignore` complété.
- [x] **Code mort supprimé** — ✅ 2026-07-13 : `lib/ratelimit/ratelimit.ts` et `lib/seo.utils.ts` supprimés (0 import vérifié).
- [ ] **`lib/chat-session.ts`** : pire fichier en `any` (10 occurrences). Typer avec les types Supabase générés.
- [x] **Script `lint` cassé** (`next lint` supprimé dans Next 16) — ✅ 2026-07-13 : remplacé par `eslint .` + `coverage/` ajouté aux ignores eslint.
- [ ] **38 erreurs ESLint préexistantes** révélées par le script réparé : `react/no-unescaped-entities` (about, admin…), `react-hooks/set-state-in-effect` (admin, CookieBanner, useQuiz), 10 `no-explicit-any` dans `chat-session.ts`. À traiter par lots.
- [ ] Décider du sort des `.md` supprimés en working tree (`AMELIORATIONS.md`, `AUDIT_DETECTION.md`, `CHANGES_CAPTCHA_LOCALHOST.md`, `CONTRIBUTING.md`, `IA_AMELIORATIONS.md`) : commit de la suppression ou restauration.
- [ ] CLAUDE.md mentionne un blog Sanity (`/blog`) qui n'existe pas dans le code — mettre à jour la doc.

### ✅ Points sains

- `strict: true` TypeScript, `any` rare hors chat-session.
- Analyzer modulaire propre (analyseurs par type, scoring, sanitize, ReDoS-safe).
- blacklist/whitelist/history correctement hybrides mémoire+Supabase (rechargées au cold start).
- Aucun TODO/FIXME ni console.log parasite dans le code source (hors script d'init).

---

## 5. 📋 Plan d'action suggéré (ordre)

| # | Action | Priorité | Statut |
|---|--------|----------|--------|
| 1 | Révoquer les clés + purger `.env.local` de l'historique git | 🔴 | ⚠️ untracké ✅ — **révocation clés + purge historique = action manuelle restante** |
| 2 | Corriger `Strict-Transport-Security` (typo header) | 🔴 | ✅ fait |
| 3 | Persister `reportedScams`/stats dans Supabase | 🔴 | ✅ code fait — **migration SQL à appliquer** |
| 4 | Corriger `sitemap.ts` (URLs réelles + pages manquantes) | 🟠 | ✅ fait |
| 5 | Créer og-image.png 1200×630 + icônes PWA | 🟠 | ⏳ refs cassées corrigées (fallback logo.webp) — vraie image à créer |
| 6 | Désinstaller deps mortes (Sanity, styled-components, portabletext) | 🟠 | ✅ fait (−1198 packages) |
| 7 | Ajouter `/api/admin/:path*` au matcher proxy | 🟠 | ✅ fait (401 JSON sur API) |
| 8 | Fix `getPreviousVerificationCount` + handleReport ciblé | 🟠 | ✅ fait |
| 9 | Dynamic import du chat widget (framer-motion) | 🟠 | ✅ fait |
| 10 | Canonical + metadata pages manquantes, `generateMetadata` quiz/[id] | 🟠 | ✅ fait |
| 11 | Premiers tests `lib/analyzer` | 🟠 | ⬜ à faire |
| 12 | Nettoyer git (coverage/, out/, lighthouse-report, scripts démo) | 🟡 | ✅ fait |
| 13 | Pages statiques → server components | 🟡 | ⬜ à faire |
| 14 | Durcir CSP (retirer unsafe-eval, nonces) | 🟡 | ⬜ à faire |
| 15 | Zod partout | 🟡 | ⬜ à faire (error/loading ✅) |
| 16 | Paralléliser les awaits séquentiels de `analyze` POST | 🟡 | ⬜ à faire |

---

*Audit généré le 2026-07-13. Mettre à jour ce fichier en cochant les cases et en datant les corrections.*
