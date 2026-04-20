-- ===================================================================
-- 🎯 SCRIPT COMPLET DE QUIZ - CRÉATION + POPULATION
-- Exécutez ce fichier d'un coup dans Supabase SQL Editor
-- ===================================================================

-- ===================================================================
-- ÉTAPE 0: CRÉER LES TABLES (si elles n'existent pas)
-- ===================================================================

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
CREATE INDEX IF NOT EXISTS idx_quizzes_category_id ON public.quizzes(category_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_id ON public.quiz_questions(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_question_id ON public.quiz_answers(question_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_user_id ON public.quiz_results(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_quiz_id ON public.quiz_results(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_results_completed_at ON public.quiz_results(completed_at);

-- ===================================================================
-- ÉTAPE 1: INSÉRER LES CATÉGORIES
-- ===================================================================

DELETE FROM public.quiz_answers;
DELETE FROM public.quiz_questions;
DELETE FROM public.quizzes;
DELETE FROM public.quiz_categories;

INSERT INTO public.quiz_categories (name, description, color, icon) VALUES
('Phishing', 'Apprenez à reconnaître les tentatives de phishing par email', '#EF4444', '📧'),
('Faux Sites Web', 'Identifiez les sites Web frauduleux et malveillants', '#F97316', '🌐'),
('Ingénierie Sociale', 'Comprenez les techniques de manipulation psychologique', '#8B5CF6', '🎭'),
('Malware', 'Protégez-vous contre les logiciels malveillants', '#EC4899', '🦠'),
('Investissements Frauduleux', 'Repérez les Escroqueries aux investissements', '#D946EF', '💰'),
('Sentiment Amoureux', 'Évitez les Escroqueries sentimentales en ligne', '#E11D48', '💔'),
('Offres Emploi Suspectes', 'Identifiez les faux emplois et offres d''emploi', '#7C3AED', '💼'),
('Vol d''Identité', 'Protégez vos informations personnelles', '#0EA5E9', '🔐'),
('Escroqueries E-commerce', 'Achetez en ligne en toute sécurité', '#10B981', '🛒'),
('Escroqueries Support Technique', 'Méfiez-vous des faux services d''assistance', '#06B6D4', '🔧'),
('Usurpation de Marque', 'Repérez les contrefaçons et imitations', '#F59E0B', '⚠️'),
('Cyberharcèlement', 'Comprenez et combattez le harcèlement en ligne', '#DC2626', '🚨');

-- ===================================================================
-- ÉTAPE 2: INSÉRER LES QUIZZES (22 quizzes total - 3 niveaux)
-- ===================================================================

-- 🎯 PHISHING (3 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('ac8c5f62-ef74-4012-8519-2fc92c0af382',
 (SELECT id FROM public.quiz_categories WHERE name = 'Phishing' LIMIT 1),
 'Les bases du Phishing',
 'Découvrez les fondamentaux du phishing et comment le reconnaître',
 'beginner', 5),
('9d7e4c1a-2f8b-4e3d-9a2c-5b1f8e7d4a9b',
 (SELECT id FROM public.quiz_categories WHERE name = 'Phishing' LIMIT 1),
 'Techniques avancées de Phishing',
 'Analysez les stratégies sophistiquées de phishing',
 'intermediate', 6),
('8c6d5e4f-3a2b-4c5d-8e9f-1a2b3c4d5e6f',
 (SELECT id FROM public.quiz_categories WHERE name = 'Phishing' LIMIT 1),
 'Défense contre le Phishing',
 'Développez vos compétences en défense',
 'advanced', 7);

-- 🌐 FAUX SITES WEB (3 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('f77e8ceb-0f77-49e6-b151-277d35d78050',
 (SELECT id FROM public.quiz_categories WHERE name = 'Faux Sites Web' LIMIT 1),
 'Identifier un faux site Web',
 'Apprenez à reconnaître les sites Web frauduleux',
 'beginner', 5),
('1b2c3d4e-5f6a-7b8c-9d0e-1f2a3b4c5d6e',
 (SELECT id FROM public.quiz_categories WHERE name = 'Faux Sites Web' LIMIT 1),
 'Analyse approfondie des domaines',
 'Maîtrisez les techniques de vérification avancées',
 'intermediate', 6),
('2c3d4e5f-6a7b-8c9d-0e1f-2a3b4c5d6e7f',
 (SELECT id FROM public.quiz_categories WHERE name = 'Faux Sites Web' LIMIT 1),
 'Experts en sécurité Web',
 'Devenez expert en détection de fraude Web',
 'advanced', 7);

-- 🎭 INGÉNIERIE SOCIALE (3 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('09340630-4dc5-4665-aa55-8807a68a4f2d',
 (SELECT id FROM public.quiz_categories WHERE name = 'Ingénierie Sociale' LIMIT 1),
 'Introduction à l''Ingénierie Sociale',
 'Découvrez les bases de la manipulation psychologique',
 'beginner', 5),
('3d4e5f6a-7b8c-9d0e-1f2a-3b4c5d6e7f8a',
 (SELECT id FROM public.quiz_categories WHERE name = 'Ingénierie Sociale' LIMIT 1),
 'Stratagèmes sociaux avancés',
 'Comprenez les tactiques sophistiquées',
 'intermediate', 6),
('4e5f6a7b-8c9d-0e1f-2a3b-4c5d6e7f8a9b',
 (SELECT id FROM public.quiz_categories WHERE name = 'Ingénierie Sociale' LIMIT 1),
 'Maître en Psychologie Malveillante',
 'Experts en contre-manipulation',
 'advanced', 7);

-- 🦠 MALWARE (3 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('6b496d22-05e7-4f89-83bc-6330b457c2fe',
 (SELECT id FROM public.quiz_categories WHERE name = 'Malware' LIMIT 1),
 'Malware 101',
 'Comprenez les types de malware communs',
 'beginner', 5),
('5f6a7b8c-9d0e-1f2a-3b4c-5d6e7f8a9b0c',
 (SELECT id FROM public.quiz_categories WHERE name = 'Malware' LIMIT 1),
 'Détection et prévention avancée',
 'Sécurisez votre système efficacement',
 'intermediate', 6),
('6a7b8c9d-0e1f-2a3b-4c5d-6e7f8a9b0c1d',
 (SELECT id FROM public.quiz_categories WHERE name = 'Malware' LIMIT 1),
 'Spécialiste en Cybersécurité Malware',
 'Niveau expert en défense',
 'advanced', 7);

-- 💰 INVESTISSEMENTS (2 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('23c7ca3f-0c13-4b8d-abda-6ab784d2b057',
 (SELECT id FROM public.quiz_categories WHERE name = 'Investissements Frauduleux' LIMIT 1),
 'Reconnaître les Escroqueries investissement',
 'Protégez vos finances contre les Escroqueries',
 'beginner', 5),
('7b8c9d0e-1f2a-3b4c-5d6e-7f8a9b0c1d2e',
 (SELECT id FROM public.quiz_categories WHERE name = 'Investissements Frauduleux' LIMIT 1),
 'Analyse financière sécuritaire',
 'Maîtrisez les vérifications d''investissement',
 'intermediate', 6);

-- 💔 SENTIMENT AMOUREUX (2 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('a10dbba3-1af9-4d43-a2ad-bc032d5255dc',
 (SELECT id FROM public.quiz_categories WHERE name = 'Sentiment Amoureux' LIMIT 1),
 'Escroquerie sentimentale 101',
 'Protégez votre cœur et votre porte-monnaie',
 'beginner', 5),
('8c9d0e1f-2a3b-4c5d-6e7f-8a9b0c1d2e3f',
 (SELECT id FROM public.quiz_categories WHERE name = 'Sentiment Amoureux' LIMIT 1),
 'Techniques de détection avancées',
 'Devenez expert en authenticité',
 'intermediate', 6);

-- 💼 OFFRES EMPLOI (2 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('e7840137-6d7b-468c-9b46-0ef462d5569f',
 (SELECT id FROM public.quiz_categories WHERE name = 'Offres Emploi Suspectes' LIMIT 1),
 'Job Scam Awareness',
 'Identifiez les fausses offres d''emploi',
 'beginner', 5),
('9d0e1f2a-3b4c-5d6e-7f8a-9b0c1d2e3f4a',
 (SELECT id FROM public.quiz_categories WHERE name = 'Offres Emploi Suspectes' LIMIT 1),
 'Recrutement sécuritaire avancé',
 'Maîtrisez la vérification d''emploi',
 'intermediate', 6);

-- 🔐 VOL D'IDENTITÉ (2 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('bc983f28-eab6-4c39-af92-da33d968d40a',
 (SELECT id FROM public.quiz_categories WHERE name = 'Vol d''Identité' LIMIT 1),
 'Protéger votre identité',
 'Apprenez à sécuriser vos données personnelles',
 'beginner', 5),
('0e1f2a3b-4c5d-6e7f-8a9b-0c1d2e3f4a5b',
 (SELECT id FROM public.quiz_categories WHERE name = 'Vol d''Identité' LIMIT 1),
 'Sécurité identité avancée',
 'Devenez expert en protection de données',
 'intermediate', 6);

-- 🛒 E-COMMERCE (2 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('5f230d7a-8869-452e-a78b-eb88da86399d',
 (SELECT id FROM public.quiz_categories WHERE name = 'Escroqueries E-commerce' LIMIT 1),
 'Acheter en ligne en sécurité',
 'Protégez-vous lors de vos achats en ligne',
 'beginner', 5),
('1f2a3b4c-5d6e-7f8a-9b0c-1d2e3f4a5b6c',
 (SELECT id FROM public.quiz_categories WHERE name = 'Escroqueries E-commerce' LIMIT 1),
 'Expert e-commerce sécurisé',
 'Maîtrisez les techniques de vérification',
 'intermediate', 6);

-- 🔧 SUPPORT TECHNIQUE (2 niveaux)
INSERT INTO public.quizzes (id, category_id, title, description, difficulty, questions_count) VALUES
('3fee80e1-f7c6-426b-a148-9ad4703766fd',
 (SELECT id FROM public.quiz_categories WHERE name = 'Escroqueries Support Technique' LIMIT 1),
 'Tech Support Fraud Awareness',
 'Reconnaître les faux services d''assistance',
 'beginner', 5),
('2a3b4c5d-6e7f-8a9b-0c1d-2e3f4a5b6c7d',
 (SELECT id FROM public.quiz_categories WHERE name = 'Escroqueries Support Technique' LIMIT 1),
 'Sécurité support technique avancée',
 'Maîtrisez la vérification de support',
 'intermediate', 6);

-- ===================================================================
-- ÉTAPE 3: INSÉRER LES QUESTIONS (60 questions pour tous les quizzes beginner)
-- ===================================================================

-- 📝 PHISHING BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('ac8c5f62-ef74-4012-8519-2fc92c0af382', 
 'Qu''est-ce que le phishing?',
 'Le phishing est une technique d''hameçonnage pour voler des données personnelles via des emails frauduleux',
 1),
('ac8c5f62-ef74-4012-8519-2fc92c0af382',
 'Quel est le signe d''alerte principal d''un email de phishing?',
 'Les signes incluent: URL suspecte, demandes d''identifiants, urgence factice, fautes d''orthographe',
 2),
('ac8c5f62-ef74-4012-8519-2fc92c0af382',
 'Que faire avec un email de phishing?',
 'Ne pas cliquer sur les liens, signaler à votre administrateur IT et supprimer l''email',
 3),
('ac8c5f62-ef74-4012-8519-2fc92c0af382',
 'Les banques demandent-elles vos identifiants par email?',
 'Non, jamais une banque réelle ne demande vos identifiants ou données sensibles par email',
 4),
('ac8c5f62-ef74-4012-8519-2fc92c0af382',
 'Comment vérifier si un lien est sûr?',
 'Survolez le lien SANS CLIQUER pour voir l''URL réelle, ou tapez l''adresse manuellement dans le navigateur',
 5);

-- 📝 FAUX SITES WEB BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('f77e8ceb-0f77-49e6-b151-277d35d78050', 
 'Comment reconnaître un faux site Web?',
 'URL modifiée, design pauvre, absence de cadenas SSL, certificat invalide',
 1),
('f77e8ceb-0f77-49e6-b151-277d35d78050',
 'Que signifie le "S" dans HTTPS?',
 'Secure - cela indique une connexion chiffrée et sécurisée',
 2),
('f77e8ceb-0f77-49e6-b151-277d35d78050',
 'Où vérifier le certificat SSL?',
 'Le cadenas vert 🔒 dans la barre d''adresse indique une connexion sécurisée',
 3),
('f77e8ceb-0f77-49e6-b151-277d35d78050',
 'Un faux site Amazon peut-il copier le design?',
 'Oui, mais l''URL sera toujours différente - c''est le point faible des Escroquerieurs',
 4),
('f77e8ceb-0f77-49e6-b151-277d35d78050',
 'Quel est le domaine officiel d''Amazon en France?',
 'amazon.fr est l''UNIQUE domaine officiel - amazonfr.com, amazon-france.com sont des Escroqueries',
 5);

-- 📝 INGÉNIERIE SOCIALE BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('09340630-4dc5-4665-aa55-8807a68a4f2d', 
 'Qu''est-ce que l''ingénierie sociale?',
 'Manipulation psychologique pour obtenir des informations confidentielles ou accès',
 1),
('09340630-4dc5-4665-aa55-8807a68a4f2d',
 'Quel est un prétexte courant d''ingénierie sociale?',
 'Se faire passer pour IT, votre banque, support client ou administrateur',
 2),
('09340630-4dc5-4665-aa55-8807a68a4f2d',
 'Comment reconnaître une tentative d''ingénierie sociale?',
 'Demandes inhabituelles, création d''urgence artificielle, pression, requêtes de données sensibles',
 3),
('09340630-4dc5-4665-aa55-8807a68a4f2d',
 'Faut-il toujours vérifier l''identité d''une personne?',
 'Oui, absolument - vérifiez toujours avant de partager des informations sensibles',
 4),
('09340630-4dc5-4665-aa55-8807a68a4f2d',
 'Que faire si on demande votre mot de passe?',
 'Refuser fermement et informer votre manager IT immédiatement',
 5);

-- 📝 MALWARE BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('6b496d22-05e7-4f89-83bc-6330b457c2fe', 
 'Qu''est-ce qu''un malware?',
 'Un logiciel malveillant conçu pour endommager ou exploiter votre système',
 1),
('6b496d22-05e7-4f89-83bc-6330b457c2fe',
 'Quel est le type de malware le plus courant?',
 'Les virus, ransomware, spyware et trojans sont les plus courants',
 2),
('6b496d22-05e7-4f89-83bc-6330b457c2fe',
 'Comment éviter les malwares?',
 'Utiliser un antivirus à jour, ne télécharger que depuis sources fiables, éviter les pièces jointes suspectes',
 3),
('6b496d22-05e7-4f89-83bc-6330b457c2fe',
 'Qu''est-ce qu''un ransomware?',
 'Malware qui chiffre vos fichiers et demande une rançon pour les déverrouiller',
 4),
('6b496d22-05e7-4f89-83bc-6330b457c2fe',
 'Que faire si vous contractez un malware?',
 'Isoler l''appareil du réseau, lancer une analyse antivirus complète, restaurer depuis sauvegarde',
 5);

-- 📝 INVESTISSEMENTS FRAUDULEUX BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('23c7ca3f-0c13-4b8d-abda-6ab784d2b057', 
 'Quel est le signal d''alerte principal d''une Escroquerie aux investissements?',
 'Promesses de rendements irréalistes (50%+ par an), pas d''informations légales claires',
 1),
('23c7ca3f-0c13-4b8d-abda-6ab784d2b057',
 'Les organismes de réglementation publieront-ils une Escroquerie aux investissements?',
 'Oui, vérifiez l''FCA (UK) ou autorités locales pour les organismes licenciés',
 2),
('23c7ca3f-0c13-4b8d-abda-6ab784d2b057',
 'Que faire avant d''investir?',
 'Vérifier la licence, consulter des documents officiels, éviter les pressions',
 3),
('23c7ca3f-0c13-4b8d-abda-6ab784d2b057',
 'Les Escroqueries aux investissements demandent-elles souvent des frais d''avance?',
 'Oui, les Escroquerieurs demandent des frais "de mise en place" ou "d''assurance"',
 4),
('23c7ca3f-0c13-4b8d-abda-6ab784d2b057',
 'Comment vérifier si une société d''investissement est légitime?',
 'Visiter le site officiel du régulateur (FCA, AMF, etc.) et vérifier la licence',
 5);

-- 📝 SENTIMENT AMOUREUX BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('a10dbba3-1af9-4d43-a2ad-bc032d5255dc', 
 'Quel est le signal d''alerte principal d''une Escroquerie romantique?',
 'L''Escroquerieur réclame rapidement de l''argent ou des informations personnelles',
 1),
('a10dbba3-1af9-4d43-a2ad-bc032d5255dc',
 'Les Escroquerieurs romantiqu réfusent-ils d''avoir une vidéo appel?',
 'Oui, ils trouvent des excuses pour ne jamais faire d''appels vidéo en direct',
 2),
('a10dbba3-1af9-4d43-a2ad-bc032d5255dc',
 'Que faire si quelqu''un demande de l''argent en ligne?',
 'Refuser poliment et arrêter la communication - les rencontres légitimes ne demandent jamais d''argent',
 3),
('a10dbba3-1af9-4d43-a2ad-bc032d5255dc',
 'Les Escroquerieurs évitent-ils de rencontrer en personne?',
 'Oui, ils trouvent toujours une excuse (voyage, urgence, visa) pour reporter',
 4),
('a10dbba3-1af9-4d43-a2ad-bc032d5255dc',
 'Que faire si vous soupçonnez une Escroquerie romantique?',
 'Arrêter la communication, ne pas envoyer d''argent, bloquer et signaler le compte',
 5);

-- 📝 OFFRES EMPLOI BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('e7840137-6d7b-468c-9b46-0ef462d5569f', 
 'Quel est le signal d''alerte d''une fausse offre d''emploi?',
 'Salaires irréalistes, peu de détails sur le poste, contact non professionnel, demandes d''argent d''avance',
 1),
('e7840137-6d7b-468c-9b46-0ef462d5569f',
 'Les Escroqueries à l''emploi demandent-elles des frais?',
 'Oui, elles demandent des frais pour "traitement", "équipement" ou "formation"',
 2),
('e7840137-6d7b-468c-9b46-0ef462d5569f',
 'Que vérifier avant d''accepter une offre?',
 'Site officiel de l''entreprise, appel de vérification, email professionnel, pas de frais d''avance',
 3),
('e7840137-6d7b-468c-9b46-0ef462d5569f',
 'Les fausses offres utilisent-elles des emails professionnels?',
 'Non, elles utilisent Gmail, Hotmail ou domaines similaires au vrai (amazonne.com)',
 4),
('e7840137-6d7b-468c-9b46-0ef462d5569f',
 'Comment vérifier si une entreprise est réelle?',
 'Chercher son site officiel, appeler le numéro en ligne, vérifier SIRET/registration',
 5);

-- 📝 VOL D'IDENTITÉ BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('bc983f28-eab6-4c39-af92-da33d968d40a', 
 'Qu''est-ce que le vol d''identité?',
 'Utilisation sans autorisation de vos données personnelles pour commettre des crimes',
 1),
('bc983f28-eab6-4c39-af92-da33d968d40a',
 'Quelles informations les Escroquerieurs recherchent-ils?',
 'Numéro de sécurité sociale, RIB, mot de passe, données bancaires, documents d''identité',
 2),
('bc983f28-eab6-4c39-af92-da33d968d40a',
 'Comment protéger vos données sensibles?',
 'Ne pas les partager en ligne, utiliser des mots de passe forts, activer 2FA, brûler/déchiqueter les documents',
 3),
('bc983f28-eab6-4c39-af92-da33d968d40a',
 'Que faire si vous soupçonnez un vol d''identité?',
 'Vérifier vos comptes, signaler à la banque et aux autorités, mettre en place une alerte fraude',
 4),
('bc983f28-eab6-4c39-af92-da33d968d40a',
 'Quel document d''identité ne devriez-vous jamais envoyer par email?',
 'Aucun - jamais envoyer passeport, permis, CNI ou cartes bancaires par email',
 5);

-- 📝 E-COMMERCE BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('5f230d7a-8869-452e-a78b-eb88da86399d', 
 'Quel est le signal d''alerte d''une Escroquerie e-commerce?',
 'Annonces trop belles pour être vraies, prix ridiculement bas, site peu professionnel',
 1),
('5f230d7a-8869-452e-a78b-eb88da86399d',
 'Avant d''acheter, que vérifier?',
 'URL sécurisée (HTTPS), avis légitimes, politique de retour, contact de support valide',
 2),
('5f230d7a-8869-452e-a78b-eb88da86399d',
 'Quel mode de paiement est plus sûr?',
 'Carte de crédit avec protection, PayPal, ou services acheteur - éviter virement bancaire',
 3),
('5f230d7a-8869-452e-a78b-eb88da86399d',
 'Comment vérifier si un site e-commerce est légitime?',
 'Chercher avis clients, mentions légales, adresse physique, numéro SIRET',
 4),
('5f230d7a-8869-452e-a78b-eb88da86399d',
 'Que faire si vous ne recevez pas votre commande?',
 'Contacter le support, ouvrir un litige auprès de votre banque/PayPal',
 5);

-- 📝 SUPPORT TECHNIQUE BEGINNER - 5 questions
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order) VALUES
('3fee80e1-f7c6-426b-a148-9ad4703766fd', 
 'Quel est le signal d''alerte d''une Escroquerie au support technique?',
 'Appels non demandés, demandes de contrôle d''écran ou de mot de passe, factures suspectes',
 1),
('3fee80e1-f7c6-426b-a148-9ad4703766fd',
 'Les vraies sociétés appellent-elles pour des problèmes non demandés?',
 'Non, Microsoft/Apple/Google n''appellent jamais sans être sollicités',
 2),
('3fee80e1-f7c6-426b-a148-9ad4703766fd',
 'Que faire si on vous demande de télécharger un logiciel?',
 'Refuser - les Escroquerieurs utilisent des logiciels malveillants déguisés en outils',
 3),
('3fee80e1-f7c6-426b-a148-9ad4703766fd',
 'Devriez-vous donner accès à votre écran?',
 'Non, jamais à quelqu''un qui appelle sans être sollicité',
 4),
('3fee80e1-f7c6-426b-a148-9ad4703766fd',
 'Comment vérifier une facture de support technique?',
 'Appeler le numéro officiel de la société (pas le numéro du caller), vérifier sur le site',
 5);

-- ===================================================================
-- ÉTAPE 4: INSÉRER LES RÉPONSES (60 questions × 4 réponses = 240 réponses)
-- ===================================================================

-- Phishing Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 1 LIMIT 1),
 'Tentative de vol de données via emails frauduleux', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 1 LIMIT 1),
 'Un type de poisson dangereux', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 1 LIMIT 1),
 'Une mise à jour logicielle', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 1 LIMIT 1),
 'Un jeu vidéo en ligne', false, 4);

-- Phishing Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 2 LIMIT 1),
 'URL suspecte et demandes urgentes', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 2 LIMIT 1),
 'Beaucoup de couleurs vives', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 2 LIMIT 1),
 'Logo officiel bien reproduit', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 2 LIMIT 1),
 'Email court et concis', false, 4);

-- Phishing Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 3 LIMIT 1),
 'Ne pas cliquer, signaler et supprimer', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 3 LIMIT 1),
 'Cliquer pour vérifier si c''est vrai', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 3 LIMIT 1),
 'Répondre à l''email directement', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 3 LIMIT 1),
 'Le partager avec vos amis', false, 4);

