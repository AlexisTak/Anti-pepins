# Task 1 Brief — Module natif Kotlin CallScreeningService

## Context
Task 1 sur 6 dans le plan "Android Call Screening". C'est la fondation : module natif Expo + service Android qui bloque les appels.

## Files à créer
- `mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening/AntiPepinsCallScreeningService.kt`
- `mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening/CallScreeningModule.kt`
- `mobile/modules/call-screening/android/src/main/kotlin/com/biscuitsia/antipepins/callscreening/CallScreeningPreferences.kt`
- `mobile/modules/call-screening/android/build.gradle`
- `mobile/modules/call-screening/plugin/index.ts`
- `mobile/modules/call-screening/plugin/tsconfig.json`
- `mobile/modules/call-screening/plugin/package.json`

## Files à modifier
- `mobile/package.json` — ajouter `expo-modules-core`
- `mobile/app.json` — ajouter le plugin `"./modules/call-screening/plugin"`

## Global Constraints (verbatim du plan)
- **Package:** `com.biscuitsia.antipepins`
- **Min SDK:** Android 10 (API 29)
- **Préfixes ARCEP (E.164) :** `+33162`, `+33163`, `+33270`, `+33271`, `+33377`, `+33378`, `+33424`, `+33425`, `+33568`, `+33569`, `+33948`, `+33949`
- **Stockage natif:** SharedPreferences dédié (`anti_pepins_call_screening`)
- **Journal:** 500 entrées max, FIFO
- **API JS:** `requestScreeningRole()`, `hasScreeningRole()`, `getSettings()`, `setSettings()`, `getBlockedCallLog()`, `clearBlockedCallLog()`, `addToWhitelist()`, `removeFromWhitelist()`, `getWhitelist()`, `setBlacklist()`

## Code de référence
Le plan contient le code complet Kotlin/TS pour chaque fichier — s'y tenir strictement.

## Report
Écrire le rapport dans : `.superpowers/sdd/task-1-report.md`

Format :
```markdown
## Status: DONE | NEEDS_CONTEXT | BLOCKED

## Commits
<liste des commits créés>

## Tests
<commandes run + résultats>

## Self-Review
<points forts, problèmes trouvés et fixés>

## Concerns
<doutes ou questions pour la review>
```
