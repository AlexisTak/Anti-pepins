/**
 * Données initiales pour le système de quiz
 * Ces données peuvent être utilisées pour peupler la base de données
 * avec des quiz de démonstration sur les techniques d'Escroquerie web
 */

export const initialQuizCategories = [
  {
    name: 'Phishing',
    description: 'Apprenez à identifier les tentatives de phishing',
    color: '#EF4444',
    icon: '🎣',
  },
  {
    name: 'Faux Sites Web',
    description: 'Détectez les contrefaçons de sites populaires',
    color: '#F97316',
    icon: '🌐',
  },
  {
    name: 'Ingénierie Sociale',
    description: 'Comprenez les tactiques de manipulation',
    color: '#EAB308',
    icon: '🎭',
  },
  {
    name: 'Malware et Virus',
    description: 'Identifiez les signes de compromission',
    color: '#DC2626',
    icon: '🦠',
  },
  {
    name: 'Escroquerie aux Investissements',
    description: 'Reconnaître les promesses fallacieuses',
    color: '#7C3AED',
    icon: '💰',
  },
];

export const initialQuizzes = [
  {
    title: 'Quiz Phishing Débutant',
    description: 'Testez vos connaissances de base sur les attaques par phishing',
    difficulty: 'beginner',
    categoryIndex: 0, // Phishing
  },
  {
    title: 'Quiz Faux Sites - Intermédiaire',
    description: 'Saurez-vous distinguer un vrai site d\'un faux?',
    difficulty: 'intermediate',
    categoryIndex: 1, // Faux Sites
  },
  {
    title: 'Quiz Ingénierie Sociale - Avancé',
    description: 'Niveau expert pour les tactiques de manipulation',
    difficulty: 'advanced',
    categoryIndex: 2, // Ingénierie Sociale
  },
];