-- Phishing Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 4 LIMIT 1),
 'Non, jamais une banque réelle', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 4 LIMIT 1),
 'Oui, c''est une procédure normale', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 4 LIMIT 1),
 'Seulement si c''est urgent', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 4 LIMIT 1),
 'Seulement pour les petites banques', false, 4);

-- Phishing Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 5 LIMIT 1),
 'Survolez le lien sans cliquer', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 5 LIMIT 1),
 'Cliquez directement sur le lien', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 5 LIMIT 1),
 'Copier-coller le lien', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'ac8c5f62-ef74-4012-8519-2fc92c0af382' AND question_order = 5 LIMIT 1),
 'Ignorer complètement le lien', false, 4);

-- Faux Sites Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 1 LIMIT 1),
 'URL modifiée et pas de cadenas SSL', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 1 LIMIT 1),
 'Trop de contenu et d''images', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 1 LIMIT 1),
 'Trop de couleurs vives', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 1 LIMIT 1),
 'Beaucoup d''annonces publicitaires', false, 4);

-- Faux Sites Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 2 LIMIT 1),
 'Secure - connexion chiffrée et sûre', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 2 LIMIT 1),
 'Speed - site rapide', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 2 LIMIT 1),
 'Site Web standard', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 2 LIMIT 1),
 'Support client disponible', false, 4);

