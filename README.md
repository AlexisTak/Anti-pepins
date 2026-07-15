# Anti-Pépins — Collectif contre les Escroqueries

[![Next.js](https://img.shields.io/badge/Next.js-16.x-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.x-blue)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-06B6D4)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E)](https://supabase.com/)
[![Sanity](https://img.shields.io/badge/Sanity-CMS-F03E2F)](https://www.sanity.io/)
[![Expo](https://img.shields.io/badge/Expo-SDK_57-000.svg)](https://expo.dev/)
[![License](https://img.shields.io/badge/License-AGPL%20v3-blue)](LICENSE)

**Anti-Pépins** est un collectif citoyen dédié à la lutte contre les escroqueries en ligne. La plateforme permet d'analyser des URLs, e-mails, numéros de téléphone et messages suspects, de signaler des escroqueries, et de partager des témoignages pour protéger la communauté.

Une application mobile companion (iOS/Android) est disponible pour tester en amont les appels et SMS frauduleux.

---

## Fonctionnalités

### Site Web

| Page | Description |
|---|---|
| `/analyze` | Analyse d'URL, e-mail, téléphone ou message via regex + IA |
| `/report` | Signalement d'une escroquerie (sauvegardé en base) |
| `/temoignage` | Dépôt d'un témoignage (modéré avant publication) |
| `/contact` | Formulaire de contact |
| `/blog` | Articles éducatifs via Sanity CMS |
| `/quiz` | Quiz éducatif sur les arnaques |
| `/beginners` | Guide pour les débutants |
| Help widget | Widget flottant sur toutes les pages, redirige vers des associations spécialisées |

### Application Mobile

| Fonctionnalité | Description |
|---|---|
| **Analyser** | Analyse de liens, SMS, e-mails, numéros via l'API (`POST /api/mobile/v1/analyze`) |
| **Scanner** | QR code → extraction URL → analyse automatique |
| **Partager** | Depuis n'importe quelle app (SMS, navigateur, mail) → analyse automatique (< 5 s) |
| **Signaler** | Remonter une arnaque confirmée à la communauté (`POST /api/mobile/v1/report`) |
| **Alertes push** | Opt-in explicite — notifications lors des vagues d'arnaques |
| **Historique local** | Les analyses restent sur l'appareil (AsyncStorage) |
| **Protection appels (Android)** | Blocage natif des appels de démarchage (préfixes ARCEP) et numéros signalés via `CallScreeningService` |

**Mobile README :** [`mobile/README.md`](mobile/README.md)

---

## Stack technique

| Catégorie | Technologies |
|---|---|
| **Web** | Next.js 16 App Router, React 19, TypeScript 5 |
| **Style** | Tailwind CSS 4 |
| **Base de données** | Supabase (PostgreSQL + Realtime) |
| **CMS** | Sanity.io (blog `/blog`) |
| **Rate limiting** | Upstash Redis (sliding window) |
| **Analyse IA** | Mistral AI (optionnel, fallback heuristique) |
| **Mobile** | Expo SDK 57, React Native 0.86 |
| **Tests** | Jest (web + mobile) |
| **Qualité code** | ESLint, Prettier, Husky |
| **Analytics** | Vercel Analytics |

---

## Installation

### Prérequis

- Node.js 20+
- npm 10+
- Compte [Supabase](https://supabase.com) (obligatoire)
- Compte [Upstash](https://upstash.com) (optionnel — rate limiting)
- Clé [Mistral AI](https://console.mistral.ai) (optionnel — analyse IA)
- Compte [Sanity](https://www.sanity.io) (optionnel — blog)
- **Mobile (optionnel)** : EAS CLI, compte Expo, Android Studio / Xcode

### Démarrage rapide (Web)

```bash
git clone https://github.com/Biscuits-Dev/Anti-pepins.git
cd Anti-pepins
npm install
cp .env.example .env.local   # puis remplir les variables (voir ci-dessous)
npm run dev                   # http://localhost:3000
```

### Démarrage rapide (Mobile)

```bash
cd mobile
npm install
npx expo start                # Démarre le dev server Expo
```

Scanner le QR code avec Expo Go (Android/iOS) ou lancer sur émulateur :
```bash
npm run android               # Android
npm run ios                   # iOS (macOS requis)
```

**En développement local** : lancez le backend (`npm run dev` à la racine), puis dans l'app mobile → Réglages → URL de l'API → `http://<IP-de-votre-machine>:3000` (pas `localhost`, le téléphone/émulateur ne le résout pas vers votre machine).

---

## Variables d'environnement

### Web

| Variable | Obligatoire | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Oui | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Oui | Clé anonyme (côté client) |
| `SUPABASE_SERVICE_ROLE_KEY` | Oui | Clé service role — **jamais exposée côté client** |
| `UPSTASH_REDIS_REST_URL` | Non | Rate limiting distribué (désactivé si absent) |
| `UPSTASH_REDIS_REST_TOKEN` | Non | Rate limiting distribué |
| `MISTRAL_API_KEY` | Non | Analyse IA (fallback heuristique si absent) |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | Non | Blog (section `/blog` désactivée si absent) |
| `NEXT_PUBLIC_SANITY_DATASET` | Non | Dataset Sanity — généralement `production` |

### Mobile

| Variable | Obligatoire | Description |
|---|---|---|
| `MOBILE_APP_KEY` | Non | Clé partagée pour l'API mobile (`x-app-key` header) — désactivé si absent (mode dev) |

Configurer `MOBILE_APP_KEY` dans `.env.local` (racine) et dans `mobile/app.json` → `extra.appKey` (même valeur).

---

## Scripts

### Web (racine)

| Commande | Description |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run start` | Serveur de production |
| `npm run lint` | Vérification ESLint |
| `npm test` | Tests Jest |
| `npm run types:supabase` | Régénère `types/supabase.ts` depuis le schéma Supabase |

### Mobile (`mobile/`)

| Commande | Description |
|---|---|
| `npm start` / `npx expo start` | Démarre le dev server Expo |
| `npm run android` | Lance sur Android (device ou émulateur) |
| `npm run ios` | Lance sur iOS (simulator ou device, macOS requis) |
| `npm run web` | Lance sur le web (expo-web) |
| `npm test` | Tests Jest |

### Builds mobiles avec EAS

```bash
cd mobile
eas login
eas build --profile development --platform android   # dev client
eas build --profile production --platform android    # production
```

Voir [`mobile/README.md`](mobile/README.md) pour le guide complet.

---

## Architecture

```
.
├── app/
│   ├── api/              — Routes API (analyze, report, contact, temoignage, admin)
│   │   └── mobile/v1/    — API mobile versionnée (analyze, report, blacklist, config, push-token)
│   ├── admin/            — Panel admin (SSR, accès restreint rôle admin)
│   └── [pages]/          — Pages publiques (analyze, report, quiz, blog, etc.)
│
├── lib/
│   ├── analyzer/         — Moteur d'analyse (regex + Mistral AI)
│   │   ├── index.ts      — Point d'entrée
│   │   ├── url.ts / email.ts / phone.ts / message.ts  — Règles regex par type
│   │   ├── ai.ts         — Intégration Mistral
│   │   ├── feedback.ts   — Feedback loop (3 signalements → blacklist auto URLs)
│   │   └── database.ts   — Blacklist/whitelist en mémoire (reset au cold start)
│   ├── ratelimit/        — Rate limiting Upstash (sliding window)
│   ├── supabase/         — Clients Supabase (server, auth)
│   └── mobile/           — Helpers mobile (device-id, app-key)
│
├── mobile/
│   ├── App.tsx           — Racine + navigation par onglets
│   ├── app.json          — Config Expo (package, icons, plugins)
│   ├── eas.json          — Config EAS Build
│   └── src/
│       ├── api.ts        — Client HTTP /api/mobile/v1/
│       ├── storage.ts    — AsyncStorage (device id, réglages, historique)
│       ├── hooks/
│       │   ├── useCallScreening.ts — Hook pour la Protection appels (Android)
│       │   └── useRemoteConfig.ts  — Feature flags + minAppVersion
│       ├── screens/
│       │   ├── AnalyzeScreen.tsx
│       │   ├── CallProtectionScreen.tsx — Écran Protection appels
│       │   ├── HistoryScreen.tsx
│       │   ├── QrScanScreen.tsx
│       │   └── SettingsScreen.tsx
│       ├── tasks/
│       │   └── call-blacklist-sync.ts — Sync background (24h)
│       └── components/
│
├── packages/shared/      — Code partagé (types + schémas Zod)
│   └── src/
│       ├── index.ts
│       ├── types.ts
│       └── schemas.ts
│
└── docs/
    └── superpowers/
        ├── specs/        — Design specs
        └── plans/        — Plans d'implémentation
```

---

## Mobile API (`/api/mobile/v1/`)

Endpoints versionnés pour l'application mobile :

| Méthode | Route | Usage |
| --- | --- | --- |
| POST | `/api/mobile/v1/analyze` | Analyse (URL, message, email, phone) |
| POST | `/api/mobile/v1/report` | Signalement |
| POST | `/api/mobile/v1/push-token` | Register/unregister token push (opt-in) |
| GET | `/api/mobile/v1/blacklist/phones` | Sync blacklist phones (E.164 trié + ETag) |
| GET | `/api/mobile/v1/config` | `minAppVersion` + feature flags |

**Sécurité :**
- `x-app-key` (comparé à `MOBILE_APP_KEY`) — skipped if unset (dev mode)
- `x-device-id` (UUID v4) — clé de rate limiting (IP mobiles = CGNAT)

Voir `lib/mobile/device.ts` et `PLAN_APP_MOBILE.md`.

---

## Contribution

Voir [CONTRIBUTING.md](CONTRIBUTING.md) pour le guide complet : workflow Git, standards de code, conventions de nommage et architecture à respecter.

En résumé :

1. Forquer le repo et créer une branche depuis `main`
2. Écrire les tests en premier (`__tests__/`)
3. Vérifier avant de pousser : `npm run lint && npx tsc --noEmit && npm test`
4. Ouvrir une Pull Request vers `Dev`

Toutes les contributions sont les bienvenues : corrections de bugs, nouvelles fonctionnalités, documentation, traductions.

---

## Licence

Ce projet est sous licence **GNU Affero General Public License v3.0**. Voir [LICENSE](LICENSE).

---

## Support

- Ouvrir une [issue GitHub](https://github.com/Biscuits-Dev/Anti-pepins/issues)
- Contacter l'équipe via le [formulaire de contact](https://anti-pepins.biscuits-ia.com/contact)

---

*Anti-Pépins est une initiative de l'association **Biscuits IA**, dédiée à la protection des utilisateurs contre les escroqueries en ligne.*
