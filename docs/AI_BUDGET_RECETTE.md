# Mise en recette du plafond IA

> **Archive.** Ce document décrit l’ancienne architecture avec base et Redis. Ne pas appliquer ses étapes au nouveau déploiement. Voir [la recette actuelle](./RECETTE_PUBLICATION.md).

## Configuration

- `AI_DAILY_CALL_LIMIT` : nombre maximal de réservations d’appels fournisseur par jour UTC, entier strictement positif.
- `AI_MAX_CONCURRENT_CALLS` : nombre maximal de baux actifs à la fois, entier strictement positif.
- `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` : renseigner via le coffre de l’environnement, jamais dans le dépôt. Utiliser un Redis isolé pour la recette. Les instances qui partagent le même budget doivent utiliser le même Redis et les mêmes limites.

Lorsque les deux limites sont absentes, l’ancien comportement sans plafond reste actif. Lorsqu’au moins une limite est définie, une configuration incomplète ou une panne Redis bloque les appels protégés. Activer les limites en recette avant le déploiement. Un appel refusé par le fournisseur consomme la réservation ; une nouvelle tentative transporte sa propre réservation. Les appels sans émission (cache, règles locales) n’en consomment pas. Le budget compte les tentatives HTTP protégées et non les jetons, les coûts en euros ou les sous-appels internes au fournisseur.

Les baux expirent après 120 s si l’instance ne les libère pas. Les appels fournisseur doivent appliquer un délai réseau inférieur à cette durée. Une erreur de libération ne provoque pas de nouvelle requête. Chaque opération Redis utilise un délai de 2 s sans reprise automatique.

## Signaux à collecter

Filtrer les logs JSON par `event` :

| Événement | Action |
|---|---|
| `ai_budget_daily_threshold` | Déclenchements à 50 %, 80 % et 100 % ; inspecter les champs numériques `thresholds`, `used`, `limit`. Plusieurs seuils peuvent être émis ensemble pour une petite limite. |
| `ai_budget_concurrency_saturated` | Examiner le débit et la latence. Pour limiter le volume, Redis regroupe à une alerte par minute UTC. |
| `ai_budget_unavailable` | Alerter sur `configuration_unavailable` et `store_unavailable`. Sur `release_failed`, vérifier les incidents Redis et l’expiration des baux. Au plus une ligne par motif et par minute dans chaque processus. |

Ces événements n’incluent ni entrée utilisateur, ni identifiant de bail, ni secret. Il faut configurer et tester l’acheminement des alertes, qui n’est pas livré avec les logs.

## Vérifications avant production

1. Sur un Redis de recette, utiliser temporairement des limites basses et des appels simulés. Vérifier le refus à la limite du jour, les renouvellements à minuit UTC et la coordination entre deux instances.
2. Bloquer provisoirement la réponse d’un appel simulé, vérifier le refus de concurrence, puis vérifier la libération après succès et après erreur. Confirmer l’expiration d’un bail orphelin et le basculement sûr quand Redis ne répond pas.
3. Vérifier la réception des alertes de seuil, de saturation et d’indisponibilité, et le comportement dégradé du parcours web/SDK.
4. Si plusieurs versions d’instances partagent le même Redis, vérifier que les limites sont cohérentes et que les chemins appelant le fournisseur ont tous la réservation active avant de considérer le plafond opérationnel.
