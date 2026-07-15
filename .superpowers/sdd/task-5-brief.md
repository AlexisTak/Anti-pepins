# Task 5 Brief — Background sync + tests manuels

## Contexte
Task 5/6 dans le plan "Android Call Screening". Tasks 1-4 sont ✅ — on ajoute la sync en background.

## Files à créer
- `mobile/src/tasks/call-blacklist-sync.ts`

## Files à modifier
- `mobile/App.tsx` — enregistrer la background task au lancement

## Interfaces
- **Consumes :** `syncCallBlacklist()` (Task 4 ✅)
- **Produces :** Background task enregistrée avec `expo-background-task`

## Global Constraints
- Période : 24h (86400s)
- Succès/échec silencieux

## Report
Écrire dans : `.superpowers/sdd/task-5-report.md`
