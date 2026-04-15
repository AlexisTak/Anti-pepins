-- TEST: Migration 50000 will work correctly
-- This simulates the exact SQL that will execute

-- Step 1: Verify chat_messages exists (should exist from migration 0)
-- If this fails, earlier migrations didn't run
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'chat_messages') THEN
    RAISE EXCEPTION 'Table chat_messages does not exist. Run previous migrations first.';
  END IF;
END $$;

-- Step 2: Add soft-delete columns to chat_messages
-- These are safe to add with IF NOT EXISTS
ALTER TABLE IF EXISTS public.chat_messages
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_by uuid,
  ADD COLUMN IF NOT EXISTS edited_at timestamptz,
  ADD COLUMN IF NOT EXISTS edited_by uuid,
  ADD COLUMN IF NOT EXISTS edit_count int default 0;

-- Step 3: Create indexes for soft-delete
CREATE INDEX IF NOT EXISTS idx_chat_messages_deleted_at 
  ON public.chat_messages (deleted_at) 
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_chat_messages_session_timestamp 
  ON public.chat_messages (session_id, created_at DESC);

-- Step 4: ADD MISSING COLUMNS to admin_audit_log
-- This is the KEY FIX - we ADD columns instead of recreating table
-- admin_audit_log already exists from migration 0 with: id, action, target, details, ip_address, created_at
-- We need to add: admin_id, session_id, message_id, user_agent (and ensure created_at exists)
ALTER TABLE IF EXISTS public.admin_audit_log
  ADD COLUMN IF NOT EXISTS admin_id uuid,
  ADD COLUMN IF NOT EXISTS session_id text,
  ADD COLUMN IF NOT EXISTS message_id uuid,
  ADD COLUMN IF NOT EXISTS user_agent text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- Step 5: Enable RLS on admin_audit_log (was already created, might already have RLS)
ALTER TABLE IF EXISTS public.admin_audit_log ENABLE ROW LEVEL SECURITY;

-- Step 6: Create indexes on the NEW columns (defensively check columns exist first)
-- These now work because the columns were added/verified in step 4
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'admin_audit_log' AND column_name = 'admin_id') THEN
    CREATE INDEX IF NOT EXISTS idx_admin_audit_log_admin_id ON public.admin_audit_log(admin_id);
  END IF;
  
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'admin_audit_log' AND column_name = 'session_id') THEN
    CREATE INDEX IF NOT EXISTS idx_admin_audit_log_session_id ON public.admin_audit_log(session_id);
  END IF;
  
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'admin_audit_log' AND column_name = 'created_at') THEN
    CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created_at ON public.admin_audit_log(created_at);
  END IF;
END $$;

-- SUCCESS: Migration completed without the "column does not exist" error
