-- Migration: api_key_requests.api_key_id ne bloque plus la suppression d'une clé
--
-- La contrainte d'origine (20260716145628_create_api_key_requests.sql) n'avait
-- pas d'action ON DELETE, donc NO ACTION par défaut : supprimer une clé API liée
-- à une demande approuvée échouait avec une violation de contrainte FK.
-- SET NULL correspond au commentaire déjà présent sur la colonne
-- ("null si en attente ou rejetée") — la demande reste, le lien se vide.

ALTER TABLE api_key_requests
  DROP CONSTRAINT api_key_requests_api_key_id_fkey;

ALTER TABLE api_key_requests
  ADD CONSTRAINT api_key_requests_api_key_id_fkey
  FOREIGN KEY (api_key_id) REFERENCES api_keys(id) ON DELETE SET NULL;