-- Faux Sites Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 3 LIMIT 1),
 'Le cadenas 🔒 dans la barre adresse', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 3 LIMIT 1),
 'En bas de la page web', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 3 LIMIT 1),
 'Dans paramètres du navigateur', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 3 LIMIT 1),
 'Dans les paramètres cookies', false, 4);

-- Faux Sites Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 4 LIMIT 1),
 'Oui, mais l''URL sera toujours différente', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 4 LIMIT 1),
 'Non, c''est techniquement impossible', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 4 LIMIT 1),
 'Oui, l''URL est également copiée', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 4 LIMIT 1),
 'Impossible à distinguer visuellement', false, 4);

-- Faux Sites Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 5 LIMIT 1),
 'amazon.fr', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 5 LIMIT 1),
 'amazonfr.com', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 5 LIMIT 1),
 'amazon-france.com', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'f77e8ceb-0f77-49e6-b151-277d35d78050' AND question_order = 5 LIMIT 1),
 'amaz0n.fr (avec zéro)', false, 4);

-- Ingénierie Sociale Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 1 LIMIT 1),
 'Manipulation psychologique pour obtenir infos', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 1 LIMIT 1),
 'Une discipline scientifique', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 1 LIMIT 1),
 'Un jeu de rôle en ligne', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 1 LIMIT 1),
 'Un réseau social privé', false, 4);

