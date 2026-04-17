-- Fix: Add RLS policies to analysis_history to allow service_role inserts
-- The table was RLS-enabled in 20260415030000_rls_hardening.sql but no policies were created

DO $$
BEGIN
  -- Allow service_role (backend server) to insert records
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'analysis_history'
      AND policyname = 'analysis_history_insert_service_role'
  ) THEN
    CREATE POLICY "analysis_history_insert_service_role"
      ON public.analysis_history
      FOR INSERT
      TO service_role
      WITH CHECK (true);
  END IF;

  -- Allow service_role to read records (for stats/history endpoints)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'analysis_history'
      AND policyname = 'analysis_history_select_service_role'
  ) THEN
    CREATE POLICY "analysis_history_select_service_role"
      ON public.analysis_history
      FOR SELECT
      TO service_role
      USING (true);
  END IF;

  -- Allow service_role to update records (for reported flag)
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'analysis_history'
      AND policyname = 'analysis_history_update_service_role'
  ) THEN
    CREATE POLICY "analysis_history_update_service_role"
      ON public.analysis_history
      FOR UPDATE
      TO service_role
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- Anonymous/authenticated users get no access
-- (policies are implicitly denied when not explicitly allowed)
