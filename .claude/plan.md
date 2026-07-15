# Plan — Appliquer `PLAN_APP_MOBILE.md`

Objectif : boucler la **Phase 0 (socle technique/API)** puis démarrer la **Phase 1 (MVP Analyser & Signaler)**.

---

## État actuel constaté

### Déjà en place (Phase 0 partielle)
- Scaffold Expo SDK 57 dans `mobile/` : `App.tsx`, 3 écrans (Analyser, Historique, Réglages), thème, stockage local.
- Endpoints versionnés `/api/mobile/v1/` : `analyze`, `report`, `blacklist/phones` (ETag + E.164 trié), `config`.
- Auth légère `x-app-key` + `x-device-id` dans `lib/mobile/device.ts` + rate-limiting par appareil.
- `tsconfig.json` racine exclut `mobile/` ; type-check OK côté web et mobile.
- Tests Jest : 57 passés (seuil de couverture global non atteint — problème préexistant lié à `lib/ratelimit`).
- Lint : erreurs préexistantes non liées au mobile (admin, quiz, cookie banner).

### Manque pour boucler la Phase 0
1. **EAS Build + custom dev client** : pas de `eas.json`, pas d'`expo-dev-client` dans `package.json`.
2. **Package `shared/`** : types/schémas Zod dupliqués entre `lib/analyzer/types.ts` et `mobile/src/types.ts`.
3. **CI** : workflows existants (`build-signature.yml`, `telemetry-metadata.yml`, `release-license.yml`) ne font pas de lint/type-check/tests standard.
4. **Tests des routes `/api/mobile/v1/`** : aucun test d'intégration des 4 endpoints.
5. **Validation Zod** : les routes utilisent des guards TypeScript manuels.
6. **Variables d'env/documentations** : `MOBILE_APP_KEY`, `EAS projectId`, etc.

---

## Phase 0 — Boucler le socle technique

### 0.1 EAS Build + custom dev client
- Ajouter `expo-dev-client` aux dépendances de `mobile/`.
- Créer `mobile/eas.json` : build `development` (debug), `preview` (internal), `production`.
- Enrichir `mobile/app.json` :
  - plugin `expo-dev-client`,
  - `extra.eas.projectId`,
  - `ios.buildNumber` / `android.versionCode` cohérents.
- Mettre à jour `mobile/README.md` avec les commandes EAS (`eas build --profile development`, etc.).

### 0.2 Package `shared/` pour types et schémas communs
- Créer `packages/shared/` avec `package.json`, `tsconfig.json`.
- Y déplacer :
  - `AnalyzableType`, `RiskLevel`, `AnalysisResult` (sous-ensemble sérialisable),
  - schémas Zod pour les body mobile (`AnalyzeBodySchema`, `ReportBodySchema`),
  - labels de risque et constantes réutilisables.
- Consommer `shared` depuis `mobile/` et depuis les routes `/api/mobile/v1/` (workspace npm / `file:`).
- Nettoyer `mobile/src/types.ts` pour réexporter depuis `shared`.

### 0.3 CI GitHub Actions
- Créer `.github/workflows/ci.yml` qui exécute :
  - `npm ci` (pas pnpm — le repo utilise `package-lock.json`),
  - `npm run lint` (accepter les erreurs préexistantes documentées),
  - `npx tsc --noEmit` (web),
  - `npm run test -- --coverage=false` (éviter le blocage sur le seuil de couverture préexistant),
  - `cd mobile && npx tsc --noEmit`.
- Garder les workflows existants inchangés.

### 0.4 Tests d'intégration des routes API mobile
- Créer des tests dans `app/api/mobile/v1/*/__tests__/route.test.ts` pour :
  - `analyze` : 200 OK, 400, 401 app-key, 429 rate-limit, type auto/détecté.
  - `report` : 200 OK, 404 analyse inconnue, 429.
  - `blacklist/phones` : 200 + ETag, 304 `If-None-Match`, format E.164 trié.
  - `config` : 200 avec `minAppVersion` et `features`.
- Mocker `loadListsFromSupabase`, `checkRateLimit`, `authenticateMobileRequest`, Supabase.

### 0.5 Validation Zod et robustesse des routes
- Remplacer les guards manuels par les schémas Zod de `packages/shared/`.
- Normaliser les réponses d'erreur (status, `error` string).
- Limiter les tailles de champs côté Zod plutôt que dans la route.

