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

-- Index pour soft-delete (wrapped in defensive checks)
do $$
begin
  if exists (select from information_schema.columns where table_name = 'chat_messages' and column_name = 'deleted_at') then
    execute 'create index if not exists idx_chat_messages_deleted_at on public.chat_messages (deleted_at) where deleted_at is null';
  end if;
end $$;

do $$
begin
  if exists (select from information_schema.columns where table_name = 'chat_messages' and column_name = 'created_at') and
     exists (select from information_schema.columns where table_name = 'chat_messages' and column_name = 'session_id') then
    execute 'create index if not exists idx_chat_messages_session_timestamp on public.chat_messages (session_id, created_at desc)';
  end if;
end $$;

-- 3. Extend admin_audit_log table with new columns (already created in migration 0)
-- Ensure all necessary columns exist (migration 0 creates: id, action, target, details, ip_address, created_at)
-- Add missing columns that migration 0 didn't include
alter table if exists public.admin_audit_log
  add column if not exists admin_id uuid,
  add column if not exists session_id text,
  add column if not exists message_id uuid,
  add column if not exists user_agent text,
  add column if not exists created_at timestamptz default now();

-- Ensure it has RLS enabled (was already created in migration 0)
alter table if exists public.admin_audit_log enable row level security;

-- Indexes sur admin_audit_log (only if table and columns exist)
-- Create indexes only on columns we know exist
do $$
begin
  if exists (select from information_schema.columns where table_name = 'admin_audit_log' and column_name = 'admin_id') then
    create index if not exists idx_admin_audit_log_admin_id on public.admin_audit_log(admin_id);
  end if;
  
  if exists (select from information_schema.columns where table_name = 'admin_audit_log' and column_name = 'session_id') then
    create index if not exists idx_admin_audit_log_session_id on public.admin_audit_log(session_id);
  end if;
  
  if exists (select from information_schema.columns where table_name = 'admin_audit_log' and column_name = 'created_at') then
    create index if not exists idx_admin_audit_log_created_at on public.admin_audit_log(created_at);
  end if;
end $$;
