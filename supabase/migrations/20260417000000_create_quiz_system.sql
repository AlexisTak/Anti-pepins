-- =============================================================================
-- Migration : create_quiz_system
-- Objectif  : Créer le système de quiz pour tester les connaissances sur les
--             techniques d'Escroquerie sur le web
-- =============================================================================

-- 1. Table des catégories de quiz
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.quiz_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#3B82F6',
  icon TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT name_not_empty CHECK (name <> '')
);

-- 2. Table des quizzes
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.quiz_categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')) DEFAULT 'beginner',
  questions_count INTEGER DEFAULT 10,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT title_not_empty CHECK (title <> '')
);

-- 3. Table des questions
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  explanation TEXT,
  question_order INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT question_text_not_empty CHECK (question_text <> ''),
  CONSTRAINT unique_quiz_order UNIQUE (quiz_id, question_order)
);

-- 4. Table des réponses
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.quiz_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  is_correct BOOLEAN DEFAULT false,
  answer_order INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CONSTRAINT answer_text_not_empty CHECK (answer_text <> ''),
  CONSTRAINT unique_question_order UNIQUE (question_id, answer_order)
);

-- 5. Table des résultats
-- =============================================================================
CREATE TABLE IF NOT EXISTS public.quiz_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  total_questions INTEGER NOT NULL,
  correct_answers INTEGER NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 6. Index pour les performances
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_quizzes_category_id ON public.quizzes(category_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_id ON public.quiz_questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_question_id ON public.quiz_answers(question_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_user_id ON public.quiz_results(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_quiz_id ON public.quiz_results(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_completed_at ON public.quiz_results(completed_at);

-- 7. RLS Policies
-- =============================================================================
ALTER TABLE public.quiz_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;

-- Quiz Categories - Read public, write admin only
DROP POLICY IF EXISTS "quiz_categories_read_public" ON public.quiz_categories;
CREATE POLICY "quiz_categories_read_public"
  ON public.quiz_categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "quiz_categories_write_admin" ON public.quiz_categories;
CREATE POLICY "quiz_categories_write_admin"
  ON public.quiz_categories FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "quiz_categories_delete_admin" ON public.quiz_categories;
CREATE POLICY "quiz_categories_delete_admin"
  ON public.quiz_categories FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "quiz_categories_update_admin" ON public.quiz_categories;
CREATE POLICY "quiz_categories_update_admin"
  ON public.quiz_categories FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

-- Quizzes - Read public, write admin only
DROP POLICY IF EXISTS "quizzes_read_public" ON public.quizzes;
CREATE POLICY "quizzes_read_public"
  ON public.quizzes FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "quizzes_write_admin" ON public.quizzes;
CREATE POLICY "quizzes_write_admin"
  ON public.quizzes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "quizzes_delete_admin" ON public.quizzes;
CREATE POLICY "quizzes_delete_admin"
  ON public.quizzes FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "quizzes_update_admin" ON public.quizzes;
CREATE POLICY "quizzes_update_admin"
  ON public.quizzes FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

-- Quiz Questions - Read public, write admin only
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
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "quiz_questions_delete_admin" ON public.quiz_questions;
CREATE POLICY "quiz_questions_delete_admin"
  ON public.quiz_questions FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

-- Quiz Answers - Read public, write admin only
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
        AND profiles.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "quiz_answers_delete_admin" ON public.quiz_answers;
CREATE POLICY "quiz_answers_delete_admin"
  ON public.quiz_answers FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );

-- Quiz Results - Users can read their own, write their own, service_role for all
DROP POLICY IF EXISTS "quiz_results_read_own" ON public.quiz_results;
CREATE POLICY "quiz_results_read_own"
  ON public.quiz_results FOR SELECT
  USING (user_id = auth.uid() OR user_id IS NULL);

DROP POLICY IF EXISTS "quiz_results_write_own" ON public.quiz_results;
CREATE POLICY "quiz_results_write_own"
  ON public.quiz_results FOR INSERT
  WITH CHECK (user_id = auth.uid() OR user_id IS NULL);