### 0.6 Documentation et variables d'environnement
- Mettre à jour `CLAUDE.md` avec `MOBILE_APP_KEY`, la structure `mobile/` et les commandes EAS.
- Créer/mettre à jour `mobile/.env.example` (URL backend en dev).
- Documenter `packages/shared/`.

---

## Phase 1 — MVP Analyser & Signaler

### 1.1 Refactor navigation et écrans MVP
- Migrer vers `expo-router` **ou** ajouter une navigation par stack légère au-dessus de l'onglet actuel.
- Créer les 6 écrans MVP :
  1. **Accueil** : actions rapides (coller, scanner, historique).
  2. **Analyser** : celui existant, amélioré.
  3. **Résultat** : séparer l'affichage du verdict de l'input.
  4. **Signaler** : formulaire de signalement aligné sur `/report`.
  5. **Historique** : existant, enrichi de détails et de filtres.
  6. **Paramètres** : existant, avec switches pour push/blacklist sync.
- Adapter le thème aux maquettes Figma fournies.

### 1.2 Share extension iOS + intent Android
- Choisir et installer un module de share extension compatible Expo SDK 57 (`expo-share-intent` ou `react-native-share-menu`).
- Configurer iOS : entitlements, ShareViewController, groupe d'application.
- Configurer Android : `intent-filter` `SEND`/`SEND_MULTIPLE` sur l'activité principale.
- Depuis le share, router vers l'écran d'analyse avec la valeur préremplie.
- Objectif mesurable : partage → verdict < 5 s.

### 1.3 Scan QR code
- Installer `expo-camera` (SDK 57) pour le scan de QR.
- Créer un écran/bouton "Scanner un QR" avec gestion des permissions.
- Décoder l'URL → appel API `analyze` avec `type=url`.
- Afficher le résultat dans l'écran Résultat.

### 1.4 Configuration distante
- Côté app : fetch `/api/mobile/v1/config` au lancement ; persister en cache.
- Bloquer l'usage avec un écran "mise à jour requise" si `minAppVersion` > version installée.
- Désactiver les boutons si `features.analyze/report` sont à `false`.
- Côté serveur : la route existe ; ajouter les tests.

### 1.5 Notifications push
- Installer `expo-notifications` et `expo-device`.
- Côté app : demander permission, obtenir le push token, l'envoyer au backend.
- Côté backend : créer table `push_tokens` (`device_id`, `token`, `platform`, `created_at`) et endpoint `POST /api/mobile/v1/push-token`.
- Côté admin (optionnel) : action "Envoyer une alerte push" pour les vagues d'arnaques.

### 1.6 Préparation publication stores
- Finaliser splash screen et icônes adaptatives (déjà partiellement en place).
- Générer screenshots et metadata stores.
- Rédiger privacy policy mobile dédiée (RGPD, pas d'upload de contacts/journal d'appels).
- Builds TestFlight + Play Internal Testing.

---

## Risques et mitigation

| Risque | Mitigation |
| --- | --- |
| Erreurs lint préexistantes | Ne pas les corriger dans ce chantier ; les documenter dans la CI. |
| Seuil couverture Jest non atteint | Lancer les tests avec `--coverage=false` en CI ; traiter les seuils dans un chantier dédié. |
| Share extension iOS complexe | Prévoir le custom dev client (étape 0.1) avant de toucher au share. |
| Review store stricte sur permissions | Phase 2 (appels/SMS) différée ; MVP Phase 1 sans permission sensible. |
| Dépendance aux maquettes Figma | Utilisateur confirme les avoir ; sinon on itérera sur le thème existant. |

---

## Dépendances à l'utilisateur
- Accès/compte **EAS** pour les builds internes.
- Compte **Apple Developer** (TestFlight) et **Google Play** (Internal Testing).
- Variables d'environnement : `MOBILE_APP_KEY`, credentials push (FCM/APNs).
- Validation des maquettes Figma pour adapter le thème.

---

## Ordre de réalisation recommandé

1. Package `shared/` + schémas Zod.
2. Tests d'intégration des routes `/api/mobile/v1/`.
3. EAS + `expo-dev-client`.
4. CI GitHub Actions.
5. Share extension.
6. Scan QR code.
7. Configuration distante côté app.
8. Push notifications.
9. Refactor des écrans MVP et publication interne.
