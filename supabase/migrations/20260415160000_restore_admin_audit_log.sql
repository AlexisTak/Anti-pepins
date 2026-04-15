-- =============================================================================
-- Migration : restore_admin_audit_log
-- Objectif  : Recréer la table admin_audit_log supprimée par erreur dans
--             20260415120000_cleanup_redundant_tables.sql.
--             Le code (lib/admin-audit.ts) l'utilise pour journaliser les
--             actions admin (reply, delete, chat.clear).
-- =============================================================================

-- 1. Recréer la table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  action     TEXT        NOT NULL,
  target     TEXT        NOT NULL,
  details    JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Index pour le tri chronologique et le filtrage par action
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created_at
  ON public.admin_audit_log (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_log_action
  ON public.admin_audit_log (action);

-- 3. RLS — table uniquement accessible via service_role (backend)
-- -----------------------------------------------------------------------------
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_audit_log_deny_anon"      ON public.admin_audit_log;
DROP POLICY IF EXISTS "admin_audit_log_deny_auth"       ON public.admin_audit_log;
DROP POLICY IF EXISTS "admin_audit_log_service_insert"  ON public.admin_audit_log;
DROP POLICY IF EXISTS "admin_audit_log_service_select"  ON public.admin_audit_log;

-- Deny anon & authenticated (service_role bypasses RLS by default)
CREATE POLICY "admin_audit_log_deny_anon"
  ON public.admin_audit_log
  AS RESTRICTIVE
  FOR ALL
  TO anon
  USING (false);

CREATE POLICY "admin_audit_log_deny_auth"
  ON public.admin_audit_log
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (false);

-- 4. Auto-purge des entrées > 1 an (RGPD)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.clean_expired_audit_logs()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  WITH deleted_rows AS (
    DELETE FROM public.admin_audit_log
    WHERE created_at < NOW() - INTERVAL '1 year'
    RETURNING 1
  )
  SELECT COUNT(*) INTO deleted_count FROM deleted_rows;
  RETURN deleted_count;
END;
$$;

COMMENT ON TABLE public.admin_audit_log IS 'Journal d''audit des actions administratives (reply, delete, chat.clear).';
COMMENT ON FUNCTION public.clean_expired_audit_logs() IS 'Purge les entrées d''audit de plus d''un an (RGPD).';
