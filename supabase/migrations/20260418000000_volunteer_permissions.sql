-- =============================================================================
-- Migration : volunteer_permissions
-- Objectif : Ajouter les permissions pour les bénévoles
--            - Lecture des quizzes et catégories
--            - Ajout des nouvelles catégories et quizzes
--            - Pas de modification ou suppression
-- =============================================================================

-- Update profiles table to accept 'volunteer' role (if not already done)
-- This is a safety measure in case the profiles migration hasn't run

-- 1. Quiz Categories - Add volunteer insert permission
-- =============================================================================
DROP POLICY IF EXISTS "quiz_categories_write_volunteer" ON public.quiz_categories;
CREATE POLICY "quiz_categories_write_volunteer"
  ON public.quiz_categories FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'volunteer')
    )
  );

-- 2. Quizzes - Add volunteer insert permission
-- =============================================================================
DROP POLICY IF EXISTS "quizzes_write_volunteer" ON public.quizzes;
CREATE POLICY "quizzes_write_volunteer"
  ON public.quizzes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'volunteer')
    )
  );

-- 3. Quiz Questions - Add volunteer insert permission
-- =============================================================================
DROP POLICY IF EXISTS "quiz_questions_read_public" ON public.quiz_questions;
CREATE POLICY "quiz_questions_read_public"
  ON public.quiz_questions FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "quiz_questions_write_admin" ON public.quiz_questions;
CREATE POLICY "quiz_questions_write_admin"
  ON public.quiz_questions FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'volunteer')
    )
  );

-- 4. Quiz Answers - Add volunteer insert permission
-- =============================================================================
DROP POLICY IF EXISTS "quiz_answers_read_public" ON public.quiz_answers;
CREATE POLICY "quiz_answers_read_public"
  ON public.quiz_answers FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "quiz_answers_write_admin" ON public.quiz_answers;
CREATE POLICY "quiz_answers_write_admin"
  ON public.quiz_answers FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'volunteer')
    )
  );

-- 5. Quiz Results - Everyone can read their own, volunteers can insert
-- =============================================================================
DROP POLICY IF EXISTS "quiz_results_read_own" ON public.quiz_results;
CREATE POLICY "quiz_results_read_own"
  ON public.quiz_results FOR SELECT
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role IN ('admin', 'volunteer')
    )
  );

DROP POLICY IF EXISTS "quiz_results_write_all" ON public.quiz_results;
CREATE POLICY "quiz_results_write_all"
  ON public.quiz_results FOR INSERT
  WITH CHECK (true);