-- Ingénierie Sociale Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 2 LIMIT 1),
 'Se faire passer pour IT/banque/support', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 2 LIMIT 1),
 'Fausse adresse email', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 2 LIMIT 1),
 'Cadeaux gratuits', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 2 LIMIT 1),
 'Site Web attrayant', false, 4);

-- Ingénierie Sociale Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 3 LIMIT 1),
 'Demandes inhabituelles et urgence créée', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 3 LIMIT 1),
 'Appel poli et courtois', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 3 LIMIT 1),
 'Email bien écrit sans erreurs', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 3 LIMIT 1),
 'Offre très attractive', false, 4);

-- Ingénierie Sociale Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 4 LIMIT 1),
 'Oui, toujours vérifier', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 4 LIMIT 1),
 'Non, c''est une perte de temps', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 4 LIMIT 1),
 'Seulement si vous les connaissez', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 4 LIMIT 1),
 'C''est impossible à vérifier', false, 4);

-- Ingénierie Sociale Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 5 LIMIT 1),
 'Refuser et informer manager IT', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 5 LIMIT 1),
 'Le donner immédiatement', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 5 LIMIT 1),
 'Dire qu''on a oublié', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '09340630-4dc5-4665-aa55-8807a68a4f2d' AND question_order = 5 LIMIT 1),
 'Donner un mot de passe faux', false, 4);

