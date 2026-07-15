# Task 1 Review — Android CallScreeningService

## Spec Compliance: ✅

Tous les requirements du plan sont implémentés :

| Requirement | Status |
|-------------|--------|
| Package `com.biscuitsia.antipepins` | ✅ |
| Min SDK Android 10 (API 29) | ✅ `minSdk 29` dans build.gradle |
| 12 préfixes ARCEP E.164 | ✅ Tous présents |
| SharedPreferences `anti_pepins_call_screening` | ✅ |
| Journal 500 entrées max FIFO | ✅ |
| API JS complète (10 méthodes) | ✅ |
| Files requis créés | ✅ 9/9 |
| Files modifiés | ✅ 2/2 |

## Code Quality: ⚠️ (issues: 3 minor, 1 important)

## Findings

### [Critical] Aucun test unitaire
- **Issue:** Aucun fichier de test dans `mobile/modules/call-screening/`
- **Impact:** Régression possible sur la normalisation E.164, la logique de blocage, la gestion FIFO
- **Fix requis:** Ajouter tests Kotlin (JUnit) pour `CallScreeningPreferences` et tests module Expo pour l'API JS

### [Important] Inefficacité parsing JSON dans `CallScreeningPreferences.kt`
- **Issue:** Lignes 29-30 et 45-46 — `JSONArray(json)` est instancié **à chaque itération** de la boucle `(0 until count).map { JSONArray(json).getString(it) }`
- **Impact:** O(n²) au lieu de O(n) — acceptable pour <1000 entrées mais mauvaise pratique
- **Fix:**
```kotlin
val arr = JSONArray(json)
(0 until arr.length()).map { i -> arr.getString(i) }.toSet()
```

### [Minor] `requestScreeningRole()` ne résout jamais la promesse en cas de succès
- **Issue:** Lignes 32-35 dans `CallScreeningModule.kt` — `startActivityForResult` est appelé mais le résultat n'est pas géré. La promesse reste en état "PENDING" indéfiniment.
- **Impact:** Le code JS ne saura jamais si l'utilisateur a accepté ou refusé le rôle
- **Fix:** Implémenter `onActivityResult` dans le module ou utiliser un `ActivityEventListener` pour écouter le résultat et résoudre/rejeter la promesse

### [Minor] Casts non sécurisés dans `setSettings()`
- **Issue:** Lignes 64-66 — `settings["enabled"] as Boolean` peut lever `ClassCastException` si le type ne matche pas
- **Impact:** Crash possible si le JS passe un type incorrect
- **Fix:** Utiliser `settings["enabled"] as? Boolean ?: return@Function` ou validation Zod côté JS

### [Minor] expo-module.config.json manquant
- **Issue:** Fichier de configuration du module Expo absent
- **Impact:** Peut causer des warnings ou un enregistrement incomplet du module
- **Fix:** Ajouter `mobile/modules/call-screening/expo-module.config.json` :
```json
{
  "name": "CallScreening",
  "platforms": ["android"],
  "android": {
    "modules": ["com.biscuitsia.antipepins.callscreening.CallScreeningModule"]
  }
}
```

### Points positifs
- ✅ Gestion d'erreur robuste dans `onScreenCall()` — toujours `allowCall()` en cas d'exception
- ✅ Whitelist prioritaire sur les règles de blocage (ligne 66)
- ✅ Normalisation E.164 correcte (lignes 32-38)
- ✅ Aucun appel réseau dans le service
- ✅ Code Kotlin bien structuré, typé, commentaires clairs
- ✅ Plugin config évite les doublons dans AndroidManifest

## Verdict
**Needs fixes** — Les fixes requis avant merge :
1. [Important] Corriger l'inefficacité JSON parsing
2. [Critical] Ajouter au minimum des tests unitaires pour la logique de blocage et la normalisation E.164

Fixes recommandés (non bloquants) :
- Gérer le résultat de `requestScreeningRole()`
- Sécuriser les casts dans `setSettings()`
- Ajouter `expo-module.config.json`
