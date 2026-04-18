-- =============================================================================
-- Migration : add_volunteer_role_to_profiles
-- Objectif : Modifier la contrainte CHECK pour accepter le rôle 'volunteer'
--            Cette migration corrige la migration initiale profiles.sql
-- =============================================================================

-- 1. Ajouter le nouveau rôle à la contrainte CHECK
-- =============================================================================
-- D'abord, on supprime la contrainte existante
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Puis on crée une nouvelle contrainte avec 'volunteer' inclus
ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check 
CHECK (role in ('user', 'moderator', 'admin', 'volunteer'));
