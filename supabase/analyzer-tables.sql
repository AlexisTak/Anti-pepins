/*
 * Script SQL pour créer les tables d'analyseur Anti-Pépins
 * 
 * Utilisation: 
 * 1. Connectez-vous à Supabase
 * 2. Allez dans l'éditeur SQL
 * 3. Copiez et exécutez ce script
 */

-- Table pour la blacklist ( URLs, emails, numéros connus comme escroqueries )
create table if not exists analyzer_blacklist (
  id          uuid default gen_random_uuid() primary key,
  value       text not null unique,
  type        text not null check (type in ('url', 'email', 'phone', 'siret')),
  reason      text,
  added_by    text default 'system',
  added_at    timestamptz default now(),
  created_at  timestamptz default now()
);

-- Index pour améliorer les performances
create index if not exists idx_analyzer_blacklist_value on analyzer_blacklist(value);
create index if not exists idx_analyzer_blacklist_type on analyzer_blacklist(type);

-- Table pour la whitelist ( domaines officiels de confiance )
create table if not exists analyzer_whitelist (
  id          uuid default gen_random_uuid() primary key,
  value       text not null unique,
  type        text not null check (type in ('url', 'email', 'phone', 'siret')),
  reason      text,
  added_by    text default 'system',
  added_at    timestamptz default now(),
  created_at  timestamptz default now()
);

-- Index pour améliorer les performances
create index if not exists idx_analyzer_whitelist_value on analyzer_whitelist(value);
create index if not exists idx_analyzer_whitelist_type on analyzer_whitelist(type);

-- Table pour l'historique des analyses
create table if not exists analysis_history (
  id              uuid default gen_random_uuid() primary key,
  input_type      text not null check (input_type in ('url', 'email', 'phone', 'siret')),
  input_value     text not null,
  score           integer not null check (score between 0 and 100),
  risk            text not null check (risk in ('low', 'medium', 'high', 'critical')),
  scam_types      text[] default '{}',
  reported        boolean default false,
  is_scam         boolean generated always as (score >= 60) stored,
  created_at      timestamptz default now()
);

-- Index pour améliorer les performances
create index if not exists idx_analysis_history_input_type on analysis_history(input_type);
create index if not exists idx_analysis_history_created_at on analysis_history(created_at);
create index if not exists idx_analysis_history_reported on analysis_history(reported);
create index if not exists idx_analysis_history_is_scam on analysis_history(is_scam);

-- RLS (Row Level Security) - Public read-only pour les historiques
alter table analysis_history enable row level security;

create policy "Public can view analysis history"
  on analysis_history
  for select
  to public
  using (true);

-- Trigger pour la blacklist (optionnel - pour garder une trace des modifications)
create or replace function log_blacklist_change()
returns trigger as $$
begin
  insert into analyzer_blacklist_log (operation, value, type, reason, added_by)
  values (
    case whenTG.op = 'INSERT' then 'INSERT'
         when TG.op = 'UPDATE' then 'UPDATE'
         when TG.op = 'DELETE' then 'DELETE'
    end,
    coalesce(new.value, old.value),
    coalesce(new.type, old.type),
    coalesce(new.reason, old.reason),
    coalesce(new.added_by, old.added_by)
  );
  return new;
end;
$$ language plpgsql security definer;

-- Log table (optionnel)
create table if not exists analyzer_blacklist_log (
  id          uuid default gen_random_uuid() primary key,
  operation   text,
  value       text,
  type        text,
  reason      text,
  added_by    text,
  log_at      timestamptz default now()
);

create table if not exists analyzer_whitelist_log (
  id          uuid default gen_random_uuid() primary key,
  operation   text,
  value       text,
  type        text,
  reason      text,
  added_by    text,
  log_at      timestamptz default now()
);

-- Insertions par défaut pour la blacklist (les plus courantes)
insert into analyzer_blacklist (value, type, reason, added_by)
select 'amaz0n.com', 'url', 'Domain spoofing – imitation d''Amazon', 'system'
where not exists (select 1 from analyzer_blacklist where value = 'amaz0n.com');

insert into analyzer_blacklist (value, type, reason, added_by)
select 'paypaI.com', 'url', 'Domain spoofing – imitation de PayPal', 'system'
where not exists (select 1 from analyzer_blacklist where value = 'paypaI.com');

insert into analyzer_blacklist (value, type, reason, added_by)
select 'g00gle.com', 'url', 'Domain spoofing – imitation de Google', 'system'
where not exists (select 1 from analyzer_blacklist where value = 'g00gle.com');

-- Insertions par défaut pour la whitelist
insert into analyzer_whitelist (value, type, reason, added_by)
select 'biscuits-ia.com', 'url', 'Domaine officiel Biscuits IA 🍪', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'biscuits-ia.com');

insert into analyzer_whitelist (value, type, reason, added_by)
select 'anti-pepins.biscuits-ia.com', 'url', 'Domaine officiel Anti-Pépins 🛡️', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'anti-pepins.biscuits-ia.com');

insert into analyzer_whitelist (value, type, reason, added_by)
select 'google.com', 'url', 'Domaine de confiance', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'google.com');

insert into analyzer_whitelist (value, type, reason, added_by)
select 'amazon.com', 'url', 'Domaine de confiance', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'amazon.com');

insert into analyzer_whitelist (value, type, reason, added_by)
select 'paypal.com', 'url', 'Domaine de confiance', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'paypal.com');

insert into analyzer_whitelist (value, type, reason, added_by)
select 'impots.gouv.fr', 'url', 'Site gouvernemental français', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'impots.gouv.fr');

insert into analyzer_whitelist (value, type, reason, added_by)
select 'ameli.fr', 'url', 'Site officiel de l''Assurance Maladie', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'ameli.fr');

insert into analyzer_whitelist (value, type, reason, added_by)
select 'laposte.fr', 'url', 'Site officiel de La Poste', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'laposte.fr');

insert into analyzer_whitelist (value, type, reason, added_by)
select 'service-public.fr', 'url', 'Portail officiel de l''administration française', 'system'
where not exists (select 1 from analyzer_whitelist where value = 'service-public.fr');