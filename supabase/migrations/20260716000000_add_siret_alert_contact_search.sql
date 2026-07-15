-- Résultat d'une recherche de contact (téléphone/email public) pour une
-- entreprise dont l'identité circule dans une arnaque SIRET/SIREN.
-- Déclenchée à la demande par un admin depuis /admin/siret, pas
-- automatiquement à chaque alerte (coût d'appel IA + recherche web).

ALTER TABLE public.siret_misuse_alerts
  ADD COLUMN IF NOT EXISTS found_phone         text,
  ADD COLUMN IF NOT EXISTS found_email         text,
  ADD COLUMN IF NOT EXISTS contact_search_note text,
  ADD COLUMN IF NOT EXISTS contact_sources     text[],
  ADD COLUMN IF NOT EXISTS contact_searched_at timestamptz;
