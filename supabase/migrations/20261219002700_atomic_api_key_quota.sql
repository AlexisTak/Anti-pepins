-- Réservation des deux quotas en une transaction, par clé, en UTC.
BEGIN;

CREATE OR REPLACE FUNCTION public.reserve_api_key_quota(p_api_key_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  v_key public.api_keys%ROWTYPE;
  v_now timestamptz;
  v_utc timestamp;
  v_date date;
  v_month text;
  v_daily integer;
  v_monthly integer;
BEGIN
  -- Sérialise les demandes concurrentes de cette clé, y compris au premier appel.
  SELECT keys.* INTO v_key
    FROM public.api_keys AS keys
    WHERE keys.id = p_api_key_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RETURN 'unavailable_key';
  END IF;

  v_now := pg_catalog.clock_timestamp();
  IF NOT v_key.is_active OR (v_key.expires_at IS NOT NULL AND v_key.expires_at <= v_now) THEN
    RETURN 'unavailable_key';
  END IF;

  v_utc := pg_catalog.timezone('UTC', v_now);
  v_date := v_utc::date;
  v_month := pg_catalog.to_char(v_utc, 'YYYY-MM');
  SELECT COALESCE((
    SELECT daily.request_count FROM public.api_key_usage_daily AS daily
    WHERE daily.api_key_id = p_api_key_id AND daily.date = v_date
  ), 0) INTO v_daily;
  SELECT COALESCE((
    SELECT monthly.request_count FROM public.api_key_usage_monthly AS monthly
    WHERE monthly.api_key_id = p_api_key_id AND monthly.year_month = v_month
  ), 0) INTO v_monthly;

  IF v_daily >= v_key.quota_daily THEN
    RETURN 'daily_exceeded';
  END IF;
  IF v_monthly >= v_key.quota_monthly THEN
    RETURN 'monthly_exceeded';
  END IF;

  INSERT INTO public.api_key_usage_daily AS daily (api_key_id, date, request_count)
  VALUES (p_api_key_id, v_date, 1)
  ON CONFLICT (api_key_id, date) DO UPDATE SET request_count = daily.request_count + 1
  RETURNING daily.request_count INTO v_daily;

  INSERT INTO public.api_key_usage_monthly AS monthly (api_key_id, year_month, request_count)
  VALUES (p_api_key_id, v_month, 1)
  ON CONFLICT (api_key_id, year_month) DO UPDATE SET request_count = monthly.request_count + 1
  RETURNING monthly.request_count INTO v_monthly;

  UPDATE public.api_keys
    SET usage_today = v_daily, usage_this_month = v_monthly, last_used_at = v_now
    WHERE id = p_api_key_id;

  RETURN 'reserved';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reserve_api_key_quota(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_api_key_quota(uuid) TO service_role;

COMMIT;
