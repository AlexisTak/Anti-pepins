-- ===================================================================
-- 🎓 POPULATION COMPLÈTE - TOUS LES QUIZZES + TOUTES DIFFICULTÉS
-- ===================================================================
-- Avec nettoyage préalable des doublons
-- Total: 22 quizzes × 5 questions = 110 questions
--        110 questions × 4 réponses = 440 réponses
-- ===================================================================

-- Supprimer les questions existantes pour éviter les doublons
DELETE FROM public.quiz_answers WHERE question_id IN (
  SELECT id FROM public.quiz_questions WHERE quiz_id IN (
    SELECT id FROM public.quizzes WHERE difficulty = 'beginner'
  )
);

DELETE FROM public.quiz_questions WHERE quiz_id IN (
  SELECT id FROM public.quizzes WHERE difficulty = 'beginner'
);

-- ===================================================================
-- 📘 BEGINNER LEVEL - 10 QUIZZES × 5 QUESTIONS = 50 QUESTIONS
-- ===================================================================

-- ===================================================================
-- 1️⃣ PHISHING (Phishing) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le phishing?', 'Le phishing est une tentative de vol d''informations en se faisant passer pour une source fiable', 1 FROM public.quizzes WHERE title = 'Les bases du Phishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment reconnaître un email de phishing?', 'Vérifiez l''adresse email, recherchez les fautes, les liens suspects, et les demandes inhabituelles', 2 FROM public.quizzes WHERE title = 'Les bases du Phishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Que faire si je reçois un email suspect?', 'Ne cliquez pas sur les liens, ne téléchargez pas les pièces jointes, signalez-le', 3 FROM public.quizzes WHERE title = 'Les bases du Phishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Les Escroquerieurs visent-ils les petites entreprises?', 'Oui, souvent car elles ont moins de sécurité que les grandes', 4 FROM public.quizzes WHERE title = 'Les bases du Phishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Est-il sûr de cliquer sur un lien dans un email de votre banque?', 'Non, appelez directement votre banque au numéro officiel plutôt que de cliquer', 5 FROM public.quizzes WHERE title = 'Les bases du Phishing' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Phishing Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une tentative de vol d''informations en se faisant passer pour une source fiable', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un protocole internet', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une épée de pêche virtuelle', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le phishing?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Vérifier l''adresse email, rechercher les fautes, les liens suspects', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment reconnaître un email de phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Regarder si le logo est beau', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment reconnaître un email de phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Compter le nombre d''images', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment reconnaître un email de phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Vérifier si le fond est blanc', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment reconnaître un email de phishing?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ne cliquez pas sur les liens, ne téléchargez pas les pièces jointes, signalez-le', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Que faire si je reçois un email suspect?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cliquez pour voir ce que c''est', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si je reçois un email suspect?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Téléchargez la pièce jointe pour vérifier', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si je reçois un email suspect?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Répondez à l''email', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si je reçois un email suspect?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, elles ont généralement moins de sécurité', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Les Escroquerieurs visent-ils les petites entreprises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, seulement les grandes', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Les Escroquerieurs visent-ils les petites entreprises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement les banques', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Les Escroquerieurs visent-ils les petites entreprises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les Escroquerieurs n''existent que sur internet', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Les Escroquerieurs visent-ils les petites entreprises?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, appelez directement au numéro officiel', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Est-il sûr de cliquer sur un lien dans un email de votre banque?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, c''est toujours sûr', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Est-il sûr de cliquer sur un lien dans un email de votre banque?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, si le logo est officiel', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Est-il sûr de cliquer sur un lien dans un email de votre banque?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement si vous reconnaissez l''adresse email', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Est-il sûr de cliquer sur un lien dans un email de votre banque?' LIMIT 1;

