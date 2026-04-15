# Migration Execution Guide

## Root Cause of Previous Error

The error `column "admin_id" does not exist` was caused by a **dependency ordering issue**:
- Migration 30000 (rls_hardening) was trying to enable RLS on `admin_audit_log` table
- But that table didn't exist until migration 50000

**Solution**: Removed the premature RLS enable from migration 30000, and let migration 50000 handle it.

## Current Migration Order

```
20260415000000_initial_schema.sql       ✅ Already applied
20260415010000_sync_live_schema.sql     ✅ Already applied  
20260415020000_profiles.sql             ✅ Already applied
20260415030000_rls_hardening.sql        ✅ Already applied (FIXED - removed admin_audit_log ref)
20260415040000_add_chat_sessions_secret.sql    ⏳ Needs execution
20260415050000_add_admin_hardening_simple.sql  ⏳ Needs execution
```

## Execution Steps

### Step 1: Run via Supabase CLI (Recommended)

```bash
cd /home/sweetosky/Documents/htdoc/Anti-pepins
npx supabase migration up
```

This will:
1. Check which migrations have been run
2. Run migration 40000 (add_chat_sessions_secret)
3. Run migration 50000 (add_admin_hardening_simple) 
4. Report success/failure

Expected output:
```
Applying migration 20260415040000_add_chat_sessions_secret.sql
Applying migration 20260415050000_add_admin_hardening_simple.sql
Migrations applied successfully.
```

### Step 2: If CLI fails, use Supabase Dashboard

1. Go to: https://app.supabase.com → Your Project → SQL Editor
2. Create new query
3. Copy-paste content of `20260415040000_add_chat_sessions_secret.sql`
4. Execute
5. Repeat for `20260415050000_add_admin_hardening_simple.sql`

### Step 3: Verify Success

```bash
# Check migration status
npx supabase migration list

# Or query Supabase directly
psql $DATABASE_URL -c "select version from _supabase_migrations order by version;"
```

Expected tables created:
```sql
-- In Supabase SQL Editor:
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
-- Should include: admin_audit_log, chat_sessions
```

## What Each Migration Does

### Migration 40000: Chat Sessions & Secrets
- Creates `chat_sessions` table with server-side secrets
- Enables RLS (blocks all client access)
- Creates indexes for session expiry cleanup

### Migration 50000: Admin Hardening
- Adds soft-delete columns to `chat_messages` (deleted_at, deleted_by, etc.)
- Creates `admin_audit_log` table with audit trail
- Enables RLS on `admin_audit_log`
- Creates indexes for performance

## Complete Cleanup (If Needed)

If you need to start fresh:

```sql
-- In Supabase SQL Editor
drop table if exists public.admin_audit_log cascade;
drop table if exists public.chat_sessions cascade;
drop function if exists public.update_chat_session_activity() cascade;

-- Then run migrations 40000 and 50000
```

## Next Steps After Migrations

1. Deploy code changes to production:
   ```bash
   git add .
   git commit -m "chore: deploy chat security hardening"
   git push
   ```

2. Test in production:
   - Send message to chat (should receive sessionSecret)
   - Verify secret persists in localStorage
   - Reload page and verify history loads without new secret
   - Try accessing history without secret (should get 403)

3. Monitor admin_audit_log for activity logging
