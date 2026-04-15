-- =============================================================================
-- Migration : initial_schema
-- Objectif : recréer la base publique minimale de l'application sur une instance
-- Supabase vide, avant les migrations de synchronisation profiles et de RLS.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Helpers SQL publics exposés dans les types Supabase
-- -----------------------------------------------------------------------------

create or replace function public.hash_ip(ip_address text)
returns text
language sql
immutable
as $$
  select encode(digest(coalesce(ip_address, ''), 'sha256'), 'hex');
$$;

create or replace function public.clean_expired_contacts()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  with deleted_rows as (
    delete from public.contacts
    where expires_at < now()
    returning 1
  )
  select count(*) into deleted_count from deleted_rows;

  return deleted_count;
end;
$$;

create or replace function public.clean_expired_abuse_logs()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  reports_deleted integer := 0;
  temoignages_deleted integer := 0;
begin
  with deleted_reports as (
    delete from public.reports
    where expires_at < now()
    returning 1
  )
  select count(*) into reports_deleted from deleted_reports;

  with deleted_temoignages as (
    delete from public.temoignages
    where expires_at < now()
    returning 1
  )
  select count(*) into temoignages_deleted from deleted_temoignages;

  return reports_deleted + temoignages_deleted;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tables métier
-- -----------------------------------------------------------------------------

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  target text not null,
  details jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.admins (
  uid uuid primary key
);

create table if not exists public.analysis_history (
  id text primary key,
  input_type text not null check (input_type = any (array['url', 'email', 'phone', 'siret']::text[])),
  input_value text not null,
  score integer not null check (score >= 0 and score <= 100),
  risk text not null check (risk = any (array['low', 'medium', 'high', 'critical']::text[])),
  scam_types text[] not null default '{}',
  reported boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.analyzer_blacklist (
  id uuid primary key default gen_random_uuid(),
  value text not null unique,
  type text not null,
  reason text not null,
  added_by text not null default 'user',
  added_at timestamptz not null default now()
);

create table if not exists public.analyzer_whitelist (
  id uuid primary key default gen_random_uuid(),
  value text not null unique,
  type text not null,
  reason text not null,
  added_by text not null default 'user',
  added_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  text text not null,
  sender text not null,
  timestamp timestamptz not null default now()
);

create table if not exists public.contacts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  fullname text not null check (char_length(fullname) >= 2 and char_length(fullname) <= 100),
  email text not null check (char_length(email) >= 5 and char_length(email) <= 254),
  subject text not null check (subject = any (array['question', 'suggestion', 'partenariat', 'media', 'autre']::text[])),
  message text not null check (char_length(message) >= 10 and char_length(message) <= 5000),
  status text not null default 'nouveau' check (status = any (array['nouveau', 'lu', 'traité', 'archivé']::text[])),
  ip_address text,
  user_agent text,
  expires_at timestamptz not null default (now() + interval '2 years')
);

create table if not exists public.newsletter_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  unsubscribe_token uuid not null default gen_random_uuid() unique,
  is_active boolean not null default true,
  subscribed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'user' check (role = any (array['user', 'moderator', 'admin']::text[])),
  reports_count integer not null default 0,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  scam_type text not null check (scam_type = any (array['phishing', 'romance', 'investment', 'fake-job', 'identity', 'fake-shop', 'lottery', 'tech-support', 'harassment', 'other']::text[])),
  incident_date date not null,
  description text not null check (char_length(description) >= 20),
  amount numeric check (amount >= 0),
  contact_email text check (char_length(contact_email) >= 5 and char_length(contact_email) <= 254),
  receive_copy boolean not null default false,
  need_help boolean not null default false,
  status text not null default 'nouveau' check (status = any (array['nouveau', 'en cours', 'traité', 'archivé']::text[])),
  ip_address text,
  user_agent text,
  expires_at timestamptz not null default (now() + interval '3 years')
);

create table if not exists public.temoignages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  prenom text not null check (char_length(prenom) >= 1 and char_length(prenom) <= 50),
  age integer not null check (age >= 10 and age <= 120),
  scam_type text not null check (scam_type = any (array['phishing', 'romance', 'fake-shop', 'investment', 'tech-support', 'sms-livraison', 'lottery', 'fake-job', 'identity', 'harassment', 'autre']::text[])),
  incident_date date not null,
  content text not null check (char_length(content) >= 20 and char_length(content) <= 5000),
  status text not null default 'en_attente' check (status = any (array['en_attente', 'valide', 'rejete', 'archive']::text[])),
  ip_address text,
  user_agent text,
  expires_at timestamptz not null default (now() + interval '3 years')
);

-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------

create index if not exists idx_admin_audit_log_created_at on public.admin_audit_log (created_at desc);
create index if not exists idx_analysis_history_created_at on public.analysis_history (created_at desc);
create index if not exists idx_analysis_history_input_type on public.analysis_history (input_type);
create index if not exists idx_analysis_history_reported on public.analysis_history (reported) where reported = true;
create index if not exists idx_chat_messages_session_timestamp on public.chat_messages (session_id, timestamp asc);
create index if not exists idx_contacts_created_at on public.contacts (created_at desc);
create index if not exists idx_contacts_expires_at on public.contacts (expires_at);
create index if not exists idx_newsletter_subscriptions_active on public.newsletter_subscriptions (is_active, subscribed_at desc);
create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_email on public.profiles (email);
create index if not exists idx_reports_created_at on public.reports (created_at desc);
create index if not exists idx_reports_expires_at on public.reports (expires_at);
create index if not exists idx_temoignages_created_at on public.temoignages (created_at desc);
create index if not exists idx_temoignages_expires_at on public.temoignages (expires_at);

-- -----------------------------------------------------------------------------
-- 4. Commentaires utiles
-- -----------------------------------------------------------------------------

comment on table public.profiles is 'Profils applicatifs synchronisés depuis auth.users.';
comment on function public.clean_expired_contacts() is 'Supprime les contacts expirés et renvoie le nombre de lignes supprimées.';
comment on function public.clean_expired_abuse_logs() is 'Supprime les reports et temoignages expirés et renvoie le nombre total de lignes supprimées.';
comment on function public.hash_ip(text) is 'Hash SHA-256 d''une adresse IP pour journalisation pseudonymisée.';
