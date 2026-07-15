# Task 4 Fix Brief

## Issue à corriger (du review report)

### Important
- **`getLastSyncTime()` retourne `NaN` au lieu de `null`** — Le `parseInt` peut retourner `NaN` si la valeur est invalide. Fix requis :

```ts
const parsed = parseInt(value, 10);
return isNaN(parsed) ? null : parsed;
```

## Fichier à modifier
- `mobile/src/blacklist-sync.ts`

## Report
Écrire dans : `.superpowers/sdd/task-4-fix-report.md`

## Après les fixes
Le reviewer re-reviewera.