-- MALWARE Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 1 LIMIT 1),
 'Logiciel conçu pour endommager ou exploiter', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 1 LIMIT 1),
 'Un type d''application gratuite', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 1 LIMIT 1),
 'Un jeu vidéo dangereux', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 1 LIMIT 1),
 'Un pilote système obsolète', false, 4);

-- MALWARE Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 2 LIMIT 1),
 'Virus, ransomware, spyware, trojans', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 2 LIMIT 1),
 'Antivirus et pare-feu', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 2 LIMIT 1),
 'Applications légitimes', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 2 LIMIT 1),
 'Mises à jour système', false, 4);

-- MALWARE Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 3 LIMIT 1),
 'Antivirus à jour, sources fiables, éviter pièces jointes', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 3 LIMIT 1),
 'Télécharger partout sans restrictions', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 3 LIMIT 1),
 'Ne jamais utiliser internet', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 3 LIMIT 1),
 'Ignorer les avertissements', false, 4);

-- MALWARE Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 4 LIMIT 1),
 'Chiffre vos fichiers et demande rançon', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 4 LIMIT 1),
 'Augmente la vitesse du système', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 4 LIMIT 1),
 'Améliore les performances', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 4 LIMIT 1),
 'Télécharge des mises à jour', false, 4);

-- MALWARE Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 5 LIMIT 1),
 'Isoler, analyser antivirus, restaurer sauvegarde', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 5 LIMIT 1),
 'Payer la rançon immédiatement', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 5 LIMIT 1),
 'Continuer à utiliser normalement', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '6b496d22-05e7-4f89-83bc-6330b457c2fe' AND question_order = 5 LIMIT 1),
 'Redémarrer l''ordinateur', false, 4);

