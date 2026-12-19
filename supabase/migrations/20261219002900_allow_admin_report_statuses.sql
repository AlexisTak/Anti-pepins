-- Étend les états acceptés par les parcours de modération et de réponse.
-- Les valeurs historiques, DEFAULT et NOT NULL sont conservés.
BEGIN;

ALTER TABLE public.reports
  DROP CONSTRAINT reports_status_check,
  ADD CONSTRAINT reports_status_check
    CHECK (status IN ('nouveau', 'en cours', 'traité', 'archivé', 'confirmed', 'replied'));

COMMIT;
