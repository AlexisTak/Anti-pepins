## Fixes Verification

| Issue | Status |
|-------|--------|
| Important: busy state | ✅ |
| Minor: error handling | ✅ |

## Details

### Important: busy state
Tous les handlers async encadrent correctement l'opération avec `setBusy(true)` / `finally { setBusy(false) }` :
- `handleRequestRole` (lignes 44-55)
- `handleToggleMain` (lignes 58-71)
- `handleUnblock` (lignes 73-84)
- `handleClearLog` (lignes 86-109) — dans le callback `onPress` destructif
- `handleReblock` (lignes 111-121)

### Minor: error handling
Tous les handlers async ont un `try/catch` avec `Alert.alert()` :
- `handleToggleMain` (ligne 66-67) — "Impossible de modifier le paramètre"
- `handleUnblock` (lignes 79-80) — "Impossible de débloquer le numéro"
- `handleClearLog` (lignes 100-101) — "Impossible d'effacer le journal"
- `handleReblock` (lignes 116-117) — "Impossible de rebloquer le numéro"

## Verdict
All fixes verified — Task 3 ready for merge
