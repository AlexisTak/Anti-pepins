# Task 5 Review — Background sync

## Spec Compliance: ✅

Tous les requirements du brief sont implémentés :

| Requirement | Status |
|-------------|--------|
| `expo-background-task` installé | ✅ `~1.0.0` dans `package.json` |
| Tâche background créée (`call-blacklist-sync.ts`) | ✅ Fichier créé |
| Tâche enregistrée dans `App.tsx` au lancement | ✅ Dans `useEffect` |
| Période 24h (86400s) | ✅ `minimumInterval: 86400` |
| Utilise `syncCallBlacklist()` (Task 4) | ✅ Importé et appelé |
| Échec silencieux | ✅ `try/catch` + log, ne bloque pas |
| Pattern Expo officiel | ✅ `TaskManager.defineTask` + `BackgroundTask.registerTaskAsync` |

## Code Quality: ⚠️ (issues: missing unit tests)

## Findings

- **[Important] Aucun test unitaire pour `call-blacklist-sync.ts`** — Le report mentionne `npm test` mais les tests existants (`blacklist-sync.test.ts`) ne couvrent que la fonction `syncCallBlacklist()`, pas la tâche background elle-même. La logique de définition de tâche et les retours `BackgroundTaskResult` ne sont pas testés.

- **[Minor] Logging minimaliste** — Les logs utilisent `console.log/warn/error` directement. Fonctionnel pour le MVP, mais un logger structuré faciliterait le débogage en production.

- **[Positive] Code conforme aux patterns Expo** — Utilisation correcte de `TaskManager.defineTask` (scope global) et `BackgroundTask.registerTaskAsync`. La gestion d'erreur est robuste (échec ne crash pas l'app).

- **[Positive] Séparation des concerns** — La tâche délègue à `syncCallBlacklist()` (Task 4), pas de duplication de logique.

## Verdict

**Needs fixes** — Ajouter au minimum un test unitaire pour `registerCallBlacklistSync()` et la définition de tâche avant merge.

### Fixes requis

```bash
# Créer mobile/src/tasks/__tests__/call-blacklist-sync.test.ts
# Tester :
# 1. registerCallBlacklistSync() appelle BackgroundTask.registerTaskAsync
# 2. La tâche définie retourne Success quand syncCallBlacklist() réussit
# 3. La tâche définie retourne Failed en cas d'erreur
```
