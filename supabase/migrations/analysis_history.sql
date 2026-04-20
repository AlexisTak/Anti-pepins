-- =============================================================================
-- Migration : analysis_history
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Table
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS analysis_history (
  id          TEXT        PRIMARY KEY,                          -- ID généré côté app (ex: uuid)
  input_type  TEXT        NOT NULL,                            -- 'url' | 'email' | 'phone' | 'siret'
  input_value TEXT        NOT NULL,                            -- valeur masquée
  score       INTEGER     NOT NULL CHECK (score >= 0 AND score <= 100),
  risk        TEXT        NOT NULL,                            -- 'low' | 'medium' | 'high' | 'critical'
  scam_types  TEXT[]      NOT NULL DEFAULT '{}',               -- ex: ['phishing', 'spoofing']
  reported    BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 2. Index
-- -----------------------------------------------------------------------------

-- Tri chronologique (lecture par défaut)
CREATE INDEX IF NOT EXISTS idx_analysis_history_created_at
  ON analysis_history (created_at DESC);

-- Filtrage par type d'input
CREATE INDEX IF NOT EXISTS idx_analysis_history_input_type
  ON analysis_history (input_type);

-- Filtrage des signalements
CREATE INDEX IF NOT EXISTS idx_analysis_history_reported
  ON analysis_history (reported)
  WHERE reported = TRUE;



-- -----------------------------------------------------------------------------
-- 3. Row Level Security
-- -----------------------------------------------------------------------------

ALTER TABLE analysis_history ENABLE ROW LEVEL SECURITY;

-- Aucun accès public : toutes les opérations passent par le backend (service_role)
CREATE POLICY "analysis_history_select_none"
  ON analysis_history FOR SELECT USING (FALSE);

CREATE POLICY "analysis_history_insert_none"
  ON analysis_history FOR INSERT WITH CHECK (FALSE);

CREATE POLICY "analysis_history_update_none"
  ON analysis_history FOR UPDATE USING (FALSE);

CREATE POLICY "analysis_history_delete_none"
  ON analysis_history FOR DELETE USING (FALSE);

-- -----------------------------------------------------------------------------
-- 4. Commentaires
-- -----------------------------------------------------------------------------

COMMENT ON TABLE  analysis_history             IS 'Historique des analyses effectuées par l''analyseur anti-fraude.';
COMMENT ON COLUMN analysis_history.id          IS 'Identifiant généré côté application.';
COMMENT ON COLUMN analysis_history.input_type  IS 'Type de la valeur analysée : url, email, phone, siret.';
COMMENT ON COLUMN analysis_history.input_value IS 'Valeur masquée — jamais la donnée brute.';
COMMENT ON COLUMN analysis_history.score       IS 'Score de risque de 0 (sûr) à 100 (Escroquerie certaine).';
COMMENT ON COLUMN analysis_history.risk        IS 'Niveau de risque : low, medium, high, critical.';
COMMENT ON COLUMN analysis_history.scam_types  IS 'Types d''Escroqueries détectés.';
COMMENT ON COLUMN analysis_history.reported    IS 'TRUE si l''analyse a été signalée manuellement.';