# Task 2 Brief — Hook JS `useCallScreening`

## Contexte
Task 2/6 dans le plan "Android Call Screening". Task 1 (module natif) est ✅ — maintenant on crée le hook JS qui expose le module à React.

## Files à créer
- `mobile/src/hooks/useCallScreening.ts`
- `mobile/src/hooks/__tests__/useCallScreening.test.ts`

## Global Constraints (verbatim du plan)
- **API JS :** `requestScreeningRole()`, `hasScreeningRole()`, `getSettings()`, `setSettings()`, `getBlockedCallLog()`, `clearBlockedCallLog()`, `addToWhitelist()`, `removeFromWhitelist()`, `getWhitelist()`, `setBlacklist()`
- Le module natif s'appelle `CallScreening` (via `expo-modules-core`)

## Interfaces
- **Consumes :** `CallScreening` module natif (Task 1 ✅)
- **Produces :** `useCallScreening()` hook avec state + actions

## Code de référence
Le plan `docs/superpowers/plans/2026-07-15-android-call-screening.md` Task 2 contient le code complet TypeScript pour le hook et les tests.

## Report
Écrire dans : `.superpowers/sdd/task-2-report.md`

## Tests
```bash
cd mobile
npm test -- src/hooks/__tests__/useCallScreening.test.ts
```
