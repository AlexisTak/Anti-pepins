# Supabase : recette et réconciliation des migrations

> **Archive.** Ce document décrit l’ancienne architecture avec base et Redis. Ne pas appliquer ses étapes au nouveau déploiement. Voir [la recette actuelle](./RECETTE_PUBLICATION.md).

Le contrôle local utilise PGlite 0.6.3 sur une base PostgreSQL en mémoire. Il ne lit aucun identifiant de connexion et ne donne aucun accès à Supabase. Les rôles, le schéma `auth` et les enregistrements sont fictifs. L’outil nécessite une copie locale de PGlite, soit dans le projet, soit fournie avec `AUDIT_PGLITE_MODULE` (chemin du module installé).

## Contrôles locaux

```powershell
node scripts/verify-audit-migrations.mjs
node scripts/verify-audit-migrations.mjs --historique
node scripts/verify-audit-migrations.mjs --candidat-colonnes-legacy
```

- **Sans option :** applique les quatre migrations d’audit sur des tables de départ créées par leurs migrations réelles. Contrôle les droits déclarés des rôles, la conservation de l’historique, le verdict `uncertain`, les écritures légitimes du serveur, les quotas SDK et leurs refus sans consommation en exécution séquentielle.
- **`--historique` :** rejoue, sans les réécrire, toutes les migrations SQL numérotées à la racine de `supabase/migrations/`, dans l’ordre des noms. Le premier échec arrête le test et produit un code de sortie non nul. Le script vérifie aussi la conservation des quatre statuts historiques, l’écriture et la relecture de `confirmed` et `replied`, ainsi que le rejet d’un état inconnu avec des signalements fictifs. Les SQL non numérotés et sous-dossiers ne font pas partie de cette preuve.
- **`--candidat-colonnes-legacy` :** compare trois bases éphémères : le SQL d’origine sur une fixture possédant les quatre colonnes legacy, le candidat sur cette même fixture et le candidat sur une base vierge. Compare immédiatement après la migration visée et en fin de chaîne les tables et droits, colonnes, contraintes, index, politiques RLS et fonctions. Le contrôle vérifie aussi que la migration visée conserve la ligne fictive et ses champs non supprimés. Seul ce mode reconstruit en mémoire le diff exact des quatre clauses ; il ne modifie aucun fichier ni ne neutralise les autres erreurs.

## Cause et correction locale

Le SQL d’origine de `20260415110903_remote_schema.sql` tentait de supprimer les colonnes `admin_id`, `message_id`, `session_id` et `user_agent` de `public.admin_audit_log`. La migration initiale crée cette même table sans ces colonnes. Le rejeu vierge s’arrêtait donc sur `admin_id`. La correction ajoute uniquement `IF EXISTS` aux quatre suppressions, sans changer l’identifiant de migration ni les opérations sur les autres tables. Si les colonnes existent, le résultat reste celui du SQL d’origine ; si elles sont déjà absentes, l’état demandé est déjà atteint.

La migration additive `20261219002900_allow_admin_report_statuses.sql` aligne la contrainte `reports_status_check` sur les états utilisés par l’administration : elle conserve `nouveau`, `en cours`, `traité` et `archivé`, ajoute `confirmed` et `replied`, et ne met à jour aucune ligne. La valeur par défaut et le caractère obligatoire de la colonne ne changent pas. En recette, vérifier le schéma effectivement présent et appliquer cette version avant de s’appuyer sur ces écritures depuis l’application.

La migration additive `20261219003000_profiles_and_maintenance_rpc_privileges.sql` ferme les écritures Direct API sur `profiles`, maintient la lecture authenticated sous RLS (soi-même ou administrateur) et laisse les écritures serveur autorisées. Le rôle ne change pas via le flux normal de synchronisation Auth. Elle réserve aussi les fonctions SQL de purge et la lecture directe des tables de clés/quotas aux chemins serveur. Le contrôle `--historique` vérifie les privilèges déclarés et les lectures légitimes avec des comptes fictifs, sans exécuter de purge. En recette, vérifier les droits effectifs et le rôle du planificateur existant avant de déployer.

## Réconciliation d’un environnement existant

1. **Inventorier avant toute modification.** Faire confirmer l’environnement et le droit d’accès. Comparer les versions recensées dans le journal de migrations et le schéma réellement présent avec l’état attendu. Inclure au minimum les tables, colonnes, contraintes, index, fonctions et leurs permissions, rôles, RLS, extensions et tâches planifiées utiles. Un journal de versions seul ne prouve pas l’équivalence du schéma.
2. **Recetter séparément les deux chemins.** Sur une instance Supabase jetable et sans données réelles : démarrer d’une base vide, puis répéter sur une base séparée représentative de l’état précédent. Vérifier également PostgREST et les rôles réels, la soumission SDK, l’historique incertain, les quiz et les quotas sur plusieurs connexions. PGlite ne prouve ni le comportement des services Supabase ni la concurrence interconnexions.
3. **Ne pas réappliquer l’historique sur une base existante.** La migration historique `20260415120000_cleanup_redundant_tables.sql` supprime notamment `admin_audit_log` ; une migration suivante recrée la table sans restaurer son contenu. Si une version manque ou diverge dans un environnement non jetable, ne pas la déclarer appliquée et ne pas la rejouer par défaut. Faire examiner les différences, prévoir une sauvegarde et une restauration testée, puis préparer, si besoin, une migration de réparation **nouvelle, ciblée et en avant**, validée sur une copie de recette.
4. **Décider de la baseline séparément si nécessaire.** Pour une future baseline, partir d’un export de schéma seul, autorisé et contrôlé (sans secrets ni lignes de production), vérifier sa correspondance avec le projet existant puis comparer le résultat « baseline + nouvelles migrations » au schéma témoin. Une baseline concerne le démarrage de nouvelles instances ; elle ne remplace ni ne modifie par défaut le journal des projets existants.

Aucune modification de journal ni migration distante n’est réalisée par le script ou par cette recette locale.
