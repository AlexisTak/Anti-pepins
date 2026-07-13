-- Persistance des signalements de scams (auparavant en mémoire uniquement,
-- perdus à chaque cold start / entre isolats Edge).

CREATE TABLE IF NOT EXISTS public.reported_scams (
  id          text PRIMARY KEY,
  value       text NOT NULL,            -- valeur masquée (jamais la donnée brute)
  type        text NOT NULL CHECK (type IN ('url', 'email', 'phone', 'message')),
  score       integer NOT NULL CHECK (score >= 0 AND score <= 100),
  scam_types  text[] NOT NULL DEFAULT '{}',
  details     text NOT NULL DEFAULT '',
  reported_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reported_scams_reported_at_idx
  ON public.reported_scams (reported_at DESC);

-- RLS : accès uniquement via le service role (routes API serveur)
ALTER TABLE public.reported_scams ENABLE ROW LEVEL SECURITY;
