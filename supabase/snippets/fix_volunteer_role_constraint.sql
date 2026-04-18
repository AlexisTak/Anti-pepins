-- ============================================================================
-- SCRIPT DE CORRECTION : Ajouter le rôle 'volunteer' à la table profiles
-- ============================================================================
-- Ce script corrige l'erreur "violates check constraint profiles_role_check"
-- Exécutez ce script directement dans Supabase SQL Editor

-- Étape 1: Supprimer la contrainte CHECK existante
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Étape 2: Créer une nouvelle contrainte CHECK qui inclut 'volunteer'
ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check 
CHECK (role in ('user', 'moderator', 'admin', 'volunteer'));

-- Étape 3: Vérifier que la contrainte est bien appliquée
-- (Optionnel - juste pour vérifier)
SELECT constraint_name, constraint_definition
FROM information_schema.table_constraints
WHERE table_name = 'profiles' AND constraint_type = 'CHECK';

-- Étape 4: Vous pouvez maintenant changer le rôle à 'volunteer'
-- Décommentez et modifiez avec votre user_id:
-- UPDATE public.profiles 
-- SET role = 'volunteer' 
-- WHERE id = 'YOUR_USER_ID_HERE';
