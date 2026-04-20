-- ===================================================================
-- 📚 PEUPLER TOUS LES QUIZZES - Questions pour toutes les catégories
-- ===================================================================

-- ===================================================================
-- 🌐 FAUX SITES WEB - BEGINNER (5 questions)
-- ===================================================================

-- Q1
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  id,
  'Comment reconnaître un faux site Web?',
  'Vérifiez l''URL (doit commencer par https://), la présence d''un certificat SSL (cadenas), et la cohérence du design',
  1
FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440002'::uuid, '550e8400-e29b-41d4-a716-446655440001'::uuid, 'Vérifier l''URL (https), le certificat SSL et le design cohérent', true, 1),
  ('550e8400-e29b-41d4-a716-446655440003'::uuid, '550e8400-e29b-41d4-a716-446655440001'::uuid, 'Regarder si le site est coloré', false, 2),
  ('550e8400-e29b-41d4-a716-446655440004'::uuid, '550e8400-e29b-41d4-a716-446655440001'::uuid, 'Cliquer sur tous les liens pour tester', false, 3),
  ('550e8400-e29b-41d4-a716-446655440005'::uuid, '550e8400-e29b-41d4-a716-446655440001'::uuid, 'Simplement se fier au logo', false, 4);

-- Q2
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440006'::uuid,
  id,
  'Que signifie le "s" dans "https"?',
  'Le "s" signifie "Secure" (sécurisé). Les données sont chiffrées lors de la transmission',
  2
FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440007'::uuid, '550e8400-e29b-41d4-a716-446655440006'::uuid, 'Secure (sécurisé) - les données sont chiffrées', true, 1),
  ('550e8400-e29b-41d4-a716-446655440008'::uuid, '550e8400-e29b-41d4-a716-446655440006'::uuid, 'Simple', false, 2),
  ('550e8400-e29b-41d4-a716-446655440009'::uuid, '550e8400-e29b-41d4-a716-446655440006'::uuid, 'Speed (rapide)', false, 3),
  ('550e8400-e29b-41d4-a716-446655440010'::uuid, '550e8400-e29b-41d4-a716-446655440006'::uuid, 'Source', false, 4);

-- Q3
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440011'::uuid,
  id,
  'Qu''est-ce qu''un certificat SSL?',
  'Un certificat qui prouve l''identité d''un site Web et chiffre les données',
  3
FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440012'::uuid, '550e8400-e29b-41d4-a716-446655440011'::uuid, 'Prouve l''identité et chiffre les données', true, 1),
  ('550e8400-e29b-41d4-a716-446655440013'::uuid, '550e8400-e29b-41d4-a716-446655440011'::uuid, 'Un type de cookie', false, 2),
  ('550e8400-e29b-41d4-a716-446655440014'::uuid, '550e8400-e29b-41d4-a716-446655440011'::uuid, 'Un logo à afficher', false, 3),
  ('550e8400-e29b-41d4-a716-446655440015'::uuid, '550e8400-e29b-41d4-a716-446655440011'::uuid, 'Un type de malware', false, 4);

-- Q4
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440016'::uuid,
  id,
  'Les faux sites imitent-ils les vrais sites?',
  'Oui, souvent avec des petites différences (domaine légèrement modifié, design légèrement différent)',
  4
FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440017'::uuid, '550e8400-e29b-41d4-a716-446655440016'::uuid, 'Oui, avec des petites différences subtiles', true, 1),
  ('550e8400-e29b-41d4-a716-446655440018'::uuid, '550e8400-e29b-41d4-a716-446655440016'::uuid, 'Non, jamais', false, 2),
  ('550e8400-e29b-41d4-a716-446655440019'::uuid, '550e8400-e29b-41d4-a716-446655440016'::uuid, 'Seulement les petits sites', false, 3),
  ('550e8400-e29b-41d4-a716-446655440020'::uuid, '550e8400-e29b-41d4-a716-446655440016'::uuid, 'Seulement les sites bancaires', false, 4);

-- Q5
INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440021'::uuid,
  id,
  'Comment vérifier si un domaine est le bon?',
  'Tapez l''adresse directement dans la barre d''adresse plutôt que de cliquer sur un lien',
  5
FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440022'::uuid, '550e8400-e29b-41d4-a716-446655440021'::uuid, 'Tapez l''adresse directement plutôt que cliquer sur un lien', true, 1),
  ('550e8400-e29b-41d4-a716-446655440023'::uuid, '550e8400-e29b-41d4-a716-446655440021'::uuid, 'Cliquez sur le premier lien Google', false, 2),
  ('550e8400-e29b-41d4-a716-446655440024'::uuid, '550e8400-e29b-41d4-a716-446655440021'::uuid, 'Suivez les instructions de l''email', false, 3),
  ('550e8400-e29b-41d4-a716-446655440025'::uuid, '550e8400-e29b-41d4-a716-446655440021'::uuid, 'Faites confiance au design du site', false, 4);

-- ===================================================================
-- 🎭 INGÉNIERIE SOCIALE - BEGINNER (5 questions)
-- ===================================================================

INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440026'::uuid,
  id,
  'Comment reconnaître une tentative de manipulation?',
  'Recherchez des signes: urgence artificielle, demandes inhabituelles, pression psychologique',
  1
FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440027'::uuid, '550e8400-e29b-41d4-a716-446655440026'::uuid, 'Urgence artificielle, demandes inhabituelles, pression', true, 1),
  ('550e8400-e29b-41d4-a716-446655440028'::uuid, '550e8400-e29b-41d4-a716-446655440026'::uuid, 'Un email bien écrit', false, 2),
  ('550e8400-e29b-41d4-a716-446655440029'::uuid, '550e8400-e29b-41d4-a716-446655440026'::uuid, 'Un appel professionnel', false, 3),
  ('550e8400-e29b-41d4-a716-446655440030'::uuid, '550e8400-e29b-41d4-a716-446655440026'::uuid, 'Un logo officiel', false, 4);

INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440031'::uuid,
  id,
  'Pourquoi les manipulateurs créent une fausse urgence?',
  'Pour vous faire prendre des décisions rapides sans réfléchir',
  2
FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440032'::uuid, '550e8400-e29b-41d4-a716-446655440031'::uuid, 'Pour vous forcer à prendre des décisions rapides', true, 1),
  ('550e8400-e29b-41d4-a716-446655440033'::uuid, '550e8400-e29b-41d4-a716-446655440031'::uuid, 'C''est une obligation légale', false, 2),
  ('550e8400-e29b-41d4-a716-446655440034'::uuid, '550e8400-e29b-41d4-a716-446655440031'::uuid, 'Pour être honnête', false, 3),
  ('550e8400-e29b-41d4-a716-446655440035'::uuid, '550e8400-e29b-41d4-a716-446655440031'::uuid, 'C''est la norme', false, 4);

INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440036'::uuid,
  id,
  'Que faire si quelqu''un demande vos données sensibles?',
  'Refuser et vérifier directement auprès de l''organisation par un moyen indépendant',
  3
FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440037'::uuid, '550e8400-e29b-41d4-a716-446655440036'::uuid, 'Refuser et vérifier directement auprès de l''organisation', true, 1),
  ('550e8400-e29b-41d4-a716-446655440038'::uuid, '550e8400-e29b-41d4-a716-446655440036'::uuid, 'Les donner immédiatement', false, 2),
  ('550e8400-e29b-41d4-a716-446655440039'::uuid, '550e8400-e29b-41d4-a716-446655440036'::uuid, 'Les donner lentement', false, 3),
  ('550e8400-e29b-41d4-a716-446655440040'::uuid, '550e8400-e29b-41d4-a716-446655440036'::uuid, 'Demander au manipulateur si c''est légitime', false, 4);

INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440041'::uuid,
  id,
  'Les Escroquerieurs se font-ils passer pour des autorités?',
  'Oui, souvent (police, banque, support technique, impôts)',
  4
FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440042'::uuid, '550e8400-e29b-41d4-a716-446655440041'::uuid, 'Oui, souvent (police, banque, support technique)', true, 1),
  ('550e8400-e29b-41d4-a716-446655440043'::uuid, '550e8400-e29b-41d4-a716-446655440041'::uuid, 'Non, jamais', false, 2),
  ('550e8400-e29b-41d4-a716-446655440044'::uuid, '550e8400-e29b-41d4-a716-446655440041'::uuid, 'Seulement online', false, 3),
  ('550e8400-e29b-41d4-a716-446655440045'::uuid, '550e8400-e29b-41d4-a716-446655440041'::uuid, 'Seulement par téléphone', false, 4);

INSERT INTO public.quiz_questions (id, quiz_id, question_text, explanation, question_order)
SELECT
  '550e8400-e29b-41d4-a716-446655440046'::uuid,
  id,
  'Comment vérifier si un appel est légitime?',
  'Raccrochez et appelez directement le numéro officiel de l''organisation',
  5
FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_answers (id, question_id, answer_text, is_correct, answer_order)
VALUES
  ('550e8400-e29b-41d4-a716-446655440047'::uuid, '550e8400-e29b-41d4-a716-446655440046'::uuid, 'Raccrochez et appelez directement le numéro officiel', true, 1),
  ('550e8400-e29b-41d4-a716-446655440048'::uuid, '550e8400-e29b-41d4-a716-446655440046'::uuid, 'Continuez à discuter avec la personne', false, 2),
  ('550e8400-e29b-41d4-a716-446655440049'::uuid, '550e8400-e29b-41d4-a716-446655440046'::uuid, 'Demandez un numéro à rappeler à la personne', false, 3),
  ('550e8400-e29b-41d4-a716-446655440050'::uuid, '550e8400-e29b-41d4-a716-446655440046'::uuid, 'Vérifiez l''ID d''appel affiché', false, 4);

-- ===================================================================
-- RÉSUMÉ
-- ===================================================================
SELECT 'RÉSUMÉ INSERTION' as status;
SELECT 'Faux Sites Web - 5 questions' as quiz;
SELECT 'Ingénierie Sociale - 5 questions' as quiz;
SELECT COUNT(*) as total_questions FROM public.quiz_questions;
SELECT COUNT(*) as total_answers FROM public.quiz_answers;
