-- ===================================================================
-- ✅ FIX - Réinsérer toutes les questions et answers
-- ===================================================================

-- ÉTAPE 1: VÉRIFIER L'ÉTAT ACTUEL
SELECT 'State before fix:' as label;
SELECT 'QUIZZES' as table_name, COUNT(*) as count FROM public.quizzes
UNION ALL
SELECT 'QUESTIONS', COUNT(*) FROM public.quiz_questions
UNION ALL
SELECT 'ANSWERS', COUNT(*) FROM public.quiz_answers;

-- ÉTAPE 2: SUPPRIMER LES DONNÉES ORPHELINES
DELETE FROM public.quiz_answers WHERE question_id NOT IN (SELECT id FROM public.quiz_questions);
DELETE FROM public.quiz_questions;

-- ===================================================================
-- 📝 PHISHING BEGINNER - 5 questions
-- ===================================================================

INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order) 
SELECT 
  'b41fb48d-bbe8-48a8-a706-dac5edbf6620'::uuid,
  'ac8c5f62-ef74-4012-8519-2fc92c0af382'::uuid,
  'Qu''est-ce que le phishing?',
  'Tentative frauduleuse de vol de données via communications électroniques',
  1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES 
  ('a0f25680-8d9e-4c15-b6d0-780d8004b05e'::uuid, 'b41fb48d-bbe8-48a8-a706-dac5edbf6620'::uuid, 'Tentative de vol de données via emails frauduleux', true, 1),
  ('9e62bb60-b8f8-41c6-9836-88149e4fb1f1'::uuid, 'b41fb48d-bbe8-48a8-a706-dac5edbf6620'::uuid, 'Un type de poisson dangereux', false, 2),
  ('5c4ebfc8-b9ab-4ed7-96ea-13f24e2ec67b'::uuid, 'b41fb48d-bbe8-48a8-a706-dac5edbf6620'::uuid, 'Une mise à jour logicielle', false, 3),
  ('a1bfcd55-96e4-494e-a24c-f091385967ad'::uuid, 'b41fb48d-bbe8-48a8-a706-dac5edbf6620'::uuid, 'Un jeu vidéo en ligne', false, 4);

-- Q2
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '77e0f8d6-0417-409d-89ea-8a6e4fe8a630'::uuid,
  'ac8c5f62-ef74-4012-8519-2fc92c0af382'::uuid,
  'Quel est le signe d''alerte principal d''un email de phishing?',
  'Les emails de phishing contiennent généralement des URLs suspectes et des demandes urgentes',
  2;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('f74072a2-dfe7-4967-98d3-68ba3274e2d4'::uuid, '77e0f8d6-0417-409d-89ea-8a6e4fe8a630'::uuid, 'URL suspecte et demandes urgentes', true, 1),
  ('36293756-63e3-4d7e-af1d-7808cf12bd9d'::uuid, '77e0f8d6-0417-409d-89ea-8a6e4fe8a630'::uuid, 'Beaucoup de couleurs vives', false, 2),
  ('5f693254-49b5-4b50-977d-bacc82fda3b3'::uuid, '77e0f8d6-0417-409d-89ea-8a6e4fe8a630'::uuid, 'Logo officiel bien reproduit', false, 3),
  ('a19fb35d-eb27-4272-b4d3-407044506569'::uuid, '77e0f8d6-0417-409d-89ea-8a6e4fe8a630'::uuid, 'Email court et concis', false, 4);

-- Q3
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  'b6eaabfc-b3a9-4d24-829d-10cbf23774a7'::uuid,
  'ac8c5f62-ef74-4012-8519-2fc92c0af382'::uuid,
  'Que faire avec un email de phishing?',
  'La bonne pratique est de ne pas cliquer, signaler l''email, et le supprimer',
  3;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('4d29a1d3-ea68-44ef-83a1-1a9d05e3e761'::uuid, 'b6eaabfc-b3a9-4d24-829d-10cbf23774a7'::uuid, 'Ne pas cliquer, signaler et supprimer', true, 1),
  ('b9069bc8-f85e-4011-91db-92e2572db543'::uuid, 'b6eaabfc-b3a9-4d24-829d-10cbf23774a7'::uuid, 'Cliquer pour vérifier si c''est vrai', false, 2),
  ('ab19dd64-858a-4d14-86a7-0f1508f45568'::uuid, 'b6eaabfc-b3a9-4d24-829d-10cbf23774a7'::uuid, 'Répondre à l''email directement', false, 3),
  ('8fd0a854-b412-4449-8fb7-5646e6744542'::uuid, 'b6eaabfc-b3a9-4d24-829d-10cbf23774a7'::uuid, 'Le partager avec vos amis', false, 4);

