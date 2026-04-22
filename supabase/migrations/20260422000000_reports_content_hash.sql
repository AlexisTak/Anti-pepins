-- Déduplication des signalements via un hash MD5 du contenu
-- Évite les doublons exacts soumis plusieurs fois

ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS content_hash TEXT GENERATED ALWAYS AS (
    md5(lower(trim(regexp_replace(description, '\s+', ' ', 'g'))))
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_reports_content_hash ON reports (content_hash);

COMMENT ON COLUMN reports.content_hash IS
  'Hash MD5 de la description — utilisé pour détecter les signalements en doublon exact.';
