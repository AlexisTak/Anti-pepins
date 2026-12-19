-- Ferme les accès directs ; les routes serveur utilisent déjà service_role.
BEGIN;

ALTER TABLE public.api_key_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can submit a request" ON public.api_key_requests;
REVOKE ALL ON TABLE public.api_key_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.api_key_requests TO service_role;

-- Les fonctions trigger existantes n'ont besoin que des objets natifs et de
-- tables déjà qualifiées dans leur définition.
ALTER FUNCTION public.handle_new_user() SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.update_scams_updated_at() SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.notify_api_key_request() SET search_path = pg_catalog, pg_temp;
REVOKE EXECUTE ON FUNCTION public.notify_api_key_request() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.scam_entity_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.scam_entity_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.scam_entity_reports TO service_role;

CREATE OR REPLACE FUNCTION public.increment_scam_entity_report(
  p_value text,
  p_type text,
  p_report_id bigint
) RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  v_count integer;
BEGIN
  INSERT INTO public.scam_entity_reports AS reports (value, type, report_ids, report_count)
  VALUES (p_value, p_type, ARRAY[p_report_id], 1)
  ON CONFLICT (value, type) DO UPDATE SET
    report_ids = CASE
      WHEN p_report_id = ANY (reports.report_ids) THEN reports.report_ids
      ELSE pg_catalog.array_append(reports.report_ids, p_report_id)
    END,
    report_count = CASE
      WHEN p_report_id = ANY (reports.report_ids) THEN reports.report_count
      ELSE reports.report_count + 1
    END,
    last_seen = pg_catalog.now()
  RETURNING reports.report_count INTO v_count;
  RETURN v_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.increment_scam_entity_report(text, text, bigint)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_scam_entity_report(text, text, bigint)
  TO service_role;

COMMIT;
