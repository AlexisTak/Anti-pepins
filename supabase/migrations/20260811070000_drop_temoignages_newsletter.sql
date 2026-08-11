/*
 * Suppression des fonctionnalités Témoignages et Newsletter.
 *
 * Les pages publiques (/temoignage), les routes API (/api/temoignage,
 * /api/newsletter, /api/admin/temoignages, /api/admin/newsletter) et la
 * section admin correspondante sont retirées côté application. Cette
 * migration retire les tables associées, devenues orphelines.
 *
 * ⚠️  MIGRATION DESTRUCTIVE ET IRRÉVERSIBLE
 * ─────────────────────────────────────────
 * `temoignages` contient des témoignages de victimes (prénom, âge, récit).
 * `newsletter_subscriptions` contient des adresses email d'abonnés.
 * Leur suppression est définitive.
 *
 * Pour exporter avant suppression :
 *   copy (select * from public.temoignages) to stdout with csv header;
 *   copy (select * from public.newsletter_subscriptions) to stdout with csv header;
 *
 * À exécuter dans l'éditeur SQL Supabase.
 */

-- 1. Tables applicatives.
drop table if exists public.temoignages cascade;
drop table if exists public.newsletter_subscriptions cascade;

-- 2. `clean_expired_abuse_logs()` supprimait aussi les témoignages expirés.
--    Sans ce correctif, la fonction échouerait à la prochaine exécution en
--    référençant une table qui n'existe plus.
create or replace function public.clean_expired_abuse_logs()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  reports_deleted integer := 0;
begin
  with deleted_reports as (
    delete from public.reports
    where expires_at < now()
    returning 1
  )
  select count(*) into reports_deleted from deleted_reports;

  return reports_deleted;
end;
$$;

comment on function public.clean_expired_abuse_logs() is 'Supprime les reports expirés et renvoie le nombre de lignes supprimées.';
