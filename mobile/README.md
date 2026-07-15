# Anti-Pépins — Application mobile

App compagnon (React Native + Expo SDK 57) de la plateforme Anti-Pépins.
MVP Phase 1 du plan : voir [`../PLAN_APP_MOBILE.md`](../PLAN_APP_MOBILE.md).

## Fonctionnalités actuelles

- **Analyser** : lien, message/SMS, e-mail ou numéro de téléphone → verdict de
  risque via l'API (`POST /api/mobile/v1/analyze`), avec détection automatique
  du type côté serveur.
- **Scanner** : QR code → extraction URL → analyse automatique (écran dédié,
  caméra arrière, reticle de visée).
- **Partager** : depuis n'importe quelle app (SMS, navigateur, mail), partagez
  un lien/texte vers Anti-Pépins → analyse automatique (< 5 s).
- **Signaler** : remonter une arnaque confirmée à la communauté
  (`POST /api/mobile/v1/report`).
- **Alertes push** : opt-in explicite dans Réglages — notifications lors des
  vagues d'arnaques (token enregistré via `POST /api/mobile/v1/push-token`).
- **Historique local** : les analyses restent sur l'appareil (AsyncStorage),
  rien n'est synchronisé.
- **Réglages** : URL du backend configurable (pratique en dev), switch push.

## Démarrage

```bash
cd mobile
npm install
npx expo start
```

Puis scanner le QR code avec Expo Go (Android/iOS), ou `npm run android` /
`npm run ios` (macOS requis pour iOS).

**En développement local** : lancez le backend (`npm run dev` à la racine),
puis dans l'app → Réglages → URL de l'API → `http://<IP-de-votre-machine>:3000`
(pas `localhost`, le téléphone ne le résout pas vers votre machine).

## Émulateur Android

Pour tester l'app sur un émulateur Android (sans device physique) :

### Prérequis

1. **Android Studio** installé avec :
   - Android SDK Platform (API 29+ requis pour `CallScreeningService`)
   - Android Emulator
   - Une image système (ex: Pixel 6, API 34)

2. **Créer un émulateur** :
   - Ouvrir Android Studio → **Tools** → **Device Manager**
   - **Create device** → choisir un modèle (ex: Pixel 7)
   - Sélectionner une image système (API 34 recommandé)
   - Finish

3. **Démarrer l'émulateur** :
   ```bash
   # Via Android Studio : Device Manager → Play
   # Ou en CLI :
   emulator -list-avds  # liste les émulateurs
   emulator -avd <nom_avd>  # démarre l'émulateur
   ```

### Lancer l'app sur l'émulateur

```bash
cd mobile
npm run android
```

Expo installera automatiquement le custom dev client sur l'émulateur.

### Limites de l'émulateur

⚠️ **La Protection appels ne fonctionne PAS sur émulateur** — l'API `CallScreeningService` nécessite un appareil physique avec une carte SIM. Sur émulateur :
- L'écran "Protection" s'affiche normalement
- Le toggle demande la permission `ROLE_CALL_SCREENING` (refusée sur émulateur)
- La sync blacklist fonctionne
- **Le blocage d'appels ne peut pas être testé** (pas de réseau téléphonique émulé)

Pour tester le blocage d'appels, utiliser un device physique :
```bash
eas build --profile development --platform android
```

## Builds internes avec EAS

Le projet utilise un **custom development client** (`expo-dev-client`) car les
fonctionnalités futures (share extension, Call Directory, filtre SMS) requièrent
du code natif et ne fonctionnent pas dans Expo Go.

