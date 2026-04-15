# Migration 50000 Fix - Column "created_at" Does Not Exist

## Error Encountered
```
ERROR: 42703: column "created_at" does not exist
```

## Root Cause
The migration was trying to create an index on `admin_audit_log(created_at)` but:
- Either the table doesn't exist yet
- Or the `created_at` column is missing from the existing table

This could happen if:
- Migration 0 didn't run successfully
- The `created_at` column was dropped or not created properly
- Table state is inconsistent

## Solution Applied

Made migration 50000 **defensive and idempotent**:

### Changes:
1. **Ensure column exists**: Added `created_at timestamptz default now()` to ALTER TABLE to ensure it's present
2. **Safe index creation**: Changed from direct CREATE INDEX to PL/pgSQL block that checks column existence first
3. **Graceful degradation**: Uses `ALTER TABLE IF EXISTS` and `IF EXISTS (SELECT... WHERE column_name = ...)` checks

### Before (FAILS with missing column):
```sql
CREATE INDEX idx_admin_audit_log_created_at ON public.admin_audit_log(created_at);
-- ERROR if created_at doesn't exist
```

### After (SAFE):
```sql
DO $$
BEGIN
  -- First ensure column exists
  ALTER TABLE IF EXISTS public.admin_audit_log
    ADD COLUMN IF NOT EXISTS created_at timestamptz default now();
  
  -- Then check before creating index
  IF EXISTS (SELECT FROM information_schema.columns 
             WHERE table_name = 'admin_audit_log' 
             AND column_name = 'created_at') THEN
    CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created_at 
      ON public.admin_audit_log(created_at);
  END IF;
END $$;
```

## Next Steps

1. **Mark migration as reverted** (if needed):
   ```bash
   npx supabase migration repair --status reverted 20260415050000
   ```

2. **Re-execute corrected migration**:
   ```bash
   npx supabase migration up
   ```

3. **Or manually in Supabase Dashboard**:
   - SQL Editor → Copy entire content of `supabase/migrations/20260415050000_add_admin_hardening_simple.sql`
   - Execute → Should complete without errors

## Migration Now Handles:
- ✓ Table not existing (uses `IF EXISTS`)
- ✓ Column missing (adds columns with `IF NOT EXISTS`)
- ✓ Multiple executions (all operations idempotent)
- ✓ Partial state (checks before creating indexes)

## Related Files Updated:
- `supabase/migrations/20260415050000_add_admin_hardening_simple.sql` - Defensive implementation
- `MIGRATION_50000_TEST.sql` - Updated test to match defensive approach
