## Fixes Applied
- [x] Important: tests background task - Création de `mobile/src/tasks/__tests__/call-blacklist-sync.test.ts`

## Tests
```bash
cd mobile
npm test -- --testPathPattern="call-blacklist-sync"
```

Résultat :
```
PASS src/tasks/__tests__/call-blacklist-sync.test.ts
  call-blacklist-sync
    TaskManager.defineTask
      √ defines the background task with correct handler
      √ returns Success when sync completes successfully
      √ returns Failed when sync returns synced: false
      √ returns Failed and logs error when sync throws
    registerCallBlacklistSync
      √ registers the task with 24h minimum interval
      √ awaits the registration promise

Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
```

## Status
DONE
