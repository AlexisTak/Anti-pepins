# Anti-Pépins — app mobile

App React Native (Expo, dev build) compagnon du site [Anti-Pépins](../README.md). Consomme `POST /api/sdk/v1/analyze` du repo web — voir [`../plan_mobile.md`](../plan_mobile.md) pour le plan complet.

## Commandes

```bash
npm install
npx expo start          # dev server (nécessite un dev build installé, pas Expo Go)
npx eas build --profile development --platform android   # build le dev client
npm test                # suite par défaut — jamais de réseau, jamais le vrai serveur
npm run test:contract   # optionnel, réseau : voir "Test de contrat" plus bas
npm run lint
```

## Structure (`src/`)

```
api/          client HTTP, schémas de réponse, mapping erreurs
domain/       détection de type, sanitisation, règles de présentation du verdict
db/           schéma SQLite, migrations, requêtes d'historique
device/       identité d'appareil, secure store, consentement
ui/           design system : couleurs de risque, typographie, composants
features/     analyze/, history/, report/, learn/
app/          routes Expo Router
```

Règle de dépendance : `features/` peut importer `domain/`, `api/`, `db/`, `ui/` ; l'inverse est interdit. `domain/` ne dépend de rien d'Expo, donc il est testable en Node pur.

## Partage natif (`expo-share-intent`)

Module natif : impossible à tester dans Expo Go. Après toute modification touchant
`app.json` (plugins, scheme) ou l'installation du module, il faut régénérer le projet
natif et relancer un dev build :

```bash
npx expo prebuild --no-install --clean
npx expo run:android
```

Le flux : « Partager → Anti-Pépins » depuis Google Messages ouvre l'app et redirige
directement vers l'écran Résultat (`useShareIntentRedirect`, `src/features/analyze/`).

## Build release (R8)

Configuré via le plugin `expo-build-properties` dans `app.json` :

```json
"android": {
  "enableMinifyInReleaseBuilds": true,
  "enableShrinkResourcesInReleaseBuilds": true
}
```

- **Minification + obfuscation + suppression du code mort** : les trois viennent du
  même flag R8 (`enableMinifyInReleaseBuilds`) — R8 est le compilateur par défaut
  depuis AGP, pas une option séparée à activer.
- **Resource shrinking** : `enableShrinkResourcesInReleaseBuilds`, ne fait rien seul
  (nécessite `enableMinifyInReleaseBuilds`).
- **Ne s'applique qu'aux builds `release`** — un build `debug` (`expo run:android`,
  dev client) n'est jamais minifié ni obfusqué, aucune config à ajouter pour ça.
- **Règles de keep** : `android/app/proguard-rules.pro` (régénéré à chaque
  `expo prebuild` — pour des règles custom permanentes, utiliser
  `extraProguardRules` dans la config du plugin plutôt que d'éditer ce fichier).
  Reanimated ajoute déjà sa règle par autolinking ; les autres libs (SQLite,
  WebView, share-intent) n'en ont pas eu besoin en V1.
- **Fichier de mapping** (déobfuscation des stack traces de crash) : généré
  automatiquement par R8 dans `android/app/build/outputs/mapping/release/mapping.txt`
  dès que `enableMinifyInReleaseBuilds` est actif — rien à configurer en plus.
  Aucun outil de crash reporting n'est branché en V1 (plan_mobile.md section 3 —
  Sentry explicitement hors scope), donc ce fichier reste local pour l'instant ;
  à conserver hors du repo si un outil de crash reporting est ajouté plus tard.

Pour builder en local (nécessite `expo prebuild` au préalable) :

```bash
npx expo prebuild --platform android --no-install
cd android && ./gradlew assembleRelease   # APK non signé, outputs/apk/release/
```

Un build non signé ne s'installe pas via `adb install` — c'est normal, c'est fait
pour vérifier la configuration R8, pas pour distribuer. Pour un APK/AAB signé,
utiliser `eas build --profile production` (gère la signature via EAS).

## Test de contrat (`src/api/analyze.contract.test.ts`)

Appelle le **vrai** `POST /api/sdk/v1/analyze` en production pour détecter une
dérive entre le contrat serveur et ce que le client mobile attend
(plan_mobile.md section 9) — les deux repos sont séparés, rien d'autre ne le
vérifie. Exclu de la suite par défaut (réseau, consomme le quota de la clé).

```bash
EXPO_PUBLIC_API_KEY=ap_sk_... npm run test:contract
```

Jest ne lit pas `.env` (contrairement au CLI Expo) — la clé doit être exportée
explicitement dans le shell qui lance la commande.

⚠️ **Constaté en session** : un appel direct (curl / script, hors app mobile
réelle) depuis une IP de datacenter s'est fait bloquer par le pare-feu / la
protection anti-bot de Vercel (page « Vercel Security Checkpoint », HTTP 429)
avant même d'atteindre la route Next.js — pas un problème de quota côté
`api_keys`. À vérifier depuis un vrai appareil avant de conclure quoi que ce
soit ; si le blocage touche aussi le trafic mobile réel, il faudra une règle
d'exception dans le Vercel Firewall / BotID pour `/api/sdk/v1/*` et
`/api/mobile/v1/*`.

## Tests E2E (Maestro)

Flows déclaratifs dans `.maestro/` (plan_mobile.md section 9) — nécessitent un
APK réel installé sur un appareil/émulateur, jamais exécutés en CI dans ce repo :

```bash
maestro test .maestro/01-analyze-manual.flow.yaml
maestro test .maestro/02-share-to-report.flow.yaml
```

`02-share-to-report` simule un partage entrant via `adb shell am start -a
android.intent.action.SEND` (Maestro ne peut pas piloter une vraie app SMS
tierce) puis enchaîne jusqu'au signalement — le parcours complet décrit en
section 9 du plan.
