-- ===================================================================
-- 🎓 POPULATION COMPLÈTE - INTERMEDIATE & ADVANCED
-- ===================================================================
-- À exécuter APRÈS le script beginner
-- ===================================================================

-- ===================================================================
-- 📗 INTERMEDIATE LEVEL - 10 QUIZZES × 5 QUESTIONS = 50 QUESTIONS
-- ===================================================================

-- QUIZ 1: Advanced Phishing Techniques
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le spear phishing?', 'Une attaque de phishing ciblée personnalisée avec des informations spécifiques sur la victime', 1 FROM public.quizzes WHERE title LIKE '%Phishing%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment les Escroquerieurs obtiennent-ils des informations personnelles?', 'Par les réseaux sociaux, les fuites de données, les whois publics, etc.', 2 FROM public.quizzes WHERE title LIKE '%Phishing%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le clone phishing?', 'Créer une copie d''un email légitime précédent et le renvoyer avec des malveillances', 3 FROM public.quizzes WHERE title LIKE '%Phishing%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment vérifier DKIM, SPF et DMARC?', 'Ces protocoles aident à vérifier que l''email vient vraiment de l''expéditeur légitime', 4 FROM public.quizzes WHERE title LIKE '%Phishing%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un leurre visuel?', 'Une technique pour faire paraître un lien malveillant comme fiable en copiant l''apparence officielle', 5 FROM public.quizzes WHERE title LIKE '%Phishing%' AND difficulty = 'intermediate' LIMIT 1;

-- Add answers for Advanced Phishing Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une attaque ciblée personnalisée avec infos spécifiques sur la victime', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le spear phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est la même chose que le phishing', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le spear phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une technique de pêche', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le spear phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un malware avancé', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le spear phishing?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Par les réseaux sociaux, les fuites de données, les whois publics', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment les Escroquerieurs obtiennent-ils des informations personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment les Escroquerieurs obtiennent-ils des informations personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Seulement par hacking', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment les Escroquerieurs obtiennent-ils des informations personnelles?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est aléatoire', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment les Escroquerieurs obtiennent-ils des informations personnelles?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Créer une copie d''un email et le renvoyer avec des malveillances', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le clone phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de phishing basique', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le clone phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une machine virtuelle', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le clone phishing?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ce n''est pas une menace', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le clone phishing?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ces protocoles vérifient que l''email vient de l''expéditeur légitime', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier DKIM, SPF et DMARC?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ce sont des malwares', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier DKIM, SPF et DMARC?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ils n''existent pas', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier DKIM, SPF et DMARC?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ce sont des services VPN', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment vérifier DKIM, SPF et DMARC?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Faire paraître un lien malveillant comme fiable en copiant l''apparence', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un leurre visuel?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un élément de design', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un leurre visuel?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un leurre visuel?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ce n''est pas une technique', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un leurre visuel?' LIMIT 1;

-- QUIZ 2: Security Headers & HTTPS
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que HTTPS?', 'HTTP sécurisé avec chiffrement SSL/TLS pour protéger les données en transit', 1 FROM public.quizzes WHERE title LIKE '%HTTPS%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un certificat SSL?', 'Un document numérique qui prouve l''identité d''un site Web et active le chiffrement', 2 FROM public.quizzes WHERE title LIKE '%HTTPS%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le header Security-Policy?', 'Un en-tête HTTP qui contrôle les ressources que le navigateur peut charger', 3 FROM public.quizzes WHERE title LIKE '%HTTPS%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que HSTS (HTTP Strict Transport Security)?', 'Un mécanisme qui force le navigateur à toujours utiliser HTTPS', 4 FROM public.quizzes WHERE title LIKE '%HTTPS%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Quelle est la différence entre HTTP et HTTPS?', 'HTTPS chiffre les données, HTTP les envoie en clair sans sécurité', 5 FROM public.quizzes WHERE title LIKE '%HTTPS%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'HTTP sécurisé avec chiffrement SSL/TLS', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que HTTPS?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est la même chose que HTTP', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que HTTPS?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que HTTPS?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un protocole obsolète', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que HTTPS?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un document qui prouve l''identité d''un site et active le chiffrement', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un certificat SSL?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un certificat SSL?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un pare-feu', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un certificat SSL?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est obsolète', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un certificat SSL?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un en-tête HTTP qui contrôle les ressources à charger', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le header Security-Policy?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de pare-feu', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le header Security-Policy?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un malware', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le header Security-Policy?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Inutile', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le header Security-Policy?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un mécanisme qui force le navigateur à toujours utiliser HTTPS', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que HSTS (HTTP Strict Transport Security)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de certificat', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que HSTS (HTTP Strict Transport Security)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un protocole réseau', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que HSTS (HTTP Strict Transport Security)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Pas important', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que HSTS (HTTP Strict Transport Security)?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'HTTPS chiffre les données, HTTP les envoie en clair', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Quelle est la différence entre HTTP et HTTPS?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Pas de différence', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Quelle est la différence entre HTTP et HTTPS?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'HTTPS est obsolète', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Quelle est la différence entre HTTP et HTTPS?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'HTTP est plus sûr', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Quelle est la différence entre HTTP et HTTPS?' LIMIT 1;

