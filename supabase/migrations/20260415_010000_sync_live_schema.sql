-- =============================================================================
-- Migration : sync_live_schema
-- Objectif : réaligner une base déjà existante avec le schéma attendu par le code
-- actuel. Cette migration est utile parce que modifier un ancien fichier de création
-- ne change pas les tables déjà présentes dans Supabase.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. reports.scam_type
-- Le front et le backend utilisent maintenant `other`.
-- -----------------------------------------------------------------------------

alter table public.reports
  drop constraint if exists reports_scam_type_check;

alter table public.reports
  add constraint reports_scam_type_check
  check (
    scam_type = any (
      array[
        'phishing',
        'romance',
        'investment',
        'fake-job',
        'identity',
        'fake-shop',
        'lottery',
        'tech-support',
        'harassment',
        'other'
      ]::text[]
    )
  );

-- -----------------------------------------------------------------------------
-- 2. contacts.subject
-- Vérifie les valeurs utilisées par le formulaire de contact.
-- -----------------------------------------------------------------------------

alter table public.contacts
  drop constraint if exists contacts_subject_check;

alter table public.contacts
  add constraint contacts_subject_check
  check (
    subject = any (
      array[
        'question',
        'suggestion',
        'partenariat',
        'media',
        'autre'
      ]::text[]
    )
  );

-- -----------------------------------------------------------------------------
-- 3. temoignages.scam_type
-- Le témoignage conserve `autre` pour rester cohérent avec le formulaire actuel.
-- -----------------------------------------------------------------------------

alter table public.temoignages
  drop constraint if exists temoignages_scam_type_check;

alter table public.temoignages
  add constraint temoignages_scam_type_check
  check (
    scam_type = any (
      array[
        'phishing',
        'romance',
        'fake-shop',
        'investment',
        'tech-support',
        'sms-livraison',
        'lottery',
        'fake-job',
        'identity',
        'harassment',
        'autre'
      ]::text[]
    )
  );

-- -----------------------------------------------------------------------------
-- 4. newsletters.updated_at
-- Garantit une date de mise à jour correcte même sur une base ancienne.
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_newsletter_updated_at on public.newsletter_subscriptions;
create trigger set_newsletter_updated_at
before update on public.newsletter_subscriptions
for each row
execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Index défensifs utiles si la base a été créée avant les migrations récentes
-- -----------------------------------------------------------------------------

create index if not exists idx_contacts_created_at on public.contacts (created_at desc);
create index if not exists idx_newsletter_subscriptions_active on public.newsletter_subscriptions (is_active, subscribed_at desc);
create index if not exists idx_reports_created_at on public.reports (created_at desc);
create index if not exists idx_temoignages_created_at on public.temoignages (created_at desc);
