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

-- 3. Créer table admin_audit_log (simple, pas de contraintes)
drop table if exists public.admin_audit_log;

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid,
  action text,
  session_id text,
  message_id uuid,
  ip_address text,
  user_agent text,
  details json,
  created_at timestamp default now()
);

-- Enable RLS on admin_audit_log
alter table public.admin_audit_log enable row level security;

-- Indexes sur admin_audit_log
create index idx_admin_audit_log_admin_id on public.admin_audit_log(admin_id);
create index idx_admin_audit_log_session_id on public.admin_audit_log(session_id);
create index idx_admin_audit_log_created_at on public.admin_audit_log(created_at);
