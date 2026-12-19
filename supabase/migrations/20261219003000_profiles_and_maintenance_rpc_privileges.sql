-- L'accès de l'application à profiles reste en lecture pour authenticated.
-- Les mises à jour de rôle sont réservées à l'administration serveur.
BEGIN;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS profiles_update_admin_only ON public.profiles;

REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES (id, email, full_name, role, reports_count, last_sign_in_at, created_at, updated_at)
  ON TABLE public.profiles FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO service_role;

-- Les policies de lecture des profils et d'administration continuent d'utiliser
-- is_admin(). Ce helper n'accepte aucun identifiant fourni par le client.
ALTER FUNCTION public.is_admin() SET search_path = pg_catalog, pg_temp;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
ALTER FUNCTION public.handle_auth_user_profile_sync() SET search_path = pg_catalog, pg_temp;

-- Les fonctions de maintenance ne sont pas des RPC clients. Ne rien purger ici.
ALTER FUNCTION public.clean_expired_contacts() SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.clean_expired_abuse_logs() SET search_path = pg_catalog, pg_temp;
ALTER FUNCTION public.clean_expired_audit_logs() SET search_path = pg_catalog, pg_temp;

REVOKE EXECUTE ON FUNCTION public.clean_expired_contacts(),
  public.clean_expired_abuse_logs(), public.clean_expired_audit_logs(), public.hash_ip(text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.clean_expired_contacts(),
  public.clean_expired_abuse_logs(), public.clean_expired_audit_logs(), public.hash_ip(text)
  TO service_role;

-- Les tables SDK sont déjà protégées par RLS ; retirer aussi les grants Data API
-- qui peuvent avoir été accordés par les privilèges par défaut de Supabase.
REVOKE ALL ON TABLE public.api_keys, public.api_key_usage_daily, public.api_key_usage_monthly
  FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES (id, name, key_hash, key_prefix, allowed_domains, allowed_ips, rate_limit,
  quota_daily, quota_monthly, usage_today, usage_this_month, is_active, expires_at, last_used_at, created_at)
  ON TABLE public.api_keys FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES (id, api_key_id, date, request_count)
  ON TABLE public.api_key_usage_daily FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES (id, api_key_id, year_month, request_count)
  ON TABLE public.api_key_usage_monthly FROM PUBLIC, anon, authenticated;

COMMIT;
