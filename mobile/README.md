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
