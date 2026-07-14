/*
 * Suppression de l'espace bénévole.
 *
 * Le dashboard bénévole, la page de candidature et le rôle applicatif
 * `volunteer` sont retirés. La modération reste assurée par les administrateurs
 * (eux-mêmes bénévoles de l'association) : aucune fonction n'est perdue, la
 * création de quiz était déjà réservée au rôle `admin`.
 *
 * ⚠️  MIGRATION DESTRUCTIVE ET IRRÉVERSIBLE
 * ─────────────────────────────────────────
 * `volunteer_applications` contient des DONNÉES PERSONNELLES de candidats
 * (nom, email, téléphone, motivation). Leur suppression est définitive.
 *
 * C'est d'ailleurs l'issue attendue au regard du RGPD : la finalité du
 * traitement ayant disparu, ces données ne peuvent plus être conservées
 * (principe de limitation de la conservation, art. 5.1.e). Mais assurez-vous
 * d'abord qu'aucune candidature en cours ne mérite une réponse — ces personnes
 * ont pris le temps d'écrire.
 *
 * Pour exporter avant suppression :
 *   copy (select * from public.volunteer_applications) to stdout with csv header;
 *
 * À exécuter dans l'éditeur SQL Supabase.
 */

-- 1. Candidatures de bénévoles (données personnelles).
drop table if exists public.volunteer_applications cascade;

-- 2. Rétrograder les comptes `volunteer` restants.
--    Sans cela, ces comptes conserveraient un rôle qui n'ouvre plus aucun accès
--    mais resterait présent dans les politiques RLS et les futures contraintes.
update public.profiles
set role = 'user',
    updated_at = now()
where role = 'volunteer';

-- 3. Retirer `volunteer` des valeurs admises pour `profiles.role`.
--    Le nom exact de la contrainte varie selon l'historique des migrations :
--    on la retrouve dynamiquement plutôt que de le supposer.
do $$
declare
  c record;
begin
  -- Boucle plutôt que `select into` : l'historique des migrations a pu laisser
  -- plusieurs contraintes CHECK portant sur `role`. Il faut toutes les retirer,
  -- sinon l'ancienne (qui admet 'volunteer') survit à côté de la nouvelle.
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%role%'
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
end
$$;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('user', 'moderator', 'admin'));

/*
 * 4. Politiques RLS des tables quiz.
 *
 * ⚠️ Ne PAS se contenter de supprimer les politiques mentionnant `volunteer` :
 * celles créées par 20260418000000_volunteer_permissions.sql autorisent
 * `role IN ('admin', 'volunteer')`. Les détruire couperait aussi les
 * administrateurs de la création de quiz — c'est-à-dire la seule voie qui reste.
 *
 * On les REMPLACE donc par leur équivalent réservé aux admins, en s'appuyant sur
 * `public.is_admin()` comme le reste du schéma (voir 20260415030000_rls_hardening),
 * plutôt que sur une sous-requête ad hoc sur `profiles`.
 */

-- Chaque politique est supprimée sous SES DEUX noms possibles avant d'être
-- recréée : la variante `_volunteer` (20260418000000) et la variante `_admin`
-- (20260417000000) coexistent selon les tables. Sans le `drop` de la seconde,
-- le `create` échoue avec « policy already exists » — et la migration n'est
-- alors plus rejouable.

drop policy if exists "quiz_categories_write_volunteer" on public.quiz_categories;
drop policy if exists "quiz_categories_write_admin"     on public.quiz_categories;
create policy "quiz_categories_write_admin"
  on public.quiz_categories for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "quizzes_write_volunteer" on public.quizzes;
drop policy if exists "quizzes_write_admin"     on public.quizzes;
create policy "quizzes_write_admin"
  on public.quizzes for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "quiz_questions_write_volunteer" on public.quiz_questions;
drop policy if exists "quiz_questions_write_admin"     on public.quiz_questions;
create policy "quiz_questions_write_admin"
  on public.quiz_questions for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "quiz_answers_write_volunteer" on public.quiz_answers;
drop policy if exists "quiz_answers_write_admin"     on public.quiz_answers;
create policy "quiz_answers_write_admin"
  on public.quiz_answers for insert
  to authenticated
  with check (public.is_admin());
