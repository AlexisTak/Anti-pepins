-- ===================================================================
-- 🔍 DEBUG - Questions vides?
-- ===================================================================

-- ÉTAPE 1: VÉRIFIER LES QUESTIONS EN BASE
SELECT 'QUESTIONS COUNT' as test, COUNT(*) as count FROM public.quiz_questions;

-- ÉTAPE 2: AFFICHER LES PREMIÈRES QUESTIONS
SELECT id, quiz_id, question_text, question_order FROM public.quiz_questions LIMIT 10;

-- ÉTAPE 3: VÉRIFIER LES QUIZZES
SELECT id, title FROM public.quizzes LIMIT 5;

-- ÉTAPE 4: VÉRIFIER LA RELATION QUIZZES ↔ QUESTIONS
SELECT 
  q.id as quiz_id,
  q.title as quiz_title,
  COUNT(qq.id) as question_count
FROM public.quizzes q
LEFT JOIN public.quiz_questions qq ON qq.quiz_id = q.id
GROUP BY q.id, q.title
LIMIT 10;

-- ÉTAPE 5: VÉRIFIER LA RELATION QUESTIONS ↔ ANSWERS
SELECT 
  qq.id as question_id,
  qq.question_text,
  COUNT(qa.id) as answer_count
FROM public.quiz_questions qq
LEFT JOIN public.quiz_answers qa ON qa.question_id = qq.id
GROUP BY qq.id, qq.question_text
LIMIT 10;

-- ÉTAPE 6: QUERY EXACTE COMME L'API
SELECT 
  q.id,
  q.title,
  q.description,
  q.difficulty,
  json_agg(
    json_build_object(
      'id', qq.id,
      'question_text', qq.question_text,
      'question_order', qq.question_order,
      'answers', (
        SELECT json_agg(json_build_object('id', qa.id, 'answer_text', qa.answer_text, 'is_correct', qa.is_correct))
        FROM public.quiz_answers qa
        WHERE qa.question_id = qq.id
      )
    )
  ) as questions
FROM public.quizzes q
LEFT JOIN public.quiz_questions qq ON qq.quiz_id = q.id
WHERE q.title LIKE '%Phishing%' AND q.difficulty = 'beginner'
GROUP BY q.id, q.title, q.description, q.difficulty
LIMIT 1;
