-- Accepte les analyses incomplètes sans les assimiler à un verdict rassurant.
BEGIN;

ALTER TABLE public.analysis_history
  DROP CONSTRAINT IF EXISTS analysis_history_risk_check,
  ADD CONSTRAINT analysis_history_risk_check
    CHECK (risk IN ('uncertain', 'safe', 'low', 'suspicious', 'dangerous', 'critical'));

COMMIT;
