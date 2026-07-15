# Task 1 Fix Brief

## Issues à corriger (du review report)

### Critical
- **Aucun test unitaire** — Ajoute des tests unitaires Kotlin pour `CallScreeningPreferences` et `AntiPepinsCallScreeningService`

### Important
- **Parsing JSON inefficace O(n²)** — Dans `CallScreeningPreferences.kt`, les méthodes `getWhitelist()`, `getBlacklist()`, `getBlockedCallLog()` reconstruisent le JSONArray à chaque itération. Remplacer par une boucle unique.

### Minor
- **`requestScreeningRole()` ne résout jamais la promesse** — Le résultat de `startActivityForResult` doit être capturé dans `onActivityResult` et la promesse résolue/rejetée selon le résultat.
- **Casts non sécurisés** — Dans `setSettings()`, vérifier les types avant de caster.

## Fichiers à modifier
- `mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening/CallScreeningPreferences.kt` — Fix parsing JSON
- `mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening/CallScreeningModule.kt` — Fix promesse + casts
- Créer: `mobile/modules/call-screening/android/src/test/kotlin/com/biscuitsia/antipepins/callscreening/CallScreeningPreferencesTest.kt`
- Créer: `mobile/modules/call-screening/android/src/test/kotlin/com/biscuitsia/antipepins/callscreening/AntiPepinsCallScreeningServiceTest.kt`

## Report
Écrire dans : `.superpowers/sdd/task-1-fix-report.md`

## Après les fixes
La task reviewer re-reviewera.