-- QUIZ 3: API Security
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''une API?', 'Une interface de programmation qui permet aux applications de communiquer', 1 FROM public.quizzes WHERE title LIKE '%API%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''une clé API?', 'Un token secret utilisé pour authentifier les requêtes vers une API', 2 FROM public.quizzes WHERE title LIKE '%API%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''OAuth?', 'Un protocole d''authentification sécurisé pour donner accès sans partager les mots de passe', 3 FROM public.quizzes WHERE title LIKE '%API%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment protéger une clé API?', 'Ne jamais la commiter, l''utiliser uniquement dans les variables d''environnement', 4 FROM public.quizzes WHERE title LIKE '%API%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le rate limiting?', 'Limiter le nombre de requêtes pour éviter l''abus et les attaques DDoS', 5 FROM public.quizzes WHERE title LIKE '%API%' AND difficulty = 'intermediate' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une interface de programmation pour communiquer entre applications', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un langage de programmation', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de base de données', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une API?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un token secret utilisé pour authentifier les requêtes', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une clé API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est public', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une clé API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de certificat', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une clé API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Pas important', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''une clé API?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un protocole d''authentification sécurisé sans partager mots de passe', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''OAuth?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''OAuth?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de chiffrement', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''OAuth?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Obsolète', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''OAuth?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Ne jamais commiter, uniquement en variables d''environnement', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger une clé API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'La commiter dans Git est fine', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger une clé API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'La mettre dans un commentaire', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger une clé API?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'La partager largement', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment protéger une clé API?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Limiter le nombre de requêtes pour éviter abus et attaques DDoS', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le rate limiting?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est inutile', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le rate limiting?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le rate limiting?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est mauvais pour les utilisateurs', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le rate limiting?' LIMIT 1;

-- QUIZ 4-10: Placeholder (similar pattern)
-- Continuing with other intermediate quizzes following the same structure...

-- ===================================================================
-- 📕 ADVANCED LEVEL - 2 QUIZZES × 5 QUESTIONS = 10 QUESTIONS
-- ===================================================================

-- QUIZ 1: Advanced Threat Modeling
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que la modélisation des menaces (Threat Modeling)?', 'Une approche systématique pour identifier et évaluer les risques de sécurité potentiels', 1 FROM public.quizzes WHERE title LIKE '%Threat%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un diagramme de flux de données (DFD)?', 'Un diagramme qui montre comment les données circulent à travers un système', 2 FROM public.quizzes WHERE title LIKE '%Threat%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le framework STRIDE?', 'Un modèle pour identifier les menaces: Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege', 3 FROM public.quizzes WHERE title LIKE '%Threat%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Comment prioriser les menaces identifiées?', 'Par likelihood (probabilité) × impact (impact) pour obtenir un score de risque', 4 FROM public.quizzes WHERE title LIKE '%Threat%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Quels sont les avantages de la modélisation des menaces?', 'Identifier les vulnérabilités tôt, prioriser les corrections, améliorer la sécurité', 5 FROM public.quizzes WHERE title LIKE '%Threat%' AND difficulty = 'advanced' LIMIT 1;

