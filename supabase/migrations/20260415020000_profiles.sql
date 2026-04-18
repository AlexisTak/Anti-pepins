-- =============================================================================
-- Migration : profiles
-- Objectif :
--   - créer public.profiles si la table n'existe pas
--   - synchroniser les utilisateurs auth.users vers public.profiles
--   - promouvoir les anciens admins vers role = 'admin'
--   - maintenir updated_at automatiquement
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Table profiles
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'user' check (role in ('user', 'moderator', 'admin', 'volunteer')),
  reports_count integer not null default 0,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_email on public.profiles (email);

-- -----------------------------------------------------------------------------
-- 2. updated_at helper
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Sync auth.users -> profiles
-- -----------------------------------------------------------------------------

create or replace function public.handle_auth_user_profile_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_full_name text;
begin
  derived_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name'
  );

  insert into public.profiles (
    id,
    email,
    full_name,
    last_sign_in_at
  )
  values (
    new.id,
    new.email,
    derived_full_name,
    new.last_sign_in_at
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = coalesce(excluded.full_name, public.profiles.full_name),
      last_sign_in_at = excluded.last_sign_in_at,
      updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_profile_sync on auth.users;
create trigger on_auth_user_profile_sync
after insert or update of email, raw_user_meta_data, last_sign_in_at on auth.users
for each row
execute function public.handle_auth_user_profile_sync();

-- -----------------------------------------------------------------------------
-- 4. Backfill existing users
-- -----------------------------------------------------------------------------

insert into public.profiles (
  id,
  email,
  full_name,
  last_sign_in_at
)
select
  u.id,
  u.email,
  coalesce(
    u.raw_user_meta_data ->> 'full_name',
    u.raw_user_meta_data ->> 'name'
  ) as full_name,
  u.last_sign_in_at
from auth.users as u
on conflict (id) do update
set email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    last_sign_in_at = excluded.last_sign_in_at,
    updated_at = now();

-- -----------------------------------------------------------------------------
-- 5. Legacy admins -> profiles.role
-- -----------------------------------------------------------------------------

update public.profiles as p
set role = 'admin',
    updated_at = now()
from public.admins as a
where a.uid = p.id
  and p.role <> 'admin';