-- Q4
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  'f056e483-6db9-403a-b4f6-ed938bda0a05'::uuid,
  'ac8c5f62-ef74-4012-8519-2fc92c0af382'::uuid,
  'Les banques demandent-elles vos identifiants par email?',
  'Une banque réelle ne demande JAMAIS vos identifiants par email - c''est toujours du phishing',
  4;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('87620164-6188-4f31-98fe-321f0e32fa34'::uuid, 'f056e483-6db9-403a-b4f6-ed938bda0a05'::uuid, 'Non, jamais une banque réelle', true, 1),
  ('7a16a2a0-883b-4c9a-8637-6c07eec61613'::uuid, 'f056e483-6db9-403a-b4f6-ed938bda0a05'::uuid, 'Oui, c''est une procédure normale', false, 2),
  ('6b9d4b18-c177-469e-b970-faf00fd7c867'::uuid, 'f056e483-6db9-403a-b4f6-ed938bda0a05'::uuid, 'Seulement si c''est urgent', false, 3),
  ('4b4e9e5e-57f0-4c2e-9281-eea4388e83bc'::uuid, 'f056e483-6db9-403a-b4f6-ed938bda0a05'::uuid, 'Seulement pour les petites banques', false, 4);

-- Q5
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '39e1b9f5-c528-44e2-b46d-4c4088960de8'::uuid,
  'ac8c5f62-ef74-4012-8519-2fc92c0af382'::uuid,
  'Comment vérifier si un lien est sûr?',
  'Survolez le lien sans cliquer pour voir l''URL réelle en bas de l''écran',
  5;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('19a250f3-dca2-4ec7-9154-da04c75bea23'::uuid, '39e1b9f5-c528-44e2-b46d-4c4088960de8'::uuid, 'Survolez le lien sans cliquer', true, 1),
  ('ca5ab382-2257-44cc-824b-31c9020689b6'::uuid, '39e1b9f5-c528-44e2-b46d-4c4088960de8'::uuid, 'Cliquez directement sur le lien', false, 2),
  ('636570ec-b652-464b-a8b7-b6d47a7110b8'::uuid, '39e1b9f5-c528-44e2-b46d-4c4088960de8'::uuid, 'Copier-coller le lien', false, 3),
  ('1d93b4fa-59aa-43ca-8962-7f5db1b44172'::uuid, '39e1b9f5-c528-44e2-b46d-4c4088960de8'::uuid, 'Ignorer complètement le lien', false, 4);

-- ===================================================================
-- ÉTAPE 3: VÉRIFIER LE RÉSULTAT
-- ===================================================================

SELECT 'State after fix:' as label;
SELECT 'QUIZZES' as table_name, COUNT(*) as count FROM public.quizzes
UNION ALL
SELECT 'QUESTIONS', COUNT(*) FROM public.quiz_questions
UNION ALL
SELECT 'ANSWERS', COUNT(*) FROM public.quiz_answers;

-- ÉTAPE 4: VÉRIFIER LA RELATION QUIZ > QUESTIONS > ANSWERS
SELECT 
  q.title,
  COUNT(qq.id) as question_count,
  COUNT(qa.id) as answer_count
FROM public.quizzes q
LEFT JOIN public.quiz_questions qq ON qq.quiz_id = q.id
LEFT JOIN public.quiz_answers qa ON qa.question_id = qq.id
GROUP BY q.id, q.title;

-- ÉTAPE 5: QUERY FINALE - COMME L'API VA LA RÉCUPÉRER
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
      'answers', COALESCE(
        (SELECT json_agg(
          json_build_object(
            'id', qa.id, 
            'answer_text', qa.answer_text, 
            'is_correct', qa.is_correct
          ) ORDER BY qa.answer_order
        ) FROM public.quiz_answers qa WHERE qa.question_id = qq.id),
        '[]'::json
      )
    ) ORDER BY qq.question_order
  ) as questions
FROM public.quizzes q
LEFT JOIN public.quiz_questions qq ON qq.quiz_id = q.id
WHERE q.title = 'Les bases du Phishing' AND q.difficulty = 'beginner'
GROUP BY q.id, q.title, q.description, q.difficulty;
