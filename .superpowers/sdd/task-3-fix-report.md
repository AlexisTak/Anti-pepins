## Fixes Applied

- [x] **Important: busy state** — Ajouté `setBusy(true)` avant et `setBusy(false)` dans un `finally` pour tous les handlers async :
  - `handleRequestRole` (lignes 44-55)
  - `handleToggleMain` (lignes 57-68)
  - `handleUnblock` (lignes 70-81)
  - `handleClearLog` (lignes 83-100)
  - `handleReblock` (lignes 102-113)

- [x] **Minor: error handling** — Ajouté `try/catch` avec `Alert.alert()` dans :
  - `handleUnblock` — "Impossible de débloquer le numéro"
  - `handleReblock` — "Impossible de rebloquer le numéro"
  - `handleToggleMain` — "Impossible de modifier le paramètre"
  - `handleClearLog` — "Impossible d'effacer le journal"

## Status

DONE
