## Status: DONE

## Commits
- `feat(android): add useCallScreening hook` — Hook React Native exposant le module natif CallScreening
- `test(android): add useCallScreening tests` — Tests unitaires Jest pour le hook
- `chore(mobile): add Jest testing infrastructure` — Config Jest + deps (@testing-library/react-native, ts-jest, jest)

## Tests
```bash
cd mobile
npm test -- src/hooks/__tests__/useCallScreening.test.ts
```

**Résultat :**
```
PASS src/hooks/__tests__/useCallScreening.test.ts
  useCallScreening
    √ loads state on mount (48 ms)
    √ updates settings (4 ms)

Test Suites: 1 passed, 1 total
Tests:       2 passed, 2 total
```

## Self-Review
**Points forts :**
- Hook conforme au brief Task 2 (toutes les méthodes API implémentées)
- Tests unitaires Jest passent avec mocks appropriés
- Infrastructure de test complète ajoutée (jest.config.js, deps)

**Problèmes trouvés et fixés :**
1. **jest-expo incompatible avec React 19** — La preset `jest-expo` nécessite `@react-native/jest-preset` en peer dependency, mais celui-ci est incompatible avec React 19. Solution : utilisation de `ts-jest` avec config manuelle.
2. **Mock hoisting** — Le mock `expo-modules-core` doit être déclaré avant l'import du hook pour éviter l'erreur "Cannot access before initialization".
3. **ts-jest rootDir** — Erreur TS5011 résolue en explicitant `rootDir: '..'` dans la config ts-jest.

## Concerns
- Le mock `expo-modules-core` dans `src/__mocks__/` n'est pas utilisé car Jest préfère le `jest.mock()` inline dans le test. À nettoyer si besoin.
- Les tests utilisent `@testing-library/react-native` qui est en mode déprécié (warnings console) — fonctionnel mais à surveiller pour les mises à jour futures.
- Aucun test pour les méthodes secondaires (`getBlockedCalls`, `clearBlockedCalls`, `addToWhitelist`, etc.) — à ajouter si la couverture devient insuffisante.