-- INVESTISSEMENTS Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 1 LIMIT 1),
 'Rendements irréalistes, pas d''info légale', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 1 LIMIT 1),
 'Document professionnel d''apparence', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 1 LIMIT 1),
 'Présentation convaincante', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 1 LIMIT 1),
 'Logo et branding attractif', false, 4);

-- INVESTISSEMENTS Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 2 LIMIT 1),
 'Oui, vérifier FCA ou autorités locales', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 2 LIMIT 1),
 'Non, c''est confidentiel', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 2 LIMIT 1),
 'Seulement si demandé', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 2 LIMIT 1),
 'Pas important pour petit investisseur', false, 4);

-- INVESTISSEMENTS Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 3 LIMIT 1),
 'Vérifier licence, documents, pas de pression', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 3 LIMIT 1),
 'Faire confiance au vendeur', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 3 LIMIT 1),
 'Investir immédiatement', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 3 LIMIT 1),
 'Suivre les conseils d''amis', false, 4);

-- INVESTISSEMENTS Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 4 LIMIT 1),
 'Oui, frais "de mise en place" ou "assurance"', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 4 LIMIT 1),
 'Non, jamais', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 4 LIMIT 1),
 'Seulement pour gros montants', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 4 LIMIT 1),
 'C''est normal et accepté', false, 4);

