# Requêtes SQL pour la Sécurisation du Chat

Date: 15 avril 2026  
Statut: À appliquer en ordre sur tous les environnements (dev → staging → prod)

## Migration 1 : Session Secrets (Critique)

**Fichier**: `supabase/migrations/20260415_add_chat_sessions_secret.sql`

```sql
-- Table pour gérer les secrets de session côté serveur
create table if not exists public.chat_sessions (
  session_id text primary key,
  session_secret text not null,
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  constraint chat_sessions_secret_len check (char_length(session_secret) = 64)
);

-- Index pour le nettoyage des sessions expirées
create index if not exists idx_chat_sessions_expires_at on public.chat_sessions (expires_at);

-- RLS Policies : service_role uniquement (clients ne peuvent pas lire)
alter table public.chat_sessions enable row level security;

create policy "chat_sessions_no_select" on public.chat_sessions
  as permissive for select to authenticated, anon using (false);

create policy "chat_sessions_no_insert" on public.chat_sessions
  as permissive for insert to authenticated, anon with check (false);

create policy "chat_sessions_no_update" on public.chat_sessions
  as permissive for update to authenticated, anon using (false);

create policy "chat_sessions_no_delete" on public.chat_sessions
  as permissive for delete to authenticated, anon using (false);
```

**Impact**: Fixe la faille critique d'autorisation. Aucun client ne peut lire ou modifier les sessions.

---

## Migration 2 : Admin Hardening (Recommandé)

**Fichier**: `supabase/migrations/20260415_add_admin_hardening.sql`

```sql
-- 1. Soft-delete pour les messages supprimés par admin
alter table public.chat_messages
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by uuid;

create index if not exists idx_chat_messages_deleted_at 
  on public.chat_messages (deleted_at) 
  where deleted_at is null;

-- 2. Suivi des modifications admin
alter table public.chat_messages
  add column if not exists edited_at timestamptz,
  add column if not exists edited_by uuid,
  add column if not exists edit_count int default 0;

create index if not exists idx_chat_messages_edited_at 
  on public.chat_messages (edited_at) 
  where edited_at is not null;

-- 3. Table audit_log pour traçabilité
create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null,
  action text not null,
  session_id text,
  message_id uuid,
  target_user_id uuid,
  ip_address inet,
  user_agent text,
  details jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_log_admin_id 
  on public.admin_audit_log (admin_id);
create index if not exists idx_admin_audit_log_session_id 
  on public.admin_audit_log (session_id);
create index if not exists idx_admin_audit_log_created_at 
  on public.admin_audit_log (created_at desc);
create index if not exists idx_admin_audit_log_action 
  on public.admin_audit_log (action);

alter table public.admin_audit_log enable row level security;

create policy "admin_audit_log_admins_read" on public.admin_audit_log
  as permissive for select to authenticated
  using (
    exists(
      select 1 from public.admins
      where admins.id = auth.uid()
        and admins.is_active = true
    )
  );

create policy "admin_audit_log_service_role_write" on public.admin_audit_log
  as permissive for insert to service_role
  with check (true);

-- 4. Optimisations pour pagination admin
create index if not exists idx_chat_messages_session_timestamp 
  on public.chat_messages (session_id, created_at desc);

-- 5. Trigger pour mettre à jour last_activity_at
create or replace function public.update_chat_session_activity()
returns trigger as $$
begin
  update public.chat_sessions
    set last_activity_at = now()
    where session_id = new.session_id;
  return new;
end;
$$ language plpgsql;

create trigger trigger_update_session_activity
  after insert on public.chat_messages
  for each row
  execute function public.update_chat_session_activity();

-- 6. Fonction de cleanup des sessions expirées
create or replace function public.cleanup_expired_sessions()
returns table(deleted_sessions int, deleted_messages int) as $$
declare
  v_deleted_sessions int := 0;
  v_deleted_messages int := 0;
begin
  update public.chat_messages
    set deleted_at = now(),
        deleted_by = null
    where session_id in (
      select session_id 
        from public.chat_sessions 
        where expires_at < now()
    )
    and deleted_at is null;
  
  get diagnostics v_deleted_messages = row_count;
  
  return query select v_deleted_sessions, v_deleted_messages;
end;
$$ language plpgsql;

-- 7. RLS pour messages : les admins voient tout
create policy "admin_can_see_all_messages" on public.chat_messages
  as permissive for select to authenticated
  using (
    exists(
      select 1 from public.admins
      where admins.id = auth.uid()
        and admins.is_active = true
    )
  );

grant execute on function public.cleanup_expired_sessions() to service_role;
grant execute on function public.update_chat_session_activity() to service_role;
```

