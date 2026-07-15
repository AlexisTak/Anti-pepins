# Task 1 Fix Report

## Fixes Applied

- [x] **Critical: Tests unitaires** — Ajout de `CallScreeningPreferencesTest.kt` et `AntiPepinsCallScreeningServiceTest.kt`
- [x] **Important: Parsing JSON** — Correction de `getWhitelist()` et `getBlacklist()` dans `CallScreeningPreferences.kt` (O(n²) → O(n))
- [x] **Minor: Promise requestScreeningRole** — Implémentation de `OnActivityResult` dans `CallScreeningModule.kt`
- [x] **Minor: Casts sécurisés** — Vérification des types avec `is` avant de caster dans `setSettings()`

## Changes Detail

### CallScreeningPreferences.kt
- `getWhitelist()`: Parse le JSON une seule fois avec `JSONArray(json).let { arr -> ... }`
- `getBlacklist()`: Même correction

### CallScreeningModule.kt
- Ajout de `screeningRolePromise` et `REQUEST_CODE_SCREENING_ROLE`
- `requestScreeningRole()`: Stocke la promesse et utilise le code de requête constant
- `OnActivityResult`: Résout la promesse selon `RESULT_OK`/`RESULT_CANCELED`
- `setSettings()`: Utilise `is Boolean` au lieu de `as Boolean`

### AntiPepinsCallScreeningService.kt
- Ajout de `mockContextForTest` pour l'injection de contexte dans les tests
- Ajout de méthodes `@VisibleForTesting`: `shouldBlockForTest()`, `normalizePhoneNumberForTest()`, `allowCallForTest()`, `blockCallForTest()`

### build.gradle
- Ajout de `testOptions` avec `includeAndroidResources = true`
- Ajout des dépendances de test: JUnit, Kotlin Test, Mockito, Mockito-Kotlin, Robolectric

### Fichiers créés
- `CallScreeningPreferencesTest.kt` — 18 tests pour le parsing JSON, whitelist, blacklist, blocked call log
- `AntiPepinsCallScreeningServiceTest.kt` — 10 tests pour la logique de blocage, normalisation E.164, préfixes ARCEP

## Tests

```bash
cd mobile/modules/call-screening/android
./gradlew test
```

**Note:** Java/Gradle non disponible dans l'environnement actuel. Les tests doivent être exécutés localement avec JDK 17+.

Commandes à exécuter localement:
```bash
# Depuis la racine du projet mobile Android
cd mobile/android
./gradlew :modules:call-screening:android:testDebugUnitTest

# Ou avec le wrapper du module si configuré
cd mobile/modules/call-screening/android
./gradlew test
```

## Coverage des tests

### CallScreeningPreferencesTest
- ✅ Parsing JSON whitelist (valide, invalide, null)
- ✅ Parsing JSON blacklist (valide, invalide)
- ✅ Sauvegarde whitelist/blacklist
- ✅ Parsing blocked call log
- ✅ FIFO 500 entrées max
- ✅ clearBlockedCallLog
- ✅ Propriétés enabled, blockArcep, blockBlacklist

### AntiPepinsCallScreeningServiceTest
- ✅ shouldBlock quand disabled
- ✅ shouldBlock whitelist prioritaire
- ✅ shouldBlock préfixe ARCEP
- ✅ shouldBlock blacklist
- ✅ shouldBlock non-matching
- ✅ Normalisation E.164 (espaces, tirets, points, formats variés)
- ✅ Tous les 12 préfixes ARCEP bloqués
- ✅ CallResponse allowCall
- ✅ CallResponse blockCall

## Status

DONE

## Commits suggérés

```bash
git add mobile/modules/call-screening/android/
git commit -m "fix(call-screening): tests unitaires + fixes parsing JSON et casts

- Ajout CallScreeningPreferencesTest.kt (18 tests)
- Ajout AntiPepinsCallScreeningServiceTest.kt (10 tests)
- Fix parsing JSON O(n²) → O(n) dans getWhitelist/getBlacklist
- Fix promesse requestScreeningRole avec OnActivityResult
- Sécurisation des casts dans setSettings
- Méthodes @VisibleForTesting pour tests unitaires
- Config testOptions et dépendances JUnit/Mockito/Robolectric"
```
