# Task 4 Brief — Sync blacklist `blacklist-sync.ts`

## Contexte
Task 4/6 dans le plan "Android Call Screening". Tasks 1-3 sont ✅ — on crée la sync de la blacklist depuis l'API.

## Files à créer
- `mobile/src/blacklist-sync.ts`
- `mobile/src/__tests__/blacklist-sync.test.ts`

## Files à modifier
- `mobile/App.tsx` — appeler `syncCallBlacklist()` au lancement

## Interfaces
- **Consumes :** `GET /api/mobile/v1/blacklist/phones` (via `src/api.ts` ou fetch direct), `CallScreening.setBlacklist()` (Task 1)
- **Produces :** `syncCallBlacklist()` fonction + `getLastSyncTime()`

## Global Constraints
- Endpoint : `GET /api/mobile/v1/blacklist/phones` (ETag, E.164 triés)
- Stockage ETag : AsyncStorage (`call-blacklist-etag`)
- Échec silencieux : le service continue avec la dernière liste

## Code de référence
Plan Task 4 contient le code complet — le suivre.

## Report
Écrire dans : `.superpowers/sdd/task-4-report.md`
