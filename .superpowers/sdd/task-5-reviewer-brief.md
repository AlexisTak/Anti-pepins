# Task 5 Reviewer Brief

## Ta mission
Review Task 5 (background sync) — deux verdicts requis :
1. **Spec Compliance** : tous les requirements du plan sont-ils implémentés ?
2. **Code Quality** : le code est-il bien écrit, testé, sans défauts majeurs ?

## Fichiers à lire
1. Brief : `.superpowers/sdd/task-5-brief.md`
2. Report : `.superpowers/sdd/task-5-report.md`
3. Review package : `.superpowers/sdd/task-5-review-package.md`

## Critères de review

### Spec Compliance
- [ ] `expo-background-task` installé
- [ ] Tâche background créée (`call-blacklist-sync.ts`)
- [ ] Tâche enregistrée dans `App.tsx` au lancement
- [ ] Période 24h (86400s)
- [ ] Utilise `syncCallBlacklist()` (Task 4)
- [ ] Échec silencieux

### Code Quality
- [ ] Pattern Expo officiel (`TaskManager.defineTask` + `BackgroundTask.registerTaskAsync`)
- [ ] Gestion d'erreurs (try/catch, log)
- [ ] Code minimal et focalisé

## Format de réponse
Écris dans `.superpowers/sdd/task-5-review.md`

```markdown
## Spec Compliance: ✅ | ❌ (missing: ...)

## Code Quality: ✅ | ⚠️ (issues: ...) | ❌ (blocking: ...)

## Findings
- [Severity] Description

## Verdict
Task approved for merge | Needs fixes
```

Severity: Critical (bloque merge), Important (fix requis), Minor (nice-to-have)