1. Configurer l'`extra.eas.projectId` dans `app.json` (créer le projet sur
   [expo.dev](https://expo.dev) si ce n'est pas déjà fait).
2. Installer EAS CLI : `npm install -g eas-cli`
3. Se connecter : `eas login`
4. Builder en development (pour tester sur device/simulateur) :
   ```bash
   eas build --profile development --platform ios     # ou android
   ```
5. Builder en preview (internal distribution) :
   ```bash
   eas build --profile preview --platform android     # APK interne
   ```
6. Builder en production (store) :
   ```bash
   eas build --profile production --platform ios      # ou android
   ```

## Sécurité / anti-abus

L'app envoie sur chaque requête :

- `x-device-id` : UUID v4 généré au premier lancement et persisté — clé de
  rate limiting côté serveur (les IP mobiles sont mutualisées, limiter par IP
  seule ne fonctionne pas).
- `x-app-key` : clé partagée lue depuis `app.json → expo.extra.appKey`.
  Côté serveur, définir la variable d'env `MOBILE_APP_KEY` avec la même valeur
  active le contrôle (sinon il est ignoré — mode dev).

Ce n'est pas une authentification forte (une clé embarquée est extractible) :
c'est un filtre anti-abus de premier niveau. Auth Supabase anonyme prévue en
Phase 2.

## Endpoints backend consommés

| Méthode | Route | Usage |
| --- | --- | --- |
| POST | `/api/mobile/v1/analyze` | Analyse d'un contenu |
| POST | `/api/mobile/v1/report` | Signalement d'une analyse |
| POST | `/api/mobile/v1/push-token` | Enregistrer/supprimer token push (opt-in) |
| GET | `/api/mobile/v1/blacklist/phones` | Sync blacklist téléphones (E.164 trié + ETag) — utilisé par la Protection appels |
| GET | `/api/mobile/v1/config` | Version minimale + feature flags |

## Protection appels (Android)

**Description :** Fonctionnalité de blocage natif des appels téléphoniques indésirables via l'API `CallScreeningService` d'Android. L'app rejette silencieusement les appels avant la sonnerie selon deux règles :

1. **Démarchage commercial (ARCEP)** : préfixes réservés aux professionnels en France :
   `0162`, `0163`, `0270`, `0271`, `0377`, `0378`, `0424`, `0425`, `0568`, `0569`, `0948`, `0949`
2. **Numéros signalés** : numéros confirmés comme arnaques par la communauté Anti-Pépins (sync background toutes les 24h)

**Comment activer :**

1. Ouvrir l'onglet **Protection** dans l'app
2. Activer le toggle "Activer le blocage"
3. Accepter la permission système **"Gestion des appels"** (nécessaire pour obtenir le rôle `ROLE_CALL_SCREENING`)
4. Configurer les règles individuelles (ARCEP / Numéros signalés)

**Limites :**

- **Android uniquement** — iOS ne permet pas le blocage natif d'appels tiers
- **Appels téléphoniques uniquement** — ne bloque pas les appels VoIP in-app (WhatsApp, Messenger, Telegram, etc.)
- **Un seul app par appareil** — si une autre app utilise `CallScreeningService`, la permission sera refusée
- **Tests manuels requis** — aucun simulateur n'émule l'API `CallScreeningService` ; tester sur device Android physique avec `eas build --profile development --platform android`

**Fichiers associés :**

- `mobile/src/hooks/useCallScreening.ts` — hook React pour l'état et les actions
- `mobile/src/screens/CallProtectionScreen.tsx` — écran UI de gestion
- `mobile/src/tasks/call-blacklist-sync.ts` — tâche background (sync blacklist toutes les 24h)
- `mobile/modules/call-screening/` — module natif Expo (Kotlin + plugin)

## Structure

```
mobile/
  App.tsx                    # racine + onglets (navigation manuelle, MVP)
  src/
    api.ts                   # client HTTP /api/mobile/v1/
    storage.ts               # AsyncStorage : device id, réglages, historique
    theme.ts                 # palette (couleurs de risque alignées sur l'API)
    types.ts                 # ré-exports de @anti-pepins/shared
    components/ResultCard.tsx
    screens/AnalyzeScreen.tsx
    screens/HistoryScreen.tsx
    screens/SettingsScreen.tsx
```

## Prochaines étapes (voir plan)

- Phase 1 : share extension iOS / intent Android, scan QR code, notifications
  push, publication TestFlight / Play Internal Testing.
- Phase 2 : extensions natives — iOS Call Directory (CallKit) et Android
  CallScreeningService, alimentées par la sync blacklist déjà en place.
