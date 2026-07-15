# Task 3 Fix Brief

## Issues à corriger (du review report)

### Important
- **`busy` state jamais mis à jour** — Les handlers async (`handleRequestRole`, `handleToggleMain`, `handleUnblock`, `handleClearLog`) doivent entourer leurs opérations avec `setBusy(true)` avant et `setBusy(false)` dans un `finally`.

### Minor
- **Pas de try/catch dans `handleUnblock`/`handleReblock`** — Ajouter gestion d'erreur pour éviter incohérence UI si l'opération native échoue.

## Fichier à modifier
- `mobile/src/screens/CallProtectionScreen.tsx`

## Report
Écrire dans : `.superpowers/sdd/task-3-fix-report.md`

## Après les fixes
Le reviewer re-reviewera.
