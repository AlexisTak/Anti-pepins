-- =============================================================================
-- Migration : consolidate_analysis_history
-- Objectif  : Résoudre les conflits entre les fichiers de migration non-numérotés
--             (analysis_history.sql, add_verification_count.sql) et les migrations
--             numérotées (130000, 140000, 150000).
--
-- Ce fichier :
--   1. Supprime les politiques RLS "deny all" créées par analysis_history.sql
--      (qui bloquent anon/auth mais sont inutiles puisque service_role bypass RLS)
--   2. S'assure que verification_count existe
--   3. Corrige les contraintes pour correspondre au code applicatif
--   4. Ajoute les politiques RLS pour les tables qui en manquent
-- =============================================================================

-- 1. Supprimer les politiques "deny all" redondantes de analysis_history.sql
-- Le service_role bypass RLS, donc ces politiques ne sont pas nécessaires
-- et créent de la confusion
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "analysis_history_select_none" ON public.analysis_history;
DROP POLICY IF EXISTS "analysis_history_insert_none" ON public.analysis_history;
DROP POLICY IF EXISTS "analysis_history_update_none" ON public.analysis_history;
DROP POLICY IF EXISTS "analysis_history_delete_none" ON public.analysis_history;

-- 2. S'assurer que verification_count existe (de add_verification_count.sql)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name   = 'analysis_history'
      AND column_name  = 'verification_count'
  ) THEN
    ALTER TABLE public.analysis_history
      ADD COLUMN verification_count INTEGER NOT NULL DEFAULT 1;
  END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_analysis_history_input_verification
  ON public.analysis_history (input_value, input_type, verification_count);

-- 3. S'assurer que les contraintes correspondent au code applicatif
-- -----------------------------------------------------------------------------
ALTER TABLE public.analysis_history
  DROP CONSTRAINT IF EXISTS analysis_history_risk_check;
ALTER TABLE public.analysis_history
  ADD CONSTRAINT analysis_history_risk_check
  CHECK (risk = ANY (ARRAY['safe','low','suspicious','dangerous','critical']::text[]));

ALTER TABLE public.analysis_history
  DROP CONSTRAINT IF EXISTS analysis_history_input_type_check;
ALTER TABLE public.analysis_history
  ADD CONSTRAINT analysis_history_input_type_check
  CHECK (input_type = ANY (ARRAY['url','email','phone','siret','message','text']::text[]));

-- 4. Politiques RLS pour chat_messages (service_role only)
-- Les routes API utilisent service_role, qui bypass RLS par défaut.
-- Ajout de politiques "deny" explicites pour anon/authenticated par sécurité.
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'chat_messages'
      AND policyname = 'chat_messages_deny_anon'
  ) THEN
    CREATE POLICY "chat_messages_deny_anon"
      ON public.chat_messages
      AS RESTRICTIVE FOR ALL TO anon USING (false);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'chat_messages'
      AND policyname = 'chat_messages_deny_auth'
  ) THEN
    CREATE POLICY "chat_messages_deny_auth"
      ON public.chat_messages
      AS RESTRICTIVE FOR ALL TO authenticated USING (false);
  END IF;
END
$$;

-- 5. Politique RLS "deny" pour newsletter_subscriptions (backend only)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'newsletter_subscriptions'
      AND policyname = 'newsletter_deny_anon'
  ) THEN
    CREATE POLICY "newsletter_deny_anon"
      ON public.newsletter_subscriptions
      AS RESTRICTIVE FOR ALL TO anon USING (false);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'newsletter_subscriptions'
      AND policyname = 'newsletter_deny_auth'
  ) THEN
    CREATE POLICY "newsletter_deny_auth"
      ON public.newsletter_subscriptions
      AS RESTRICTIVE FOR ALL TO authenticated USING (false);
  END IF;
END
$$;

-- 6. Restreindre l'accès à hash_ip aux rôles applicatifs uniquement
-- -----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.hash_ip(text) FROM public;
GRANT EXECUTE ON FUNCTION public.hash_ip(text) TO service_role;