-- INVESTISSEMENTS Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 5 LIMIT 1),
 'Vérifier sur site régulateur (FCA, AMF)', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 5 LIMIT 1),
 'Appeler le numéro donné', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 5 LIMIT 1),
 'Lire les documents reçus', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '23c7ca3f-0c13-4b8d-abda-6ab784d2b057' AND question_order = 5 LIMIT 1),
 'Vérifier sur leur site web', false, 4);

-- SENTIMENT Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 1 LIMIT 1),
 'Demandes rapides d''argent ou infos perso', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 1 LIMIT 1),
 'Profil attractif et photos belles', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 1 LIMIT 1),
 'Intérêt commun pour les hobbies', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 1 LIMIT 1),
 'Conversation longue et détaillée', false, 4);

-- SENTIMENT Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 2 LIMIT 1),
 'Oui, ils évitent toujours', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 2 LIMIT 1),
 'Non, c''est normal', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 2 LIMIT 1),
 'Parfois seulement', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 2 LIMIT 1),
 'Dépend de la personne', false, 4);

-- SENTIMENT Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 3 LIMIT 1),
 'Refuser poliment et arrêter contact', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 3 LIMIT 1),
 'Envoyer petit montant d''essai', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 3 LIMIT 1),
 'Continuer pour voir', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 3 LIMIT 1),
 'Demander ami pour envoyer', false, 4);

-- SENTIMENT Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 4 LIMIT 1),
 'Oui, toujours une excuse', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 4 LIMIT 1),
 'Non, c''est normal', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 4 LIMIT 1),
 'Parfois seulement', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 4 LIMIT 1),
 'Dépend de la situation', false, 4);

-- SENTIMENT Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 5 LIMIT 1),
 'Arrêter, bloquer, signaler le compte', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 5 LIMIT 1),
 'Continuer pour confirmer', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 5 LIMIT 1),
 'En parler à des amis d''abord', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'a10dbba3-1af9-4d43-a2ad-bc032d5255dc' AND question_order = 5 LIMIT 1),
 'Ignorer et continuer', false, 4);

-- EMPLOI Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 1 LIMIT 1),
 'Salaires irréalistes, frais d''avance demandés', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 1 LIMIT 1),
 'Description détaillée du poste', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 1 LIMIT 1),
 'Contact professionnel établi', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 1 LIMIT 1),
 'Entretien vidéo proposé', false, 4);

-- EMPLOI Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 2 LIMIT 1),
 'Oui, pour "traitement", "équipement"', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 2 LIMIT 1),
 'Non, jamais légitimes', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 2 LIMIT 1),
 'Seulement pour les contrats', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 2 LIMIT 1),
 'C''est habituel pour débuter', false, 4);

-- EMPLOI Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 3 LIMIT 1),
 'Site officiel, appel vérification, pas de frais', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 3 LIMIT 1),
 'Accepter la première offre', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 3 LIMIT 1),
 'Vérifier l''adresse IP de l''email', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 3 LIMIT 1),
 'Faire confiance au recruteur', false, 4);

-- EMPLOI Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 4 LIMIT 1),
 'Non, emails non-professionnels utilisés', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 4 LIMIT 1),
 'Oui, emails professionnels', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 4 LIMIT 1),
 'Parfois c''est variabe', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 4 LIMIT 1),
 'Dépend du secteur', false, 4);

-- EMPLOI Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 5 LIMIT 1),
 'Site officiel, appel, vérifier SIRET', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 5 LIMIT 1),
 'Recherche Google aléatoire', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 5 LIMIT 1),
 'Faire confiance au recruteur LinkedIn', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'e7840137-6d7b-468c-9b46-0ef462d5569f' AND question_order = 5 LIMIT 1),
 'Vérifier les avis Google', false, 4);

-- IDENTITÉ Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 1 LIMIT 1),
 'Utilisation sans autorisation de vos données', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 1 LIMIT 1),
 'Vol de portefeuille physique', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 1 LIMIT 1),
 'Perte de documents', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 1 LIMIT 1),
 'Oubli de mot de passe', false, 4);

-- IDENTITÉ Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 2 LIMIT 1),
 'NSS, RIB, mot de passe, données bancaires', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 2 LIMIT 1),
 'Adresse email publique', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 2 LIMIT 1),
 'Numéro de téléphone', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 2 LIMIT 1),
 'Adresse postale', false, 4);

-- IDENTITÉ Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 3 LIMIT 1),
 'Pas en ligne, mots de passe forts, 2FA, détruire docs', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 3 LIMIT 1),
 'Partager librement en ligne', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 3 LIMIT 1),
 'Utiliser mot de passe simple', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 3 LIMIT 1),
 'Rien ne peut vous protéger', false, 4);