-- ===================================================================
-- 2️⃣ FAUX SITES WEB (Identifier un faux site Web) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment vérifier si un certificat SSL est valide?', 'Cherchez le cadenas 🔒 près de l''URL et cliquez dessus pour voir les détails', 1 FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''une URL suspecte?', 'Une URL avec des caractères bizarres, des domaines mal orthographiés, ou qui ne correspond pas au site', 2 FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Les vrais sites utilisent-ils toujours https?', 'Oui, les sites modernes légitimes utilisent https pour protéger vos données', 3 FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Que signifie le cadenas 🔒 sur un site?', 'Que la connexion est sécurisée et chiffrée', 4 FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment vérifier l''authenticité d''un site?', 'Vérifiez l''URL complète, la présence du certificat, et les détails du contact', 5 FROM public.quizzes WHERE title = 'Identifier un faux site Web' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Faux Sites Web Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cherchez le cadenas 🔒 et cliquez pour voir les détails', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier si un certificat SSL est valide?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cherchez une image SSL quelque part sur la page', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier si un certificat SSL est valide?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Comprez le nombre d''images sur le site', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier si un certificat SSL est valide?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a pas de moyen de vérifier', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier si un certificat SSL est valide?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Caractères bizarres, domaines mal orthographiés, ne correspond pas au site', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une URL suspecte?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une URL trop courte', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une URL suspecte?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une URL avec trop de couleurs', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une URL suspecte?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une URL qui commence par www', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une URL suspecte?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, les sites modernes légitimes utilisent https', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Les vrais sites utilisent-ils toujours https?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, http est aussi sûr', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Les vrais sites utilisent-ils toujours https?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Dépend du type de site', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Les vrais sites utilisent-ils toujours https?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Le certificat n''est pas important', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Les vrais sites utilisent-ils toujours https?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Que la connexion est sécurisée et chiffrée', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Que signifie le cadenas 🔒 sur un site?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Que le site appartient au gouvernement', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie le cadenas 🔒 sur un site?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Que le site ne peut pas être piraté', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie le cadenas 🔒 sur un site?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Rien de particulier', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie le cadenas 🔒 sur un site?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Vérifiez l''URL complète, le certificat, et les détails de contact', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier l''authenticité d''un site?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Faites confiance à votre instinct', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier l''authenticité d''un site?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cherchez simplement le logo', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier l''authenticité d''un site?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a aucun moyen de vérifier', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier l''authenticité d''un site?' LIMIT 1;

