# Task 1 Reviewer Brief

## Ta mission
Review Task 1 (module natif Kotlin CallScreeningService) — deux verdicts requis :
1. **Spec Compliance** : tous les requirements du plan sont-ils implémentés ?
2. **Code Quality** : le code est-il bien écrit, testé, sans défauts majeurs ?

## Fichiers à lire
1. Brief : `.superpowers/sdd/task-1-brief.md`
2. Report : `.superpowers/sdd/task-1-report.md`
3. Review package : `.superpowers/sdd/task-1-review-package.md`

## Global Constraints (verbatim du plan)
- **Package :** `com.biscuitsia.antipepins`
- **Min SDK :** Android 10 (API 29)
- **Préfixes ARCEP (E.164) :** `+33162`, `+33163`, `+33270`, `+33271`, `+33377`, `+33378`, `+33424`, `+33425`, `+33568`, `+33569`, `+33948`, `+33949`
- **Endpoint sync :** `GET /api/mobile/v1/blacklist/phones` (ETag, E.164 triés)
- **Stockage natif :** SharedPreferences dédié (`anti_pepins_call_screening`)
- **Journal :** 500 entrées max, FIFO
- **Permission :** `ROLE_CALL_SCREENING` via RoleManager (pas de permission manifest)
- **API JS :** `requestScreeningRole()`, `hasScreeningRole()`, `getSettings()`, `setSettings()`, `getBlockedCallLog()`, `clearBlockedCallLog()`, `addToWhitelist()`, `removeFromWhitelist()`, `getWhitelist()`, `setBlacklist()`

## Critères de review

### Spec Compliance
- [ ] Les 12 préfixes ARCEP sont-ils présents dans le service ?
- [ ] Le SharedPreferences utilise-t-il le nom exact `anti_pepins_call_screening` ?
- [ ] Le journal est-il limité à 500 entrées FIFO ?
- [ ] Toutes les 10 fonctions API JS sont-elles exposées ?
- [ ] Le service est-il déclaré dans AndroidManifest avec `BIND_SCREENING_SERVICE` ?
- [ ] Min SDK 29 dans build.gradle ?
- [ ] Package name correct dans tous les fichiers ?

### Code Quality
- [ ] Tests : le build `npx expo prebuild --platform android` passe-t-il ?
- [ ] Gestion d'erreurs : le service laisse-t-il passer en cas d'exception ?
- [ ] Normalisation E.164 correcte (numéros commençant par 0, espaces, etc.) ?
- [ ] Whitelist prioritaire sur les règles de blocage ?
- [ ] Pas d'appel réseau dans le service (100% local) ?
- [ ] Code Kotlin idiomatique (null safety, try/catch, lambdas) ?
- [ ] Plugin TS expose-t-il correctement le service ?

## Format de réponse
```markdown
## Spec Compliance: ✅ | ❌ (missing: ...)

## Code Quality: ✅ | ⚠️ (issues: ...) | ❌ (blocking: ...)

## Findings
- [Severity] Description

## Verdict
Task approved for merge | Needs fixes
```

Severity: Critical (bloque merge), Important (fix requis), Minor (nice-to-have)