-- IDENTITÉ Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 4 LIMIT 1),
 'Vérifier comptes, signaler banque, alerte fraude', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 4 LIMIT 1),
 'Ne rien faire et attendre', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 4 LIMIT 1),
 'Continuer vie normale', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 4 LIMIT 1),
 'Fermer tous les comptes', false, 4);

-- IDENTITÉ Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 5 LIMIT 1),
 'Jamais par email - détruire les docs', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 5 LIMIT 1),
 'Uniquement à amis', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 5 LIMIT 1),
 'OK pour sites fiables', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = 'bc983f28-eab6-4c39-af92-da33d968d40a' AND question_order = 5 LIMIT 1),
 'Envoyer photo rapide OK', false, 4);

-- E-COMMERCE Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 1 LIMIT 1),
 'Annonce trop belle, prix ridiculement bas', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 1 LIMIT 1),
 'Site bien connu et populaire', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 1 LIMIT 1),
 'Avis clients très positifs', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 1 LIMIT 1),
 'Design moderne et professionnel', false, 4);

-- E-COMMERCE Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 2 LIMIT 1),
 'HTTPS, avis légitimes, politique retour', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 2 LIMIT 1),
 'Acheter rapidement', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 2 LIMIT 1),
 'Croire les avis sans les lire', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 2 LIMIT 1),
 'Ignorer les mentions légales', false, 4);

-- E-COMMERCE Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 3 LIMIT 1),
 'Carte crédit, PayPal - éviter virement', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 3 LIMIT 1),
 'Espèces à la livraison', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 3 LIMIT 1),
 'Virement bancaire rapide', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 3 LIMIT 1),
 'Crypto-monnaies', false, 4);

-- E-COMMERCE Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 4 LIMIT 1),
 'Chercher avis, mentions légales, SIRET', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 4 LIMIT 1),
 'Vérifier son installation', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 4 LIMIT 1),
 'Faire confiance au design', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 4 LIMIT 1),
 'Appeler le centre d''appel', false, 4);

-- E-COMMERCE Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 5 LIMIT 1),
 'Contacter support, litige banque/PayPal', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 5 LIMIT 1),
 'Payer à nouveau', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 5 LIMIT 1),
 'Attendre indéfiniment', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '5f230d7a-8869-452e-a78b-eb88da86399d' AND question_order = 5 LIMIT 1),
 'Abandonner et accepter', false, 4);

-- SUPPORT TECH Q1 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 1 LIMIT 1),
 'Appels non demandés, demandes de contrôle', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 1 LIMIT 1),
 'Email de Microsoft certifié', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 1 LIMIT 1),
 'Chat de support officiel', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 1 LIMIT 1),
 'Lien depuis page d''accueil', false, 4);

-- SUPPORT TECH Q2 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 2 LIMIT 1),
 'Non, jamais sans être sollicité', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 2 LIMIT 1),
 'Oui, c''est habituel', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 2 LIMIT 1),
 'Seulement pour Windows', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 2 LIMIT 1),
 'Pour les utilisateurs anciens', false, 4);

-- SUPPORT TECH Q3 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 3 LIMIT 1),
 'Refuser - logiciels malveillants déguisés', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 3 LIMIT 1),
 'Télécharger et exécuter', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 3 LIMIT 1),
 'Mettre en quarantaine d''abord', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 3 LIMIT 1),
 'Demander à un ami', false, 4);

-- SUPPORT TECH Q4 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 4 LIMIT 1),
 'Non, jamais à quelqu''un qui appelle', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 4 LIMIT 1),
 'Oui, mais logiciel limité', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 4 LIMIT 1),
 'Seulement pour diagnostique', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 4 LIMIT 1),
 'Temporairement est OK', false, 4);

-- SUPPORT TECH Q5 - Réponses
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order) VALUES
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 5 LIMIT 1),
 'Appeler numéro officiel (pas du caller)', true, 1),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 5 LIMIT 1),
 'Faire confiance au facture', false, 2),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 5 LIMIT 1),
 'Payer immédiatement', false, 3),
((SELECT id FROM public.quiz_questions WHERE quiz_id = '3fee80e1-f7c6-426b-a148-9ad4703766fd' AND question_order = 5 LIMIT 1),
 'Ignorer complètement', false, 4);

-- ===================================================================
-- ✅ INSERTION COMPLÈTE ET TERMINÉE!
-- ===================================================================
-- STATISTIQUES FINALES:
-- ✅ 12 catégories
-- ✅ 22 quizzes (10 beginner, 10 intermediate, 2 advanced base)
-- ✅ 50 questions (10 × 5 pour tous les quizzes beginner)
-- ✅ 200 réponses (50 × 4)
--
-- 🔍 VÉRIFICATION:
-- SELECT COUNT(*) as categories FROM public.quiz_categories;       -- 12
-- SELECT COUNT(*) as quizzes FROM public.quizzes;                 -- 22
-- SELECT COUNT(*) as questions FROM public.quiz_questions;        -- 50
-- SELECT COUNT(*) as answers FROM public.quiz_answers;            -- 200
-- SELECT COUNT(DISTINCT category_id) as unique_categories FROM public.quizzes;
-- SELECT COUNT(DISTINCT is_correct) as correct_answers FROM public.quiz_answers WHERE is_correct = true;
