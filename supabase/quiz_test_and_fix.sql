-- ===================================================================
-- 🔍 TEST ET FIX - Quizzes vides sur le site?
-- ===================================================================

-- ÉTAPE 1: VÉRIFIER LES DONNÉES
SELECT 'QUIZ_CATEGORIES' as table_name, COUNT(*) as count FROM public.quiz_categories
UNION ALL
SELECT 'QUIZZES', COUNT(*) FROM public.quizzes
UNION ALL
SELECT 'QUESTIONS', COUNT(*) FROM public.quiz_questions
UNION ALL
SELECT 'ANSWERS', COUNT(*) FROM public.quiz_answers;

-- ÉTAPE 2: DÉSACTIVER RLS POUR LECTURE PUBLIQUE
ALTER TABLE public.quiz_categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_results DISABLE ROW LEVEL SECURITY;

-- ÉTAPE 3: TEST - Vérifier que les données sont visibles
SELECT id, name FROM public.quiz_categories LIMIT 3;
SELECT id, title, difficulty FROM public.quizzes LIMIT 3;
SELECT quiz_id, question_text FROM public.quiz_questions LIMIT 3;
SELECT question_id, answer_text, is_correct FROM public.quiz_answers LIMIT 3;

-- ÉTAPE 4: SI BESOIN - Réactiver RLS avec policies simples pour lecture publique
-- Décommentez si vous voulez réactiver RLS:
/*
ALTER TABLE public.quiz_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;

-- Quiz Categories - Read public only
CREATE POLICY "quiz_categories_read_public" ON public.quiz_categories
  FOR SELECT USING (true);

-- Quizzes - Read public only
CREATE POLICY "quizzes_read_public" ON public.quizzes
  FOR SELECT USING (true);

-- Quiz Questions - Read public only
CREATE POLICY "quiz_questions_read_public" ON public.quiz_questions
  FOR SELECT USING (true);

-- Quiz Answers - Read public only
CREATE POLICY "quiz_answers_read_public" ON public.quiz_answers
  FOR SELECT USING (true);

-- Quiz Results - Read own results only, Insert own results only
CREATE POLICY "quiz_results_read_own" ON public.quiz_results
  FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "quiz_results_insert_own" ON public.quiz_results
  FOR INSERT WITH CHECK (auth.uid() = user_id);
*/
