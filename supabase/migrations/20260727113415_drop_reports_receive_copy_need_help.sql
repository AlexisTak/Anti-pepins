-- =============================================================================
-- Migration : drop_reports_receive_copy_need_help
-- Objectif  : Supprimer les colonnes `receive_copy` et `need_help` de la table
--             `public.reports`, car elles ne sont plus collectées ni affichées
--             depuis le retrait des options côté formulaire.
-- =============================================================================

alter table public.reports
  drop column if exists receive_copy;

alter table public.reports
  drop column if exists need_help;
