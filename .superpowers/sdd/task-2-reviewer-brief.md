# Task 2 Reviewer Brief

## Ta mission
Review Task 2 (hook JS `useCallScreening`) — deux verdicts requis :
1. **Spec Compliance** : tous les requirements du plan sont-ils implémentés ?
2. **Code Quality** : le code est-il bien écrit, testé, sans défauts majeurs ?

## Fichiers à lire
1. Brief : `.superpowers/sdd/task-2-brief.md`
2. Report : `.superpowers/sdd/task-2-report.md`
3. Review package : `.superpowers/sdd/task-2-review-package.md`

## Global Constraints (verbatim du plan)
- **API JS :** `requestScreeningRole()`, `hasScreeningRole()`, `getSettings()`, `setSettings()`, `getBlockedCallLog()`, `clearBlockedCallLog()`, `addToWhitelist()`, `removeFromWhitelist()`, `getWhitelist()`, `setBlacklist()`
- Module : `CallScreening` via `expo-modules-core`

## Critères de review

### Spec Compliance
- [ ] Les 10 méthodes API sont-elles exposées ?
- [ ] Hook retourne `hasRole`, `settings`, `loading`, `error`, `requestRole`, `updateSettings`, `getBlockedCalls`, `clearBlockedCalls`, `addToWhitelist`, `removeFromWhitelist`, `getWhitelist`, `setBlacklist`, `refresh`
- [ ] Tests unitaires présents et passent

### Code Quality
- [ ] Gestion d'erreurs (try/catch, error state)
- [ ] Effet de chargement au mount
- [ ] Mock approprié pour Jest
- [ ] Code TypeScript propre (types explicites)

## Format de réponse
Écris dans `.superpowers/sdd/task-2-review.md`

```markdown
## Spec Compliance: ✅ | ❌ (missing: ...)

## Code Quality: ✅ | ⚠️ (issues: ...) | ❌ (blocking: ...)

## Findings
- [Severity] Description

## Verdict
Task approved for merge | Needs fixes
```

Severity: Critical (bloque merge), Important (fix requis), Minor (nice-to-have)
