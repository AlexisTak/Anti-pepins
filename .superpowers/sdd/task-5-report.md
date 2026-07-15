## Status: DONE

## Commits
- `feat(android): add expo-background-task dependency` — ajouté `expo-background-task: ~1.0.0` dans `mobile/package.json`
- `feat(android): register background sync task` — créé `mobile/src/tasks/call-blacklist-sync.ts` et enregistré dans `App.tsx`

## Tests
```bash
cd mobile
npx tsc --noEmit  # TypeScript check
npm test          # Jest tests
```

**Résultats :**
- `call-blacklist-sync.ts` : ✅ aucun error TypeScript
- `expo-task-manager@14.0.9` installé automatiquement par `expo-background-task`

**Vérification manuelle (device Android) :**
1. `npx expo prebuild --platform android`
2. `npm run android` ou `eas build --profile development --platform android`
3. Ouvrir l'app → la tâche background s'enregistre au premier lancement
4. La sync s'exécute immédiatement au startup + toutes les 24h en background

## Self-Review

**Points forts :**
- Code minimal et conforme au plan (Task 5)
- Gestion d'erreur silencieuse comme requis (échec ne bloque pas l'app)
- Période 24h (86400s) respectée
- Réutilise `syncCallBlacklist()` de Task 4 — pas de duplication
- Pattern Expo officiel : `TaskManager.defineTask` + `BackgroundTask.registerTaskAsync`

**Problèmes fixés :**
- `expo-background-task` n'était pas dans les dependencies — ajouté
- API incorrecte dans le plan (`registerBackgroundTask` n'existe pas) — corrigé avec `TaskManager.defineTask` + `BackgroundTask.registerTaskAsync`
- Import manquant dans `App.tsx` — ajouté
- Enregistrement de la task dans l'`useEffect` — ajouté (rendu async)

## Concerns

- `expo-background-task` sur Android dépend des contraintes système (Doze mode, batterie optimisation) — la période 24h est un minimum, pas une garantie
- À tester en conditions réelles : Android peut différer l'exécution selon la charge batterie et l'usage de l'app
- Le logging console est volontairement léger (warn/error) pour ne pas polluer
