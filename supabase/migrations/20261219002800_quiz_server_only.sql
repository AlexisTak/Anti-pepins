-- Les parcours de création, jeu et score passent par les routes serveur.
-- Les résultats, réponses et explications ne sont pas un catalogue public.
BEGIN;

ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "quiz_questions_read_public" ON public.quiz_questions;
DROP POLICY IF EXISTS "quiz_questions_write_admin" ON public.quiz_questions;
DROP POLICY IF EXISTS "quiz_questions_delete_admin" ON public.quiz_questions;
DROP POLICY IF EXISTS "quiz_answers_read_public" ON public.quiz_answers;
DROP POLICY IF EXISTS "quiz_answers_write_admin" ON public.quiz_answers;
DROP POLICY IF EXISTS "quiz_answers_delete_admin" ON public.quiz_answers;
DROP POLICY IF EXISTS "quiz_results_read_own" ON public.quiz_results;
DROP POLICY IF EXISTS "quiz_results_write_own" ON public.quiz_results;

REVOKE ALL ON TABLE public.quiz_questions, public.quiz_answers, public.quiz_results
  FROM PUBLIC, anon, authenticated;

-- Un droit explicite de colonne ne disparaît pas avec REVOKE sur la table.
REVOKE ALL PRIVILEGES (id, quiz_id, question_text, explanation, question_order, created_at, updated_at)
  ON TABLE public.quiz_questions FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES (id, question_id, answer_text, is_correct, answer_order, created_at)
  ON TABLE public.quiz_answers FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES (id, user_id, quiz_id, score, total_questions, correct_answers, completed_at)
  ON TABLE public.quiz_results FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.quiz_categories, public.quizzes, public.quiz_questions, public.quiz_answers, public.quiz_results
  TO service_role;

COMMIT;
