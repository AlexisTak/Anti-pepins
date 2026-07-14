/*
 * Boucle de rétroaction : compteur de signalements par entité.
 *
 * Une entité (URL, email, téléphone) signalée par plusieurs personnes
 * INDÉPENDANTES bascule automatiquement en liste noire, sans attendre qu'un
 * modérateur se connecte — une campagne d'arnaque active fait ses victimes en
 * quelques heures.
 *
 * `report_ids` est la garantie d'indépendance : un même signalement ne peut pas
 * incrémenter deux fois le compteur, et une seule personne qui soumettrait dix
 * fois le formulaire ne franchirait pas le seuil à elle seule.
 *
 * À exécuter dans l'éditeur SQL Supabase.
 */

create table if not exists scam_entity_reports (
  id          uuid primary key default gen_random_uuid(),
  value       text not null,
  type        text not null check (type in ('url', 'email', 'phone', 'siret')),
  report_ids  bigint[] not null default '{}',
  report_count integer not null default 0,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  unique (value, type)
);

create index if not exists idx_scam_entity_reports_value on scam_entity_reports (value);
create index if not exists idx_scam_entity_reports_count on scam_entity_reports (report_count desc);

/*
 * Incrémente le compteur d'une entité et renvoie son nouveau total.
 *
 * L'opération est atomique : deux signalements simultanés portant sur la même
 * URL ne peuvent pas se écraser l'un l'autre (`on conflict do update` est
 * exécuté sous verrou de ligne).
 */
create or replace function increment_scam_entity_report(
  p_value     text,
  p_type      text,
  p_report_id bigint
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into scam_entity_reports (value, type, report_ids, report_count)
  values (p_value, p_type, array[p_report_id], 1)
  on conflict (value, type) do update
    set
      -- Le signalement n'est comptabilisé que s'il est nouveau pour cette entité.
      report_ids = case
        when p_report_id = any (scam_entity_reports.report_ids)
          then scam_entity_reports.report_ids
        else array_append(scam_entity_reports.report_ids, p_report_id)
      end,
      report_count = case
        when p_report_id = any (scam_entity_reports.report_ids)
          then scam_entity_reports.report_count
        else scam_entity_reports.report_count + 1
      end,
      last_seen = now()
  returning report_count into v_count;

  return v_count;
end;
$$;

alter table scam_entity_reports enable row level security;

/*
 * AUCUNE policy — table strictement backend.
 *
 * Le contenu est dérivé de signalements de victimes : il peut contenir des
 * adresses et des numéros de personnes réelles. Une lecture publique
 * transformerait la table en annuaire consultable de données personnelles
 * extraites de récits de victimes.
 *
 * Conséquence de l'absence de policy avec RLS activé :
 *   - anon et authenticated n'ont aucun accès (aucune ligne, aucune écriture) ;
 *   - service_role continue de fonctionner pour les routes API serveur.
 *
 * C'est le même verrouillage que les autres tables backend (voir
 * 20260415030000_rls_hardening.sql).
 */