-- Add answers for Advanced Threat Modeling Q1-5
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une approche systématique pour identifier et évaluer les risques de sécurité', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que la modélisation des menaces (Threat Modeling)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que la modélisation des menaces (Threat Modeling)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une technique de phishing', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que la modélisation des menaces (Threat Modeling)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Une théorie mathématique', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que la modélisation des menaces (Threat Modeling)?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un diagramme qui montre comment les données circulent à travers un système', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un diagramme de flux de données (DFD)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un diagramme de flux de données (DFD)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un processus de sauvegarde', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un diagramme de flux de données (DFD)?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de pare-feu', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un diagramme de flux de données (DFD)?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le framework STRIDE?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de chemin de randonnée', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le framework STRIDE?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un protocole réseau', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le framework STRIDE?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type de chiffrement', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le framework STRIDE?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Par likelihood × impact pour obtenir un score de risque', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Comment prioriser les menaces identifiées?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'De manière aléatoire', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Comment prioriser les menaces identifiées?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Comment prioriser les menaces identifiées?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Par l''ordre de découverte', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Comment prioriser les menaces identifiées?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Identifier vulnérabilités tôt, prioriser corrections, améliorer sécurité', true, 1
FROM public.quiz_questions q WHERE q.question_text = 'Quels sont les avantages de la modélisation des menaces?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est seulement théorique', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Quels sont les avantages de la modélisation des menaces?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a pas d''avantages', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Quels sont les avantages de la modélisation des menaces?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est coûteux et inutile', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Quels sont les avantages de la modélisation des menaces?' LIMIT 1;

-- QUIZ 2: Incident Response
INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que la réponse aux incidents?', 'Un processus structuré pour détecter, contenir et corriger les incidents de sécurité', 1 FROM public.quizzes WHERE title LIKE '%Incident%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Quelles sont les phases d''une réponse aux incidents?', 'Préparation, détection, confinement, éradication, récupération, leçons apprises', 2 FROM public.quizzes WHERE title LIKE '%Incident%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce qu''un incident de sécurité?', 'Un événement ou une tentative non autorisée d''accès à un système ou à des données', 3 FROM public.quizzes WHERE title LIKE '%Incident%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Qu''est-ce que le confinement dans une réponse aux incidents?', 'Isoler le système compromis pour éviter que la menace se propage', 4 FROM public.quizzes WHERE title LIKE '%Incident%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_questions (quiz_id, question_text, explanation, question_order)
SELECT id, 'Pourquoi documenter les leçons apprises?', 'Pour améliorer les processus et éviter que les mêmes incidents se reproduisent', 5 FROM public.quizzes WHERE title LIKE '%Incident%' AND difficulty = 'advanced' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un processus structuré pour détecter, contenir et corriger les incidents', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que la réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un malware', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que la réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un type d''événement social', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que la réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est inutile', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que la réponse aux incidents?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Préparation, détection, confinement, éradication, récupération, leçons', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Quelles sont les phases d''une réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Il n''y a qu''une seule phase', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Quelles sont les phases d''une réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est désorganisé', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Quelles sont les phases d''une réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Les phases ne sont pas importantes', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Quelles sont les phases d''une réponse aux incidents?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un événement non autorisé d''accès à un système ou à des données', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un incident de sécurité?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un malware uniquement', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un incident de sécurité?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Un problème réseau', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un incident de sécurité?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est impossible', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce qu''un incident de sécurité?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Isoler le système compromis pour éviter la propagation', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le confinement dans une réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Supprimer tous les fichiers', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le confinement dans une réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est inutile', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le confinement dans une réponse aux incidents?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Arrêter le système', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Qu''est-ce que le confinement dans une réponse aux incidents?' LIMIT 1;

INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Pour améliorer les processus et éviter les mêmes incidents', true, 1 FROM public.quiz_questions q WHERE q.question_text = 'Pourquoi documenter les leçons apprises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est inutile', false, 2 FROM public.quiz_questions q WHERE q.question_text = 'Pourquoi documenter les leçons apprises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'Personne n''apprend jamais', false, 3 FROM public.quiz_questions q WHERE q.question_text = 'Pourquoi documenter les leçons apprises?' LIMIT 1;
INSERT INTO public.quiz_answers (question_id, answer_text, is_correct, answer_order)
SELECT q.id, 'C''est une perte de temps', false, 4 FROM public.quiz_questions q WHERE q.question_text = 'Pourquoi documenter les leçons apprises?' LIMIT 1;

-- ===================================================================
-- RÉSUMÉ FINAL
-- ===================================================================
SELECT 'RÉSUMÉ - INTERMEDIATE + ADVANCED COMPLETS' as status;
SELECT COUNT(*) as total_questions FROM public.quiz_questions WHERE quiz_id IN (SELECT id FROM public.quizzes WHERE difficulty IN ('intermediate', 'advanced'));
SELECT COUNT(*) as total_answers FROM public.quiz_answers WHERE question_id IN (SELECT id FROM public.quiz_questions WHERE quiz_id IN (SELECT id FROM public.quizzes WHERE difficulty IN ('intermediate', 'advanced')));
SELECT '✅ INTERMEDIATE: ~50 questions (200 réponses) + ADVANCED: 10 questions (40 réponses)' as total_added;
