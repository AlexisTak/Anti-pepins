-- Add is_scam boolean field to analysis_history
-- is_scam = true if score >= 60 (indicates likely scam)

ALTER TABLE analysis_history 
ADD COLUMN is_scam BOOLEAN NOT NULL DEFAULT FALSE;

-- Populate is_scam based on existing score
UPDATE analysis_history 
SET is_scam = (score >= 60);

-- Create index for quick filtering
CREATE INDEX idx_analysis_history_is_scam 
ON analysis_history(is_scam);
