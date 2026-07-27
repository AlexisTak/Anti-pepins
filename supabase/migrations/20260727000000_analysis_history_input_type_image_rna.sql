-- Aligne analysis_history_input_type_check sur l'union AnalyzableType
-- (lib/analyzer/types.ts).
--
-- La contrainte s'était figée sur six valeurs pendant que le type applicatif en
-- gagnait deux. Symptôme observé en production sur /api/analyze :
--
--   23514: new row for relation "analysis_history" violates check constraint
--          "analysis_history_input_type_check"
--          Failing row contains (..., image, [image sans texte détecté], ...)
--
-- L'analyse aboutissait côté utilisateur — seule la persistance de l'historique
-- échouait, ce qui rendait la panne silencieuse hors des logs.
--
-- 'rna' est ajouté au même titre : absent de la contrainte, présent dans le
-- type depuis autant de temps, et pas encore rencontré en production.
-- -----------------------------------------------------------------------------

ALTER TABLE public.analysis_history
  DROP CONSTRAINT IF EXISTS analysis_history_input_type_check;
ALTER TABLE public.analysis_history
  ADD CONSTRAINT analysis_history_input_type_check
  CHECK (input_type = ANY (ARRAY['url','email','phone','siret','message','text','rna','image']::text[]));
