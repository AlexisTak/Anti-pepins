/*
 * Suppression du chat d'assistance.
 *
 * Anti-Pépins ne traite plus les dossiers individuels : la plateforme analyse,
 * informe, et oriente vers les associations et services spécialisés. Le chat
 * avec les bénévoles n'a donc plus d'objet, et le conserver reviendrait à
 * stocker sans finalité des données personnelles de victimes — ce que le RGPD
 * interdit (principe de limitation de la conservation, art. 5.1.e).
 *
 * ⚠️  MIGRATION DESTRUCTIVE ET IRRÉVERSIBLE
 * ─────────────────────────────────────────
 * Tout l'historique des conversations est définitivement perdu.
 *
 * AVANT D'EXÉCUTER, vérifiez que :
 *   1. Aucune conversation ne doit être archivée (obligation légale,
 *      procédure en cours, demande d'accès RGPD non traitée) ;
 *   2. Une sauvegarde a été prise si le moindre doute subsiste — Supabase
 *      propose un export depuis Database > Backups ;
 *   3. Le code applicatif référençant ces tables est bien déployé sans elles
 *      (les hooks, routes /api/admin/chat et composants ont été supprimés).
 *
 * Pour ne conserver qu'un export avant suppression :
 *   copy (select * from public.chat_messages) to stdout with csv header;
 *
 * À exécuter dans l'éditeur SQL Supabase.
 */

-- `cascade` retire aussi les policies RLS et les contraintes qui en dépendent.
drop table if exists public.chat_messages cascade;
drop table if exists public.chat_sessions cascade;
