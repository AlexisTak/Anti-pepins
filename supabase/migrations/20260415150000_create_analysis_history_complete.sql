-- =============================================================================
-- Migration : create_analysis_history_complete
-- Objectif  : Créer la table analysis_history avec tous ses champs,
--             ses index, RLS activé et les politiques pour le service_role.
--
-- ➡ À exécuter dans : Supabase Dashboard → SQL Editor
-- =============================================================================

-- 1. Créer la table si elle n'existe pas
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.analysis_history (
  id              TEXT        PRIMARY KEY,
  input_type      TEXT        NOT NULL CHECK (input_type = ANY (ARRAY['url','email','phone','siret','message','text']::text[])),
  input_value     TEXT        NOT NULL,
  score           INTEGER     NOT NULL CHECK (score >= 0 AND score <= 100),
  risk            TEXT        NOT NULL CHECK (risk = ANY (ARRAY['safe','low','suspicious','dangerous','critical']::text[])),
  scam_types      TEXT[]      NOT NULL DEFAULT '{}',
  reported        BOOLEAN     NOT NULL DEFAULT FALSE,
  is_scam         BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Corriger la contrainte risk si la table existait avec les mauvaises valeurs
-- -----------------------------------------------------------------------------
ALTER TABLE public.analysis_history
  DROP CONSTRAINT IF EXISTS analysis_history_risk_check;

ALTER TABLE public.analysis_history
  ADD CONSTRAINT analysis_history_risk_check
  CHECK (risk = ANY (ARRAY['safe','low','suspicious','dangerous','critical']::text[]));

-- Corriger la contrainte input_type pour inclure message et text
ALTER TABLE public.analysis_history
  DROP CONSTRAINT IF EXISTS analysis_history_input_type_check;

ALTER TABLE public.analysis_history
  ADD CONSTRAINT analysis_history_input_type_check
  CHECK (input_type = ANY (ARRAY['url','email','phone','siret','message','text']::text[]));

-- 3. Ajouter is_scam si la table existait déjà sans la colonne
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name   = 'analysis_history'
      AND column_name  = 'is_scam'
  ) THEN
    ALTER TABLE public.analysis_history
      ADD COLUMN is_scam BOOLEAN NOT NULL DEFAULT FALSE;
  END IF;
END
$$;

-- Recalculer is_scam sur les lignes existantes
UPDATE public.analysis_history
SET is_scam = (score >= 60)
WHERE is_scam = FALSE AND score >= 60;

-- 3. Index
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_analysis_history_created_at
  ON public.analysis_history (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analysis_history_input_type
  ON public.analysis_history (input_type);

CREATE INDEX IF NOT EXISTS idx_analysis_history_reported
  ON public.analysis_history (reported)
  WHERE reported = TRUE;

CREATE INDEX IF NOT EXISTS idx_analysis_history_is_scam
  ON public.analysis_history (is_scam);

CREATE INDEX IF NOT EXISTS idx_analysis_history_value_type
  ON public.analysis_history (input_value, input_type);

-- 4. Activer RLS
-- -----------------------------------------------------------------------------
ALTER TABLE public.analysis_history ENABLE ROW LEVEL SECURITY;

-- 5. Supprimer les anciennes politiques si elles existent (idempotent)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "analysis_history_insert_service_role" ON public.analysis_history;
DROP POLICY IF EXISTS "analysis_history_select_service_role" ON public.analysis_history;
DROP POLICY IF EXISTS "analysis_history_update_service_role" ON public.analysis_history;

-- 6. Créer les politiques pour le backend (service_role)
-- -----------------------------------------------------------------------------
CREATE POLICY "analysis_history_insert_service_role"
  ON public.analysis_history
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "analysis_history_select_service_role"
  ON public.analysis_history
  FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "analysis_history_update_service_role"
  ON public.analysis_history
  FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Les utilisateurs anonymes/authentifiés n'ont aucun accès (refus implicite)