export const initialQuestions = [
  // Phishing Beginner - 10 questions
  {
    quizIndex: 0,
    question_text: 'Qu\'est-ce que le phishing?',
    explanation: 'Le phishing est une tentative de fraude visant à obtenir des données sensibles en se faisant passer pour une source fiable.',
    question_order: 1,
    answers: [
      { answer_text: 'Une technique de pêche à la ligne en ligne', is_correct: false, answer_order: 1 },
      { answer_text: 'Une tentative de vol de données en se faisant passer pour une entité de confiance', is_correct: true, answer_order: 2 },
      { answer_text: 'Un logiciel qui bloque les publicités', is_correct: false, answer_order: 3 },
      { answer_text: 'Une méthode pour améliorer votre wifi', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Quel est un indicateur commun d\'un email de phishing?',
    explanation: 'Les emails de phishing contiennent souvent des adresses email suspectes, des demandes urgentes, ou des liens malveillants.',
    question_order: 2,
    answers: [
      { answer_text: 'Une adresse email officielle exacte', is_correct: false, answer_order: 1 },
      { answer_text: 'Une adresse email légèrement différente (ex: noreply-paypa1.com)', is_correct: true, answer_order: 2 },
      { answer_text: 'Un logo haute résolution', is_correct: false, answer_order: 3 },
      { answer_text: 'Une signature professionnelle complète', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Que devriez-vous faire si vous recevez un email suspect d\'une "banque"?',
    explanation: 'Les banques n\'envoient jamais d\'emails vous demandant de cliquer sur un lien pour entrer vos identifiants. Contactez directement votre banque.',
    question_order: 3,
    answers: [
      { answer_text: 'Cliquer immédiatement sur le lien pour vérifier', is_correct: false, answer_order: 1 },
      { answer_text: 'Ignorer l\'email', is_correct: false, answer_order: 2 },
      { answer_text: 'Appeler directement votre banque par le numéro officiel', is_correct: true, answer_order: 3 },
      { answer_text: 'Répondre par email avec vos identifiants', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Pourquoi les Escroquerieurs utilisent-ils l\'urgence dans leurs emails?',
    explanation: 'L\'urgence pousse les gens à agir sans réfléchir. Les Escroquerieurs l\'utilisent pour contourner la pensée critique.',
    question_order: 4,
    answers: [
      { answer_text: 'Pour être professionnel', is_correct: false, answer_order: 1 },
      { answer_text: 'Pour faire peur et forcer une action rapide sans réflexion', is_correct: true, answer_order: 2 },
      { answer_text: 'Parce que c\'est la norme commerciale', is_correct: false, answer_order: 3 },
      { answer_text: 'Pour améliorer la lisibilité', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Comment vérifier si un lien est sécurisé avant de cliquer?',
    explanation: 'Passez votre souris sur le lien (sans cliquer) pour voir l\'URL réelle. Vérifiez qu\'elle est officielle et commence par https://',
    question_order: 5,
    answers: [
      { answer_text: 'Cliquer directement', is_correct: false, answer_order: 1 },
      { answer_text: 'Passer la souris dessus pour voir l\'URL réelle', is_correct: true, answer_order: 2 },
      { answer_text: 'Faire confiance au texte du lien', is_correct: false, answer_order: 3 },
      { answer_text: 'Ignorer les liens suspectes', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Qu\'est-ce qu\'un certificat SSL/TLS?',
    explanation: 'Un certificat SSL/TLS chiffre la connexion entre vous et le site. Les sites légitimes l\'utilisent. Cherchez le cadenas 🔒.',
    question_order: 6,
    answers: [
      { answer_text: 'Une décoration sur les sites web', is_correct: false, answer_order: 1 },
      { answer_text: 'Un chiffrement de la connexion entre vous et le site web', is_correct: true, answer_order: 2 },
      { answer_text: 'Une permission de la police', is_correct: false, answer_order: 3 },
      { answer_text: 'Un logo de sécurité optionnel', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Quels types de données les Escroquerieurs cherchent-ils généralement?',
    explanation: 'Les Escroquerieurs visent les mots de passe, identifiants, numéros de carte de crédit, et numéros de sécurité sociale.',
    question_order: 7,
    answers: [
      { answer_text: 'Votre couleur préférée', is_correct: false, answer_order: 1 },
      { answer_text: 'Identifiants, mots de passe, et données bancaires', is_correct: true, answer_order: 2 },
      { answer_text: 'Votre adresse physique seulement', is_correct: false, answer_order: 3 },
      { answer_text: 'Vos articles de blog préférés', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Que faire si vous avez accidentellement cliqué sur un lien de phishing?',
    explanation: 'N\'entrez aucune donnée. Fermez le navigateur, changez vos mots de passe, et alertez votre établissement financier.',
    question_order: 8,
    answers: [
      { answer_text: 'Ignorer et continuer', is_correct: false, answer_order: 1 },
      { answer_text: 'Fermer le navigateur et changer vos mots de passe', is_correct: true, answer_order: 2 },
      { answer_text: 'Entrer vos données pour voir ce qui se passe', is_correct: false, answer_order: 3 },
      { answer_text: 'Attendre et voir', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Quel est le rôle d\'une authentification multifacteur (2FA)?',
    explanation: '2FA ajoute une couche supplémentaire de sécurité. Même si votre mot de passe est volé, le compte reste protégé.',
    question_order: 9,
    answers: [
      { answer_text: 'Ralentir votre connexion', is_correct: false, answer_order: 1 },
      { answer_text: 'Ajouter une deuxième vérification pour protéger votre compte', is_correct: true, answer_order: 2 },
      { answer_text: 'Doublez votre mot de passe', is_correct: false, answer_order: 3 },
      { answer_text: 'Envoyer votre mot de passe par email', is_correct: false, answer_order: 4 },
    ],
  },
  {
    quizIndex: 0,
    question_text: 'Quelles sont les bonnes pratiques pour les mots de passe?',
    explanation: 'Utilisez des mots de passe longs (12+ caractères), uniques, aléatoires, et activez la 2FA partout où c\'est possible.',
    question_order: 10,
    answers: [
      { answer_text: 'Utiliser le même mot de passe partout', is_correct: false, answer_order: 1 },
      { answer_text: 'Longs, uniques, complexes, et avec 2FA activée', is_correct: true, answer_order: 2 },
      { answer_text: 'Écrire vos mots de passe sur un post-it', is_correct: false, answer_order: 3 },
      { answer_text: 'Utiliser votre date de naissance', is_correct: false, answer_order: 4 },
    ],
  },
];
