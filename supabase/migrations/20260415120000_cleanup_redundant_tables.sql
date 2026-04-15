-- =============================================================================
-- Migration : cleanup_redundant_tables
-- Objectif : nettoyer les tables inutilisées et redondantes
-- 
-- Tables supprimées :
--   - admin_audit_log : audit table jamais utilisée dans l'app
--   - admins : les rôles admin sont maintenant dans profiles.role
-- =============================================================================

-- 1. Cleanup: DROP admin_audit_log (unused audit table)
-- This table was never integrated into the application code
drop table if exists public.admin_audit_log cascade;

-- 2. Cleanup: DROP admins (redundant with profiles.role)
-- Admin roles are now managed via profiles.role = 'admin'
-- The is_admin() function checks profiles, not this table
drop table if exists public.admins cascade;

-- 3. Verify profiles table still has admin role functionality
-- No changes needed - profiles already has:
--   - id (uuid, primary key)
--   - role (text, can be 'admin' or default value)
--   - is_admin() function checks this table

-- Success: Database cleaned up and optimized