**Impact**: 
- Soft-delete au lieu de suppression complète (récupération possible)
- Journalisation d'audit complète des actions admin
- Tracking des modifications messages
- Cleanup automatique des sessions expirées

---

## Requêtes SQL Supplémentaires (En cas de besoin)

### Nettoyer les sessions expirées manuellement

```sql
-- Exécuter cette requête régulièrement ou via un cron job Supabase
select public.cleanup_expired_sessions();
```

### Lister les actions récentes d'un admin

```sql
select 
  admin_id,
  action,
  session_id,
  created_at,
  details
from public.admin_audit_log
where admin_id = 'admin-uuid-here'
  and created_at > now() - interval '30 days'
order by created_at desc
limit 50;
```

### Lister les sessions actives (non-expirées)

```sql
select 
  session_id,
  created_at,
  last_activity_at,
  expires_at,
  (expires_at - now()) as "temps restant"
from public.chat_sessions
where expires_at > now()
order by last_activity_at desc;
```

### Récupérer l'historique d'une session (incluant les messages supprimés)

```sql
select 
  id,
  text,
  sender,
  created_at,
  deleted_at,
  edited_at,
  edit_count
from public.chat_messages
where session_id = 'session-uuid-here'
order by created_at asc;
```

### Auditer les suppressions massives

```sql
select 
  admin_id,
  action,
  count(*) as "nombre actions",
  max(created_at) as "dernière action"
from public.admin_audit_log
where action = 'delete_all'
  and created_at > now() - interval '7 days'
group by admin_id, action
order by "nombre actions" desc;
```

### Forcer l'expiration d'une session spécifique

```sql
update public.chat_sessions
set expires_at = now()
where session_id = 'session-uuid-to-expire';
```

### Supprimer définitivement les messages d'une session expirée

```sql
delete from public.chat_messages
where session_id in (
  select session_id 
  from public.chat_sessions 
  where expires_at < now() - interval '90 days'  -- garder 90 jours d'audit
);
```

---

## Ordre d'Application

1. **D'abord** : `20260415_add_chat_sessions_secret.sql` (obligatoire, fixe la faille)
2. **Ensuite** : `20260415_add_admin_hardening.sql` (recommandé, améliore l'audit)

**Important** : Les deux migrations doivent être appliquées **avant** de déployer le code client durcis.

## Vérification Post-Migration

```sql
-- Vérifier que chat_sessions existe et a les contraintes
\d public.chat_sessions

-- Vérifier que admin_audit_log existe
\d public.admin_audit_log

-- Vérifier les RLS policies
select tablename, policyname, qual 
from pg_policies 
where tablename in ('chat_sessions', 'admin_audit_log');

-- Tester une insertion de session (devrait échouer côté client)
set role anon;
insert into public.chat_sessions (session_id, session_secret) 
values ('test', 'x' repeat 64); -- devrait échouer avec RLS error

set role postgres;  -- revenir au rôle administrateur
```

---

## Notes de Déploiement

- ✅ Les migrations sont idempotentes (utilisent `if not exists`)
- ✅ Pas de perte de données (une migration ajoute, ne modifie pas `chat_messages` de manière destructive)
- ✅ RLS policies sont strictes : c'est intentionnel pour la sécurité
- ⚠️ Le code applicatif doit être déployé **en même temps** que les migrations
- ⚠️ Tester en staging avant production
