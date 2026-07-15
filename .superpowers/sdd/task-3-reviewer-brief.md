# Task 3 Reviewer Brief

## Ta mission
Review Task 3 (écran "Protection appels") — deux verdicts requis :
1. **Spec Compliance** : tous les requirements du plan sont-ils implémentés ?
2. **Code Quality** : le code est-il bien écrit, testé, sans défauts majeurs ?

## Fichiers à lire
1. Brief : `.superpowers/sdd/task-3-brief.md`
2. Report : `.superpowers/sdd/task-3-report.md`
3. Review package : `.superpowers/sdd/task-3-review-package.md`

## Critères de review

### Spec Compliance
- [ ] Toggle principal avec demande de rôle si absent
- [ ] Règles de blocage (ARCEP + blacklist) avec toggles individuels
- [ ] Journal des appels bloqués avec bouton "Débloquer"
- [ ] Liste blanche avec bouton "Rebloquer"
- [ ] Carte explicative (limites VoIP, traitement local)
- [ ] UI dark mode alignée sur le thème existant

### Code Quality
- [ ] Hook `useCallScreening` utilisé correctement
- [ ] Gestion des états (loading, error, busy)
- [ ] Alertes de confirmation (effacer journal)
- [ ] Code React Native idiomatique
- [ ] Styles cohérents avec le reste de l'app

## Format de réponse
Écris dans `.superpowers/sdd/task-3-review.md`

```markdown
## Spec Compliance: ✅ | ❌ (missing: ...)

## Code Quality: ✅ | ⚠️ (issues: ...) | ❌ (blocking: ...)

## Findings
- [Severity] Description

## Verdict
Task approved for merge | Needs fixes
```

Severity: Critical (bloque merge), Important (fix requis), Minor (nice-to-have)
