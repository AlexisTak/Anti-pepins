-- Tokens push Expo des appareils mobiles (Phase 1 du plan app mobile).
-- Un appareil = un token courant : upsert par device_id, jamais de données
-- personnelles (le device_id est un UUID généré par l'app, non relié à un compte).

CREATE TABLE IF NOT EXISTS public.push_tokens (
  device_id  uuid PRIMARY KEY,
  token      text NOT NULL,
  platform   text NOT NULL CHECK (platform IN ('ios', 'android')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS push_tokens_updated_at_idx
  ON public.push_tokens (updated_at DESC);

-- RLS : accès uniquement via le service role (routes API serveur)
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;
