-- =============================================================================
-- Migration : rls_hardening
-- Objectif :
--   - basculer le contrôle admin sur public.profiles.role
--   - autoriser chaque utilisateur à lire son propre profil
--   - verrouiller les tables backend-only derrière le service role
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Helper admin
-- -----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- -----------------------------------------------------------------------------
-- 1.b. Legacy admin migration
-- -----------------------------------------------------------------------------

update public.profiles as p
set role = 'admin',
    updated_at = now()
from public.admins as a
where a.uid = p.id
  and p.role <> 'admin';

-- -----------------------------------------------------------------------------
-- 2. Enable RLS on all application tables
-- -----------------------------------------------------------------------------

alter table public.admin_audit_log enable row level security;
alter table public.admins enable row level security;
alter table public.analysis_history enable row level security;
alter table public.analyzer_blacklist enable row level security;
alter table public.analyzer_whitelist enable row level security;
alter table public.chat_messages enable row level security;
alter table public.contacts enable row level security;
alter table public.newsletter_subscriptions enable row level security;
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.temoignages enable row level security;

do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'admin_audit_log',
        'admins',
        'analysis_history',
        'analyzer_blacklist',
        'analyzer_whitelist',
        'chat_messages',
        'contacts',
        'newsletter_subscriptions',
        'profiles',
        'reports',
        'temoignages'
      )
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_record.policyname,
      policy_record.schemaname,
      policy_record.tablename
    );
  end loop;
end
$$;

-- -----------------------------------------------------------------------------
-- 3. Profiles policies
-- -----------------------------------------------------------------------------

-- Needed by SSR auth checks and any future account page.
create policy "profiles_select_self_or_admin"
on public.profiles
for select
to authenticated
using (
  auth.uid() = id
  or public.is_admin()
);

-- Optional administrative updates from authenticated admins only.
create policy "profiles_update_admin_only"
on public.profiles
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. Backend-only tables
-- -----------------------------------------------------------------------------

-- No SELECT/INSERT/UPDATE/DELETE policies are created for these tables.
-- Result:
--   - anon/authenticated users have zero row access
--   - service_role continues to work for server-side API routes
--   - this matches the current application architecture

comment on function public.is_admin() is
  'Returns true when auth.uid() belongs to a profile with role = admin.';
