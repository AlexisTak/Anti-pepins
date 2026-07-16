-- Migration: Création de la table api_key_requests
-- Permet aux utilisateurs de demander une clé API via un formulaire public

CREATE TABLE IF NOT EXISTS api_key_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Informations demandeur
  organization_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  website TEXT NOT NULL,

  -- Détails de la demande
  use_case TEXT NOT NULL,
  expected_volume TEXT NOT NULL DEFAULT 'low' CHECK (expected_volume IN ('low', 'medium', 'high')),
  comments TEXT,

  -- Statut de la demande
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES auth.users(id),
  review_notes TEXT,

  -- Métadonnées
  ip_address INET,
  user_agent TEXT,

  -- Clé API générée si approuvée (liaison optionnelle)
  api_key_id UUID REFERENCES api_keys(id)
);

-- Index pour l'admin
CREATE INDEX idx_api_key_requests_status ON api_key_requests(status);
CREATE INDEX idx_api_key_requests_created_at ON api_key_requests(created_at DESC);
CREATE INDEX idx_api_key_requests_email ON api_key_requests(email);

-- RLS : la clé anon (utilisée par le navigateur) ne peut qu'insérer.
-- Aucune policy SELECT/UPDATE/DELETE n'est définie pour anon/authenticated :
-- lecture et modification passent exclusivement par la clé service_role
-- (qui bypass RLS nativement), depuis des routes serveur qui vérifient
-- la session admin (isAdminRequest()). Sans policy SELECT pour anon, un
-- client qui tenterait de lire directement la table via l'API Supabase
-- obtiendrait un résultat vide plutôt que les données de tous les demandeurs.
ALTER TABLE api_key_requests ENABLE ROW LEVEL SECURITY;

-- Policy pour insertion publique (seulement INSERT, pas de lecture)
CREATE POLICY "Anyone can submit a request"
  ON api_key_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Trigger pour notifier les admins (optionnel, si pg_notify est configuré)
CREATE OR REPLACE FUNCTION notify_api_key_request()
RETURNS TRIGGER AS $$
BEGIN
  -- Notification PostgreSQL (peut être écoutée par un service externe)
  PERFORM pg_notify('api_key_request_submitted', row_to_json(NEW)::text);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER api_key_request_submitted_trigger
  AFTER INSERT ON api_key_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_api_key_request();

COMMENT ON TABLE api_key_requests IS 'Demandes de clés API soumises par le formulaire public';
COMMENT ON COLUMN api_key_requests.expected_volume IS 'low: <1k/jour, medium: 1k-10k/jour, high: >10k/jour';
COMMENT ON COLUMN api_key_requests.api_key_id IS 'Clé API générée si la demande est approuvée (null si en attente ou rejetée)';
