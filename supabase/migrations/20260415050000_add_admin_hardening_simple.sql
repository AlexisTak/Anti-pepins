-- Migration admin hardening - VERSION ULTRA SIMPLE
-- Date: 15 avril 2026

-- 1. Vérifier que chat_messages existe
do $$ 
begin
  if not exists (select from information_schema.tables where table_name = 'chat_messages') then
    raise exception 'Table chat_messages does not exist. Run previous migrations first.';
  end if;
end $$;

-- 2. Ajouter les colonnes soft-delete à chat_messages (si elle existe)
alter table if exists public.chat_messages
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid,
  add column if not exists edited_at timestamptz,
  add column if not exists edited_by uuid,
  add column if not exists edit_count int default 0;

-- Index pour soft-delete
create index if not exists idx_chat_messages_deleted_at 
  on public.chat_messages (deleted_at) 
  where deleted_at is null;

create index if not exists idx_chat_messages_session_timestamp 
  on public.chat_messages (session_id, created_at desc);

-- 3. Extend admin_audit_log table with new columns (already created in migration 0)
-- Add missing columns that migration 0 didn't include
alter table public.admin_audit_log
  add column if not exists admin_id uuid,
  add column if not exists session_id text,
  add column if not exists message_id uuid,
  add column if not exists user_agent text;

-- Ensure it has RLS enabled (was already created in migration 0)
alter table public.admin_audit_log enable row level security;

-- Indexes sur admin_audit_log
create index if not exists idx_admin_audit_log_admin_id on public.admin_audit_log(admin_id);
create index if not exists idx_admin_audit_log_session_id on public.admin_audit_log(session_id);
create index if not exists idx_admin_audit_log_created_at on public.admin_audit_log(created_at);
