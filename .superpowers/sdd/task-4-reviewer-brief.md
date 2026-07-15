# Task 4 Reviewer Brief

## Ta mission
Review Task 4 (sync blacklist) — deux verdicts requis :
1. **Spec Compliance** : tous les requirements du plan sont-ils implémentés ?
2. **Code Quality** : le code est-il bien écrit, testé, sans défauts majeurs ?

## Fichiers à lire
1. Brief : `.superpowers/sdd/task-4-brief.md`
2. Report : `.superpowers/sdd/task-4-report.md`
3. Review package : `.superpowers/sdd/task-4-review-package.md`

## Critères de review

### Spec Compliance
- [ ] `syncCallBlacklist()` fetch `GET /api/mobile/v1/blacklist/phones`
- [ ] Gestion ETag (`If-None-Match`, stockage AsyncStorage)
- [ ] 304 → skip, 200 → `CallScreening.setBlacklist(numbers)`
- [ ] Échec silencieux (log console, pas d'exception)
- [ ] `getLastSyncTime()` implémenté
- [ ] Appel dans `App.tsx` au mount

### Code Quality
- [ ] Tests unitaires (mock fetch + AsyncStorage + CallScreening)
- [ ] Types TypeScript corrects
- [ ] Gestion d'erreurs (try/catch)

## Format de réponse
Écris dans `.superpowers/sdd/task-4-review.md`

```markdown
## Spec Compliance: ✅ | ❌ (missing: ...)

## Code Quality: ✅ | ⚠️ (issues: ...) | ❌ (blocking: ...)

## Findings
- [Severity] Description

## Verdict
Task approved for merge | Needs fixes
```

Severity: Critical (bloque merge), Important (fix requis), Minor (nice-to-have)
