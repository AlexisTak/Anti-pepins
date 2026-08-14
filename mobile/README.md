# Anti-Pépins — app mobile

App React Native (Expo, dev build) compagnon du site [Anti-Pépins](../README.md). Consomme `POST /api/sdk/v1/analyze` du repo web — voir [`../plan_mobile.md`](../plan_mobile.md) pour le plan complet.

## Commandes

```bash
npm install
npx expo start          # dev server (nécessite un dev build installé, pas Expo Go)
npx eas build --profile development --platform android   # build le dev client
npm test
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