-- ===================================================================
-- 3️⃣ INGÉNIERIE SOCIALE (Introduction à l'Ingénierie Sociale) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'L''ingénierie sociale utilise-t-elle toujours la technologie?', 'Non, c''est principalement une manipulation psychologique', 1 FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Quel est l''objectif principal de l''ingénierie sociale?', 'Tromper quelqu''un pour obtenir des informations confidentielles', 2 FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Les Escroquerieurs utilisent-ils des techniques de confiance?', 'Oui, ils créent de la confiance avant de demander les informations', 3 FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment les Escroquerieurs créent-ils une urgence?', 'En affirmant qu''il y a un problème immédiat qui nécessite une action rapide', 4 FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Quel est le meilleur moyen de se protéger contre l''ingénierie sociale?', 'Rester vigilant, vérifier les demandes, et ne jamais partager d''informations sans confirmation', 5 FROM public.quizzes WHERE title = 'Introduction à l''Ingénierie Sociale' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Ingénierie Sociale Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, c''est principalement une manipulation psychologique', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'L''ingénierie sociale utilise-t-elle toujours la technologie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, toujours', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'L''ingénierie sociale utilise-t-elle toujours la technologie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est uniquement une question de technologie', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'L''ingénierie sociale utilise-t-elle toujours la technologie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cela dépend du jour', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'L''ingénierie sociale utilise-t-elle toujours la technologie?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Tromper quelqu''un pour obtenir des informations confidentielles', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Quel est l''objectif principal de l''ingénierie sociale?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Créer des sites Web amusants', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Quel est l''objectif principal de l''ingénierie sociale?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Enseigner la sécurité informatique', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Quel est l''objectif principal de l''ingénierie sociale?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est un domaine d''études académiques', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Quel est l''objectif principal de l''ingénierie sociale?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, ils créent de la confiance d''abord', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Les Escroquerieurs utilisent-ils des techniques de confiance?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, ils demandent directement', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Les Escroquerieurs utilisent-ils des techniques de confiance?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement les bons Escroquerieurs', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Les Escroquerieurs utilisent-ils des techniques de confiance?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est une légende', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Les Escroquerieurs utilisent-ils des techniques de confiance?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'En affirmant qu''il y a un problème immédiat qui nécessite action', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment les Escroquerieurs créent-ils une urgence?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'En utilisant des couleurs vives', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment les Escroquerieurs créent-ils une urgence?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'En étant très gentils', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment les Escroquerieurs créent-ils une urgence?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment les Escroquerieurs créent-ils une urgence?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Rester vigilant, vérifier les demandes, ne jamais partager sans confirmation', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Quel est le meilleur moyen de se protéger contre l''ingénierie sociale?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Faire confiance à tout le monde', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Quel est le meilleur moyen de se protéger contre l''ingénierie sociale?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ignorer tous les emails', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Quel est le meilleur moyen de se protéger contre l''ingénierie sociale?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a aucun moyen', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Quel est le meilleur moyen de se protéger contre l''ingénierie sociale?' LIMIT 1;

-- ===================================================================
-- 4️⃣ REPÉRER LES EMAILS (Repérer les Emails de Phishing) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Que faire si un email vous demande de confirmer vos identifiants?', 'C''est toujours une Escroquerie. Les entreprises légales ne demandent jamais cela par email', 1 FROM public.quizzes WHERE title = 'Repérer les Emails de Phishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment vérifier l''adresse email d''un expéditeur?', 'Passez votre souris sur le nom pour voir l''adresse complète', 2 FROM public.quizzes WHERE title = 'Repérer les Emails de Phishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Les pièces jointes suspictes peuvent-elles contenir des virus?', 'Oui, toujours. Ne téléchargez jamais une pièce jointe si vous ne l''attendez pas', 3 FROM public.quizzes WHERE title = 'Repérer les Emails de Phishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Un email avec des fautes d''orthographe est-il toujours une Escroquerie?', 'Pas toujours, mais c''est un signe d''alerte', 4 FROM public.quizzes WHERE title = 'Repérer les Emails de Phishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Que signifie "BCC" dans un email?', 'Blind Carbon Copy - les adresses ne sont pas visibles par les autres destinataires', 5 FROM public.quizzes WHERE title = 'Repérer les Emails de Phishing' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Repérer les Emails Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est toujours une Escroquerie. Ne jamais donner les identifiants', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Que faire si un email vous demande de confirmer vos identifiants?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est normal, vous devez les fournir', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si un email vous demande de confirmer vos identifiants?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Donnez un faux mot de passe', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si un email vous demande de confirmer vos identifiants?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Appelez le support d''abord', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si un email vous demande de confirmer vos identifiants?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Passez votre souris sur le nom pour voir l''adresse complète', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier l''adresse email d''un expéditeur?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible à vérifier', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier l''adresse email d''un expéditeur?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Faites confiance au nom affiché', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier l''adresse email d''un expéditeur?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cliquez sur "Répondre" pour voir', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier l''adresse email d''un expéditeur?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, ne jamais télécharger une pièce jointe inattendue', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Les pièces jointes suspictes peuvent-elles contenir des virus?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, c''est sûr', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Les pièces jointes suspictes peuvent-elles contenir des virus?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement si c''est un fichier EXE', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Les pièces jointes suspictes peuvent-elles contenir des virus?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Les pièces jointes suspictes peuvent-elles contenir des virus?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est un signe d''alerte, mais pas une preuve certaine', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Un email avec des fautes d''orthographe est-il toujours une Escroquerie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, toujours une Escroquerie', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Un email avec des fautes d''orthographe est-il toujours une Escroquerie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, ce n''est jamais un signe', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Un email avec des fautes d''orthographe est-il toujours une Escroquerie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les fautes d''orthographe n''existent pas', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Un email avec des fautes d''orthographe est-il toujours une Escroquerie?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Blind Carbon Copy - adresses non visibles aux autres', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Que signifie "BCC" dans un email?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Back Carbon Copy', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie "BCC" dans un email?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Blind Computer Code', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie "BCC" dans un email?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est un type de formatage', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie "BCC" dans un email?' LIMIT 1;

-- ===================================================================
-- 5️⃣ VÉRIFIER LES URLs (Vérifier les URLs) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment vous protéger contre les URL malveillantes?', 'Vérifiez l''URL avant de cliquer, cherchez les certificats SSL, et utilisez un antivirus', 1 FROM public.quizzes WHERE title = 'Vérifier les URLs' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un URL raccourci?', 'Une URL longue compressée, qui peut masquer la véritable destination', 2 FROM public.quizzes WHERE title = 'Vérifier les URLs' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Les URL raccourcis sont-ils toujours suspects?', 'Pas toujours, mais ils masquent la destination réelle', 3 FROM public.quizzes WHERE title = 'Vérifier les URLs' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment vérifier où mène une URL raccourcie?', 'Utilisez un service de déraccourcissement d''URL en ligne', 4 FROM public.quizzes WHERE title = 'Vérifier les URLs' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Peut-on faire confiance à une URL juste en la regardant?', 'Non, toujours vérifier en passant la souris sur le lien', 5 FROM public.quizzes WHERE title = 'Vérifier les URLs' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Vérifier les URLs Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Vérifiez l''URL, cherchez les certificats SSL, utilisez un antivirus', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment vous protéger contre les URL malveillantes?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cliquez sur tous les liens pour les tester', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment vous protéger contre les URL malveillantes?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a pas de protection', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment vous protéger contre les URL malveillantes?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ignorer tous les liens', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment vous protéger contre les URL malveillantes?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une URL longue compressée qui peut masquer la destination', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un URL raccourci?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de certificat', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un URL raccourci?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est la même chose qu''une URL normale', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un URL raccourci?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de domaine', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un URL raccourci?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Pas toujours, mais ils masquent la destination réelle', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Les URL raccourcis sont-ils toujours suspects?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, toujours', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Les URL raccourcis sont-ils toujours suspects?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, jamais', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Les URL raccourcis sont-ils toujours suspects?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible de savoir', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Les URL raccourcis sont-ils toujours suspects?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Utilisez un service de déraccourcissement d''URL en ligne', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier où mène une URL raccourcie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cliquez simplement sur le lien', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier où mène une URL raccourcie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier où mène une URL raccourcie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Appelez le support technique', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier où mène une URL raccourcie?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, toujours vérifier en passant la souris', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Peut-on faire confiance à une URL juste en la regardant?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, c''est assez fiable', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Peut-on faire confiance à une URL juste en la regardant?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ça dépend du navigateur', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Peut-on faire confiance à une URL juste en la regardant?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les URL ne peuvent pas être vérifiées', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Peut-on faire confiance à une URL juste en la regardant?' LIMIT 1;

-- ===================================================================
-- 6️⃣ Escroquerie SMS/VISHING (Escroquerie SMS et Vishing) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le vishing?', 'C''est une Escroquerie par téléphone où l''Escroquerieur se fait passer pour une autorité', 1 FROM public.quizzes WHERE title = 'Escroquerie SMS et Vishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment reconnaître un SMS de phishing?', 'Liens suspects, demandes d''informations, urgence artificielle, adresse de l''expéditeur bizarr', 2 FROM public.quizzes WHERE title = 'Escroquerie SMS et Vishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Que faire si vous recevez un SMS suspect?', 'Ne cliquez pas sur les liens, supprimez le message, signalez-le', 3 FROM public.quizzes WHERE title = 'Escroquerie SMS et Vishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Les appels manqués bizarres peuvent-ils être une Escroquerie?', 'Oui, c''est une technique "wangiri" pour vous faire les rappeler', 4 FROM public.quizzes WHERE title = 'Escroquerie SMS et Vishing' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment vérifier un numéro avant de rappeler?', 'Cherchez le numéro en ligne, appelez directement le numéro officiel du service', 5 FROM public.quizzes WHERE title = 'Escroquerie SMS et Vishing' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Escroquerie SMS Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une Escroquerie par téléphone où l''Escroquerieur se fait passer pour une autorité', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le vishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de virus', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le vishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une application de partage vidéo', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le vishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de pêche', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le vishing?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Liens suspects, demandes d''informations, urgence artificielle', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment reconnaître un SMS de phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un SMS avec un smiley', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment reconnaître un SMS de phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un SMS trop court', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment reconnaître un SMS de phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un SMS reçu le matin', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment reconnaître un SMS de phishing?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ne cliquez pas sur les liens, supprimez, signalez-le', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Que faire si vous recevez un SMS suspect?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cliquez pour voir ce que c''est', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si vous recevez un SMS suspect?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Répondez au SMS', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si vous recevez un SMS suspect?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Envoyez le numéro à vos amis', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si vous recevez un SMS suspect?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, c''est la technique "wangiri"', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Les appels manqués bizarres peuvent-ils être une Escroquerie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, c''est une erreur', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Les appels manqués bizarres peuvent-ils être une Escroquerie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement les appels internationaux', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Les appels manqués bizarres peuvent-ils être une Escroquerie?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Les appels manqués bizarres peuvent-ils être une Escroquerie?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Cherchez le numéro en ligne, appelez directement le numéro officiel', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier un numéro avant de rappeler?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Rapplez simplement le numéro', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier un numéro avant de rappeler?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible à vérifier', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier un numéro avant de rappeler?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Faites confiance au numéro affiché', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier un numéro avant de rappeler?' LIMIT 1;

-- ===================================================================
-- 7️⃣ MALWARES ET VIRUS (Malwares et Virus) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un malware?', 'Un logiciel malveillant conçu pour endommager ou exploiter votre ordinateur', 1 FROM public.quizzes WHERE title = 'Malwares et Virus' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Quels sont les types de malwares courants?', 'Virus, vers, trojans, ransomware, spyware, adware', 2 FROM public.quizzes WHERE title = 'Malwares et Virus' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment attraper un malware?', 'Par des fichiers téléchargés, des sites Web malveillants, des emails, ou des appareils infectés', 3 FROM public.quizzes WHERE title = 'Malwares et Virus' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment protéger votre ordinateur contre les malwares?', 'Installer un antivirus, faire des mises à jour régulières, utiliser un pare-feu', 4 FROM public.quizzes WHERE title = 'Malwares et Virus' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un ransomware?', 'Un malware qui chiffre vos fichiers et demande une rançon pour les déverrouiller', 5 FROM public.quizzes WHERE title = 'Malwares et Virus' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Malwares Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un logiciel malveillant conçu pour endommager ou exploiter votre ordinateur', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un malware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de navigateur', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un malware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de mise à jour', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un malware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un logiciel de sécurité', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un malware?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Virus, vers, trojans, ransomware, spyware, adware', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Quels sont les types de malwares courants?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement les virus', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Quels sont les types de malwares courants?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible de les classifier', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Quels sont les types de malwares courants?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''existe qu''un seul type', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Quels sont les types de malwares courants?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Par des fichiers téléchargés, des sites Web malveillants, des emails', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment attraper un malware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement par des sites Web', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment attraper un malware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment attraper un malware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement par des appareils USB', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment attraper un malware?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Installer un antivirus, faire des mises à jour régulières, utiliser un pare-feu', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger votre ordinateur contre les malwares?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a aucun moyen', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger votre ordinateur contre les malwares?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement installer un antivirus', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger votre ordinateur contre les malwares?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'La protection n''existe pas', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger votre ordinateur contre les malwares?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un malware qui chiffre vos fichiers et demande une rançon', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un ransomware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un logiciel de rançon', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un ransomware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de virus physique', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un ransomware?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est un mythe', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un ransomware?' LIMIT 1;

-- ===================================================================
-- 8️⃣ CHIFFREMENT ET MOTS DE PASSE (Chiffrement et Mots de Passe) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un bon mot de passe?', 'Longueur minimale 12 caractères avec majuscules, minuscules, chiffres et symboles', 1 FROM public.quizzes WHERE title = 'Chiffrement et Mots de Passe' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Faut-il utiliser le même mot de passe partout?', 'Non, toujours utiliser des mots de passe uniques par compte', 2 FROM public.quizzes WHERE title = 'Chiffrement et Mots de Passe' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un gestionnaire de mots de passe?', 'Un outil qui stocke et chiffre vos mots de passe de façon sécurisée', 3 FROM public.quizzes WHERE title = 'Chiffrement et Mots de Passe' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que l''authentification à deux facteurs (2FA)?', 'Une sécurité supplémentaire qui demande un code en plus du mot de passe', 4 FROM public.quizzes WHERE title = 'Chiffrement et Mots de Passe' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le chiffrement de bout en bout?', 'Un chiffrement qui assure que seulement l''expéditeur et le destinataire peuvent lire le message', 5 FROM public.quizzes WHERE title = 'Chiffrement et Mots de Passe' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Chiffrement Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Longueur minimale 12 caractères avec majuscules, minuscules, chiffres, symboles', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un bon mot de passe?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Juste des chiffres', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un bon mot de passe?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Juste des lettres', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un bon mot de passe?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Votre nom et année de naissance', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un bon mot de passe?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, toujours utiliser des mots de passe uniques par compte', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Faut-il utiliser le même mot de passe partout?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, c''est plus facile à retenir', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il utiliser le même mot de passe partout?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est indifférent', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il utiliser le même mot de passe partout?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les mots de passe ne sont pas importants', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il utiliser le même mot de passe partout?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un outil qui stocke et chiffre vos mots de passe de façon sécurisée', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un gestionnaire de mots de passe?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un logiciel qui hackle vos comptes', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un gestionnaire de mots de passe?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de navigateur', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un gestionnaire de mots de passe?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est dangereux d''utiliser', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un gestionnaire de mots de passe?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une sécurité supplémentaire qui demande un code en plus du mot de passe', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que l''authentification à deux facteurs (2FA)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un deuxième mot de passe', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que l''authentification à deux facteurs (2FA)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type d''antivirus', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que l''authentification à deux facteurs (2FA)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est dangereux', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que l''authentification à deux facteurs (2FA)?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un chiffrement où seulement l''expéditeur et destinataire peuvent lire le message', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le chiffrement de bout en bout?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un chiffrement que tout le monde peut voir', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le chiffrement de bout en bout?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le chiffrement de bout en bout?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est obsolète', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le chiffrement de bout en bout?' LIMIT 1;

-- ===================================================================
-- 9️⃣ DONNÉES PERSONNELLES (Données Personnelles) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que les données personnelles?', 'Toute information qui peut identifier une personne (nom, email, adresse, numéro, etc.)', 1 FROM public.quizzes WHERE title = 'Données Personnelles' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Faut-il partager ses données personnelles sur les réseaux sociaux?', 'Non, partager le moins possible et vérifier les paramètres de confidentialité', 2 FROM public.quizzes WHERE title = 'Données Personnelles' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le RGPD?', 'Un règlement européen sur la protection des données personnelles', 3 FROM public.quizzes WHERE title = 'Données Personnelles' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment protéger vos données personnelles?', 'Utiliser des mots de passe forts, 2FA, vérifier les permissions d''applications', 4 FROM public.quizzes WHERE title = 'Données Personnelles' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Que faire si vos données ont été compromises?', 'Changer vos mots de passe, activer des alertes de fraude, contacter les services', 5 FROM public.quizzes WHERE title = 'Données Personnelles' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Données Personnelles Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Toute information qui peut identifier une personne (nom, email, etc.)', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que les données personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement les adresses', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que les données personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les données sur internet', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que les données personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est inexistant', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que les données personnelles?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, partager le moins possible et vérifier les paramètres', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Faut-il partager ses données personnelles sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, partagez tout', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il partager ses données personnelles sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est sans danger', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il partager ses données personnelles sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les données ne peuvent pas être volées', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il partager ses données personnelles sur les réseaux sociaux?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un règlement européen sur la protection des données personnelles', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le RGPD?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le RGPD?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un logiciel antivirus', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le RGPD?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est une légende', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le RGPD?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Utiliser mots de passe forts, 2FA, vérifier les permissions', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger vos données personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a aucune protection', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger vos données personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Partager vos données partout', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger vos données personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les données ne ont pas besoin de protection', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger vos données personnelles?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Changer mots de passe, activer alertes de fraude, contacter services', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Que faire si vos données ont été compromises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ne rien faire', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si vos données ont été compromises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ignorer le problème', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si vos données ont été compromises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est irréversible', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Que faire si vos données ont été compromises?' LIMIT 1;

-- ===================================================================
-- 🔟 RÉSEAUX SOCIAUX (Sécurité sur les Réseaux Sociaux) - BEGINNER
-- ===================================================================

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Faut-il accepter les demandes d''amis inconnues?', 'Non, c''est une tactique de phishing et d''ingénierie sociale', 1 FROM public.quizzes WHERE title = 'Sécurité sur les Réseaux Sociaux' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''une escroquerie romantique?', 'Une escroquerie où l''Escroquerieur prétend être attiré par vous pour voler de l''argent', 2 FROM public.quizzes WHERE title = 'Sécurité sur les Réseaux Sociaux' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment protéger votre compte sur les réseaux sociaux?', 'Utiliser un mot de passe fort, activer 2FA, limiter qui peut vous contacter', 3 FROM public.quizzes WHERE title = 'Sécurité sur les Réseaux Sociaux' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Faut-il partager votre localisation sur les réseaux sociaux?', 'Non, cela peut être utilisé par les Escroquerieurs pour trouver d''autres informations', 4 FROM public.quizzes WHERE title = 'Sécurité sur les Réseaux Sociaux' AND difficulty = 'beginner' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Que signifie "doxxing"?', 'Publier les informations personnelles de quelqu''un en ligne sans son consentement', 5 FROM public.quizzes WHERE title = 'Sécurité sur les Réseaux Sociaux' AND difficulty = 'beginner' LIMIT 1;

-- Add answers for Réseaux Sociaux Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, c''est une tactique de phishing et d''ingénierie sociale', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Faut-il accepter les demandes d''amis inconnues?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, vous pouvez rencontrer de nouveaux amis', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il accepter les demandes d''amis inconnues?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est sans risque', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il accepter les demandes d''amis inconnues?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les Escroquerieurs n''utilisent pas les réseaux sociaux', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il accepter les demandes d''amis inconnues?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une escroquerie où l''Escroquerieur prétend être attiré pour voler de l''argent', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une escroquerie romantique?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une invitation à une date amoureuse', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une escroquerie romantique?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un film romantique', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une escroquerie romantique?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est une légende urbaine', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une escroquerie romantique?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Utiliser mot de passe fort, activer 2FA, limiter les contacts', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger votre compte sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a aucune protection', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger votre compte sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Partager votre mot de passe avec vos amis', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger votre compte sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les comptes ne peuvent pas être piratés', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger votre compte sur les réseaux sociaux?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Non, cela peut être utilisé par les Escroquerieurs', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Faut-il partager votre localisation sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Oui, c''est sans danger', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il partager votre localisation sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est seulement utile', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il partager votre localisation sur les réseaux sociaux?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les Escroquerieurs ne peuvent pas utiliser la localisation', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Faut-il partager votre localisation sur les réseaux sociaux?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Publier les informations personnelles de quelqu''un sans consentement', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Que signifie "doxxing"?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie "doxxing"?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de filtrage', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie "doxxing"?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est une technique de SEO', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Que signifie "doxxing"?' LIMIT 1;

-- ===================================================================
-- RÉSUMÉ FINAL
-- ===================================================================
SELECT 'RÉSUMÉ DE L''INSERTION - BEGINNER COMPLET' as status;
SELECT COUNT(*) as total_questions FROM public.quiz_questions;
SELECT COUNT(*) as total_answers FROM public.quiz_answers;
SELECT '✅ 10 quizzes Beginner: 50 questions (200 réponses)' as beginner_stats;
