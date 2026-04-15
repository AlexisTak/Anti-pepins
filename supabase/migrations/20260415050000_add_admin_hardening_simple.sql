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

-- 3. NOTE: admin_audit_log is redundant
-- Admin roles are managed via public.profiles.role, not a separate admin table
-- The is_admin() function checks profiles.role, so this table is not needed
-- Keeping commented for reference in case future auditing is needed
