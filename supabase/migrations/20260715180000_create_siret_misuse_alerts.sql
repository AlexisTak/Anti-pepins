-- Alertes d'usurpation SIRET/SIREN : quand un numéro analysé appartient
-- réellement à une entreprise (registre SIRENE) mais que le nom fourni par
-- l'analyste ne correspond pas au nom officiel, l'entreprise réelle voit son
-- numéro circuler dans une arnaque à son insu. On garde ses coordonnées
-- publiques (registre SIRENE, pas de donnée personnelle) pour pouvoir la
-- contacter et la prévenir.

CREATE TABLE IF NOT EXISTS public.siret_misuse_alerts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id      text NOT NULL,
  siren            text NOT NULL,
  siret            text,
  company_name     text NOT NULL,
  company_address  text,
  legal_form       text,
  creation_date    text,
  claimed_name     text NOT NULL,
  similarity       integer NOT NULL,
  contacted        boolean NOT NULL DEFAULT false,
  notes            text,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS siret_misuse_alerts_created_at_idx
  ON public.siret_misuse_alerts (created_at DESC);

CREATE INDEX IF NOT EXISTS siret_misuse_alerts_contacted_idx
  ON public.siret_misuse_alerts (contacted, created_at DESC);

-- RLS : accès uniquement via le service role (routes API serveur / admin).
-- Aucune policy pour anon/authenticated — même verrouillage que les autres
-- tables backend (voir 20260415030000_rls_hardening.sql).
ALTER TABLE public.siret_misuse_alerts ENABLE ROW LEVEL SECURITY;
