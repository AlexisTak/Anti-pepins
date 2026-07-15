## Status: DONE

## Commits
- `docs(mobile): documente Protection appels (Android)` — ajouté section "Protection appels (Android)" dans `mobile/README.md`

## Contenu ajouté

**Section "Protection appels (Android)"** dans `mobile/README.md` :

- Description de la fonctionnalité (blocage natif via `CallScreeningService`)
- Liste des 12 préfixes ARCEP bloqués : `0162`, `0163`, `0270`, `0271`, `0377`, `0378`, `0424`, `0425`, `0568`, `0569`, `0948`, `0949`
- Instructions d'activation (onglet Protection → toggle → permission `ROLE_CALL_SCREENING`)
- Limites documentées (VoIP in-app non bloquée, Android uniquement, un seul app par appareil)
- Tests manuels requis (device Android physique, pas de simulateur)
- Références aux fichiers associés (hook, écran, task background, module natif)

## Self-Review

**Points forts :**
- Documentation concise et alignée sur le brief (task-6-brief.md)
- Préfixes ARCEP listés explicitement — utile pour les utilisateurs français
- Limites clairement appelées out (VoIP, Android-only, single-app constraint)
- Tests manuels explicités — évite les confusions dev (simulator ≠ device)
- Références fichiers techniques — permet d'approfondir si besoin

**Respect du format :**
- Section ajoutée après "Endpoints backend consommés" (logique : la sync blacklist est utilisée par la Protection appels)
- Ton cohérent avec le reste du README (français, technique mais accessible)

## Concerns

- Aucun — task purement documentaire, pas de code modifié
- À vérifier : s'assurer que le README est à jour après merge de la PR (conflits possibles si d'autres modifs en parallèle)
