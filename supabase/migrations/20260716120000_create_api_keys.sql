-- Migration: API Keys table for SDK access
-- Date: 2026-07-16
-- Note: pas de lien vers un compte utilisateur — une clé = une structure (nom libre).
-- Les routes admin utilisent la clé service_role (bypass RLS), donc pas de policies
-- liées à profiles/auth.uid() ici.

CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  key_prefix TEXT NOT NULL,
  allowed_domains TEXT[] NOT NULL DEFAULT '{}',
  allowed_ips TEXT[] NOT NULL DEFAULT '{}',
  rate_limit INTEGER NOT NULL DEFAULT 1000,
  quota_daily INTEGER NOT NULL DEFAULT 10000,
  quota_monthly INTEGER NOT NULL DEFAULT 100000,
  usage_today INTEGER NOT NULL DEFAULT 0,
  usage_this_month INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_api_keys_active ON api_keys(id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_api_keys_domains ON api_keys USING GIN(allowed_domains);

-- Usage tracking tables
CREATE TABLE IF NOT EXISTS api_key_usage_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key_id UUID NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  request_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE(api_key_id, date)
);

CREATE TABLE IF NOT EXISTS api_key_usage_monthly (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key_id UUID NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
  year_month TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE(api_key_id, year_month)
);

-- RLS: activée mais sans policy publique. Seule la clé service_role (qui bypass
-- RLS nativement) peut lire/écrire — ce qui correspond à l'usage réel : ces
-- tables ne sont accédées que depuis les routes /api/admin/* et /api/sdk/v1/*,
-- jamais depuis un client Supabase anon/authenticated côté navigateur.
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_key_usage_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_key_usage_monthly ENABLE ROW LEVEL SECURITY;

GRANT ALL ON api_keys TO service_role;
GRANT ALL ON api_key_usage_daily TO service_role;
GRANT ALL ON api_key_usage_monthly TO service_role;

COMMENT ON TABLE api_keys IS 'Clés API SDK — une clé par structure/organisation, sans lien avec un compte utilisateur';
COMMENT ON COLUMN api_keys.name IS 'Nom de la structure/organisation à laquelle la clé a été accordée';
COMMENT ON COLUMN api_keys.key_hash IS 'Hash SHA-256 de la clé complète (jamais stockée en clair)';
COMMENT ON COLUMN api_keys.key_prefix IS 'Premiers caractères de la clé, pour identification dans l''UI';
COMMENT ON COLUMN api_keys.allowed_domains IS 'Domaines autorisés (vide = tous). Wildcards supportés : *.exemple.com';
COMMENT ON COLUMN api_keys.allowed_ips IS 'IPs autorisées (vide = toutes). Notation CIDR supportée';
COMMENT ON COLUMN api_keys.rate_limit IS 'Requêtes maximum par heure';
COMMENT ON COLUMN api_keys.quota_daily IS 'Requêtes maximum par jour';
COMMENT ON COLUMN api_keys.quota_monthly IS 'Requêtes maximum par mois';
COMMENT ON COLUMN api_keys.is_active IS 'Clé active ou révoquée';
COMMENT ON COLUMN api_keys.expires_at IS 'Date d''expiration (NULL = jamais)';
