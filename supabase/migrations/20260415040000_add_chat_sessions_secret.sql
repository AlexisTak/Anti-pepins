-- Table pour gérer les secrets de session côté serveur
create table if not exists public.chat_sessions (
  session_id text primary key,
  session_secret text not null,
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  constraint chat_sessions_secret_len check (char_length(session_secret) = 64) -- hex-encoded 256-bit random
);

-- Index pour le nettoyage des sessions expirées
create index if not exists idx_chat_sessions_expires_at on public.chat_sessions (expires_at);

-- Politique RLS : lecture interdite (service_role uniquement)
alter table public.chat_sessions enable row level security;

drop policy if exists "chat_sessions_no_select" on public.chat_sessions;
create policy "chat_sessions_no_select" on public.chat_sessions
  as permissive for select to authenticated, anon using (false);

drop policy if exists "chat_sessions_no_insert" on public.chat_sessions;
create policy "chat_sessions_no_insert" on public.chat_sessions
  as permissive for insert to authenticated, anon with check (false);

drop policy if exists "chat_sessions_no_update" on public.chat_sessions;
create policy "chat_sessions_no_update" on public.chat_sessions
  as permissive for update to authenticated, anon using (false);

drop policy if exists "chat_sessions_no_delete" on public.chat_sessions;
create policy "chat_sessions_no_delete" on public.chat_sessions
  as permissive for delete to authenticated, anon using (false);
