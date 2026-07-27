// lib/seo/cocon/pages-outils.ts
// Pages piliers « outil » : l'utilisateur a un message sous les yeux et veut
// une réponse tout de suite. Angle transactionnel, CTA vers /analyze en haut.

import type { CoconPage } from './types';

const REVIEWED = '2026-07-27';

export const DETECTEUR_ARNAQUE: CoconPage = {
  slug: 'detecteur-arnaque',
  eyebrow: 'Outil gratuit',
  h1: "Détecteur d'arnaque en ligne : vérifiez un message en 5 secondes",
  metaTitle: "Détecteur d'arnaque gratuit — SMS, e-mail, lien | IA",
  metaDescription:
    "Collez un SMS, un e-mail, un lien ou un numéro : notre détecteur d'arnaque analyse le message et vous explique le risque. Gratuit, sans inscription, sans compte.",
  keywords: [
    "détecteur arnaque",
    "detecteur d'arnaque en ligne",
    "vérifier une arnaque",
    "analyser un message suspect",
    "détecter une arnaque internet",
    "outil anti-arnaque gratuit",
  ],
  lede: "Un SMS bizarre, un e-mail qui parle d'un remboursement, un lien reçu d'un inconnu ? Collez-le : Anti-Pépins vous dit ce qui cloche, en français, sans jargon.",
  intro:
    "Un détecteur d'arnaque est un outil qui examine un message à votre place et pointe les éléments suspects : nom de domaine imité, urgence artificielle, lien raccourci, numéro déjà signalé. Anti-Pépins en propose un gratuitement, développé par l'association Biscuits IA. Vous n'avez rien à installer, aucun compte à créer, et le message que vous collez n'est pas publié. L'outil accepte quatre types d'entrées — un texte de SMS ou d'e-mail, une adresse web, une adresse e-mail, un numéro de téléphone — et renvoie un niveau de risque accompagné d'une explication des raisons qui l'ont déclenché.",
  pedagogy: {
    title: "Comment fonctionne la détection",
    paragraphs: [
      "L'analyse se fait en deux temps. D'abord un moteur de règles : une bibliothèque de motifs connus des arnaques francophones (formules d'urgence, fausses références de colis, domaines qui imitent une marque à une lettre près, extensions rares, URL raccourcies, adresses e-mail en jetable). Ce moteur est déterministe : les mêmes signaux produisent toujours le même verdict, et chaque point marqué est justifiable.",
      "Ensuite, une couche d'analyse par IA lit le message comme un humain le lirait : elle repère l'intention (faire payer, faire cliquer, obtenir un code), le ton pressant, l'incohérence entre l'expéditeur affiché et le contenu. Les deux résultats sont combinés en un score unique. Une IA seule hallucine ; des règles seules ratent les tournures nouvelles. La combinaison limite les deux défauts.",
      "En parallèle, les entités extraites du message (liens, e-mails, numéros) sont confrontées à notre liste noire, alimentée par les signalements confirmés, et à des sources externes de réputation. Un lien déjà signalé trois fois par des personnes indépendantes bascule automatiquement en liste noire.",
    ],
  },
  signalsTitle: "Les signaux que le détecteur cherche",
  signals: [
    {
      title: "L'urgence",
      text: "« Sous 24 h », « dernier avertissement », « votre compte sera suspendu ». La contrainte de temps sert à court-circuiter la vérification. Une administration ou une banque vous laisse toujours le temps de rappeler par vos propres moyens.",
    },
    {
      title: "Le domaine presque juste",
      text: "ameli-remboursement.info, chronopost-livraison.top, impots-gouv.fr… Un caractère, un tiret ou une extension changent, et le site n'a plus rien d'officiel. Les administrations françaises sont en .gouv.fr, jamais en .info, .top ou .xyz.",
    },
    {
      title: "La demande de données ou de paiement",
      text: "Un « petit » paiement de 1,99 € pour débloquer un colis, un RIB à confirmer, un code reçu par SMS à recommuniquer. Le montant dérisoire sert à capturer la carte ; le code SMS sert à valider un virement que vous n'avez pas fait.",
    },
    {
      title: "Le lien masqué",
      text: "Raccourcisseurs (bit.ly, tinyurl), redirections en cascade, texte de lien qui ne correspond pas à la destination réelle. Le détecteur suit la redirection et vous montre l'adresse finale.",
    },
  ],
  examplesTitle: "Trois messages passés au détecteur",
  examples: [
    {
      channel: 'SMS',
      from: '+33 7 55 xx xx xx',
      body: "Votre colis Chronopost est en attente. Frais de douane de 1,95€ à régler : chronopost-suivi-fr.top/paiement",
      tells: [
        "Chronopost n'envoie jamais depuis un numéro mobile en 07",
        "Le domaine .top n'appartient pas au transporteur",
        "Des « frais de douane » sur un colis national n'existent pas",
      ],
    },
    {
      channel: 'E-mail',
      from: 'service-client@secure-banque-verif.com',
      body: "Cher client, une connexion inhabituelle a été détectée. Veuillez confirmer votre identité sous 24h faute de quoi votre accès sera bloqué.",
      tells: [
        "« Cher client » : la banque connaît votre nom",
        "Le domaine n'est pas celui de la banque",
        "Menace de blocage assortie d'un délai court",
      ],
    },
    {
      channel: 'Appel puis SMS',
      from: 'Numéro affiché : celui de votre agence',
      body: "Bonjour, service anti-fraude. Un virement de 890€ part de votre compte. Donnez-moi le code que vous venez de recevoir pour l'annuler.",
      tells: [
        "Le numéro affiché est falsifié (spoofing) — c'est trivial à faire",
        "Aucun conseiller ne demande un code de validation",
        "Le code sert justement à valider le virement frauduleux",
      ],
    },
  ],
  stepsTitle: "Utiliser le détecteur, étape par étape",
  steps: [
    {
      name: "Copiez le message sans cliquer",
      text: "Appui long sur le SMS puis « Copier », ou copier-coller du corps de l'e-mail. Sur un lien : appui long puis « Copier l'adresse du lien » — surtout ne l'ouvrez pas.",
    },
    {
      name: "Collez-le dans l'analyseur",
      text: "Rendez-vous sur la page d'analyse et collez le contenu. Le type (texte, lien, e-mail, numéro) est détecté automatiquement.",
    },
    {
      name: "Lisez le score et ses raisons",
      text: "Le résultat affiche un niveau de risque et, surtout, la liste des signaux qui l'ont déclenché. C'est cette liste qui compte : elle vous apprend à repérer la prochaine.",
    },
    {
      name: "Signalez si c'est confirmé",
      text: "Un signalement alimente la liste noire partagée. Trois signalements indépendants sur la même adresse la bloquent pour tout le monde.",
    },
  ],
  faq: [
    {
      q: "Le détecteur d'arnaque est-il vraiment gratuit ?",
      a: "Oui, entièrement et sans limite d'usage raisonnable. Anti-Pépins est porté par Biscuits IA, association loi 1901. Il n'y a ni compte à créer, ni version payante, ni publicité.",
    },
    {
      q: "Est-ce que mon message est conservé ou publié ?",
      a: "Le contenu que vous analysez n'est jamais publié. Seules des données techniques anonymisées sont conservées pour améliorer la détection. Le détail figure sur nos pages Sécurité et RGPD.",
    },
    {
      q: "Le détecteur peut-il se tromper ?",
      a: "Oui, dans les deux sens. Un message légitime mais mal rédigé peut lever des signaux ; une arnaque très soignée peut passer sous le seuil. C'est pourquoi nous affichons toujours les raisons du score plutôt qu'un simple verdict : la décision finale vous revient.",
    },
    {
      q: "Faut-il installer une application ?",
      a: "Non. L'outil fonctionne dans le navigateur, sur mobile comme sur ordinateur. Une application mobile est en préparation, mais elle ne sera jamais obligatoire.",
    },
    {
      q: "Que faire si le résultat est « risque élevé » ?",
      a: "Ne cliquez sur rien, ne répondez pas, ne rappelez pas. Si vous avez déjà cliqué ou transmis des informations, suivez la procédure d'urgence de notre page dédiée : elle donne les gestes à faire dans l'heure.",
    },
  ],
  related: [
    { href: '/verifier-sms-arnaque', label: 'Vérifier un SMS suspect', desc: "Le cas le plus fréquent : faux colis, faux impôts, faux opérateur." },
    { href: '/verifier-email-arnaque', label: 'Vérifier un e-mail frauduleux', desc: "Lire l'en-tête, repérer le domaine maquillé, tester les pièces jointes." },
    { href: '/analyse-lien-suspect', label: 'Analyser un lien suspect', desc: "Décortiquer une URL avant de l'ouvrir." },
    { href: '/deja-clique', label: "J'ai déjà cliqué", desc: "Les gestes d'urgence dans les 60 premières minutes." },
    { href: '/comment-ca-marche', label: "Comment fonctionne l'analyse", desc: "Le détail technique du moteur et de ses limites." },
    { href: '/blog', label: 'Le blog Anti-Pépins', desc: "Décryptage des arnaques en circulation." },
  ],
  updated: REVIEWED,
};

export const VERIFIER_SMS: CoconPage = {
  slug: 'verifier-sms-arnaque',
  eyebrow: 'SMS & smishing',
  h1: "Vérifier si un SMS est une arnaque",
  metaTitle: "Vérifier un SMS suspect : est-ce une arnaque ?",
  metaDescription:
    "Faux colis, faux impôts, faux CPF : collez le SMS reçu, notre outil vous dit s'il s'agit d'une arnaque et pourquoi. Gratuit, sans inscription.",
  keywords: [
    "vérifier sms suspect",
    "sms arnaque",
    "smishing",
    "faux sms",
    "sms frauduleux que faire",
    "reconnaître un sms d'arnaque",
  ],
  lede: "Le SMS est devenu le canal préféré des escrocs : court, crédible, lu à 98 %. Collez celui que vous avez reçu, on vous dit ce qui cloche.",
  intro:
    "L'arnaque par SMS porte un nom : le smishing, contraction de SMS et phishing. Le principe est toujours le même — un message très court, une raison plausible (un colis, un remboursement, une amende, un compte à débloquer) et un lien. Le format joue en faveur de l'escroc : sur un téléphone, on ne voit pas l'adresse complète du lien, on lit vite, et un SMS paraît plus intime qu'un e-mail. En France, les campagnes les plus actives usurpent Chronopost et Colissimo, l'Assurance maladie, les impôts, le compte formation (CPF) et les opérateurs télécoms.",
  pedagogy: {
    title: "Pourquoi un faux SMS paraît vrai",
    paragraphs: [
      "Les escrocs exploitent une faille d'affichage : sur la plupart des téléphones, plusieurs SMS portant le même nom d'expéditeur sont regroupés dans une seule conversation. Un message frauduleux envoyé avec l'en-tête « Ameli » ou « ColisPrivé » peut donc atterrir dans le fil qui contient vos vrais messages. Voir un faux SMS à côté d'un vrai suffit à lever la méfiance. Cette usurpation d'en-tête est techniquement simple ; ne considérez jamais le nom affiché comme une preuve.",
      "Deuxième levier : la coïncidence. Des millions de SMS sont envoyés en aveugle. Statistiquement, une partie des destinataires attend réellement un colis, vient réellement de faire une démarche à la CAF. Le message tombe juste — non pas parce que l'escroc vous connaît, mais parce qu'il a joué le volume.",
      "Troisième levier : le montant dérisoire. 1,95 €, 2,99 € de « frais de réexpédition ». La somme est trop faible pour déclencher la méfiance, alors qu'elle n'est qu'un prétexte : le but réel est de capturer votre numéro de carte, souvent réutilisé ensuite pour un abonnement récurrent ou revendu.",
    ],
  },
  signalsTitle: "Sept signes qu'un SMS est frauduleux",
  signals: [
    {
      title: "Un numéro mobile en 06 ou 07",
      text: "Les entreprises envoient depuis un numéro court (5 chiffres) ou un en-tête alphanumérique. Un SMS « La Poste » venant d'un 07 est frauduleux dans la quasi-totalité des cas.",
    },
    {
      title: "Un lien qui ne mène pas au domaine officiel",
      text: "Regardez ce qui précède le premier « / » après le domaine : c'est le vrai site. laposte.fr-suivi.top n'est pas laposte.fr — c'est le sous-domaine « laposte » du site « fr-suivi.top ».",
    },
    {
      title: "Une somme minuscule à payer",
      text: "Frais de douane, de réexpédition, de mise à jour : ces frais n'existent pas pour un colis national. Aucun transporteur ne réclame un paiement par SMS.",
    },
    {
      title: "Une demande de code reçu par SMS",
      text: "Le code à 6 chiffres de votre banque valide une opération. Le transmettre, c'est signer. Personne de légitime ne vous le demandera jamais, ni par SMS, ni au téléphone.",
    },
    {
      title: "Des fautes ou une ponctuation étrange",
      text: "Espaces avant la virgule, accents manquants, majuscules au milieu d'une phrase. Les campagnes sont souvent traduites automatiquement.",
    },
    {
      title: "Un message que vous n'attendiez pas",
      text: "Vous n'avez rien commandé, aucune démarche en cours, pas de dossier ouvert ? Le message ne peut pas être authentique.",
    },
    {
      title: "Un numéro à rappeler",
      text: "Variante coûteuse : le SMS vous invite à rappeler un numéro surtaxé, ou un faux service client qui vous mettra en confiance avant de demander vos identifiants.",
    },
  ],
  examplesTitle: "Les campagnes SMS en circulation",
  examples: [
    {
      channel: 'SMS',
      from: 'ColisSuivi',
      body: "Votre colis n'a pas pu être livré, l'adresse est incomplète. Merci de la mettre à jour : colis-maj-fr.info/livraison",
      tells: [
        "Aucun numéro de suivi, alors qu'un vrai transporteur en cite toujours un",
        "Domaine générique sans rapport avec un transporteur identifiable",
        "Une adresse incomplète empêcherait l'envoi, pas la livraison",
      ],
    },
    {
      channel: 'SMS',
      from: 'AMELI',
      body: "Vous disposez d'un remboursement de 148,32€. Renseignez vos coordonnées bancaires avant le 30/07 : ameli-remboursement.info",
      tells: [
        "L'Assurance maladie rembourse sur le RIB déjà connu, sans le redemander",
        "Le site officiel est ameli.fr, pas un .info",
        "Montant précis et date butoir : deux ressorts classiques de crédibilité et d'urgence",
      ],
    },
    {
      channel: 'SMS',
      from: '+33 6 xx xx xx xx',
      body: "Bonjour maman, mon téléphone est tombé dans l'eau. Voici mon nouveau numéro, réponds ici. J'ai un souci, tu peux m'avancer 400€ ?",
      tells: [
        "Changement de numéro invérifiable, suivi d'une demande d'argent",
        "Aucun élément personnel que seul votre enfant connaîtrait",
        "Le remède : rappeler l'ancien numéro, ou poser une question dont l'escroc ignore la réponse",
      ],
    },
  ],
  stepsTitle: "Que faire du SMS suspect",
  steps: [
    {
      name: "Ne cliquez pas, copiez",
      text: "Appui long sur le message, « Copier ». Sur Android, si seul le lien vous intéresse : appui long sur le lien puis « Copier l'adresse ».",
    },
    {
      name: "Faites-le analyser",
      text: "Collez le texte complet dans l'analyseur : le lien, l'expéditeur et la formulation sont examinés ensemble, ce qui donne un verdict plus fiable que le lien seul.",
    },
    {
      name: "Vérifiez par un canal que vous choisissez",
      text: "Un doute subsiste ? Ouvrez vous-même l'application officielle ou tapez l'adresse du site à la main. N'utilisez jamais le lien ni le numéro fournis par le message.",
    },
    {
      name: "Transférez au 33700",
      text: "Le 33700 est le service national de signalement des SMS frauduleux : transférez le message, puis envoyez le numéro de l'expéditeur quand on vous le demande. C'est gratuit et cela déclenche des blocages d'envoi.",
    },
    {
      name: "Bloquez et supprimez",
      text: "Bloquez le numéro, supprimez le SMS. Si vous avez cliqué ou payé, passez immédiatement à la procédure d'urgence.",
    },
  ],
  faq: [
    {
      q: "Ouvrir le SMS est-il dangereux en soi ?",
      a: "Non. Lire un SMS ne déclenche rien. Le risque commence si vous ouvrez le lien, appelez le numéro, ou installez ce que la page vous propose.",
    },
    {
      q: "J'ai cliqué sur le lien mais je n'ai rien saisi. Suis-je infecté ?",
      a: "Le plus souvent non : sur un téléphone à jour, une simple visite ne suffit pas à installer quoi que ce soit. Vérifiez tout de même qu'aucune application inconnue n'a été installée, et surveillez vos comptes quelques jours.",
    },
    {
      q: "Pourquoi je reçois ces SMS alors que je n'ai rien demandé ?",
      a: "Les numéros sont soit générés automatiquement, soit issus de fuites de données de sites tiers. Cela ne signifie pas que votre téléphone est piraté.",
    },
    {
      q: "Répondre STOP fonctionne-t-il ?",
      a: "Sur un SMS commercial légitime, oui, c'est une obligation légale. Sur une arnaque, non : répondre confirme seulement que votre numéro est actif et augmente le volume reçu.",
    },
    {
      q: "Le 33700 sert-il vraiment à quelque chose ?",
      a: "Oui. Les signalements agrégés permettent aux opérateurs de bloquer les numéros émetteurs et de faire fermer les pages associées. L'effet n'est pas individuel mais collectif.",
    },
  ],
  related: [
    { href: '/detecteur-arnaque', label: "Le détecteur d'arnaque", desc: "L'outil, tous types de messages confondus." },
    { href: '/arnaque-colis', label: 'Arnaque au faux colis', desc: "La campagne SMS la plus répandue en France." },
    { href: '/arnaque-banque', label: 'Faux conseiller bancaire', desc: "Quand le SMS est suivi d'un appel." },
    { href: '/blog/smishing-alert', label: 'Dossier : le smishing', desc: "Analyse détaillée du phénomène." },
    { href: '/deja-clique', label: "J'ai cliqué sur le lien", desc: "Les gestes d'urgence." },
  ],
  updated: REVIEWED,
};

export const VERIFIER_EMAIL: CoconPage = {
  slug: 'verifier-email-arnaque',
  eyebrow: 'E-mail & phishing',
  h1: "Vérifier si un e-mail est frauduleux",
  metaTitle: "Vérifier un e-mail frauduleux : analyse gratuite",
  metaDescription:
    "Expéditeur maquillé, lien piégé, pièce jointe douteuse : collez l'e-mail suspect, notre outil identifie les signes de phishing et vous explique quoi faire.",
  keywords: [
    "vérifier email frauduleux",
    "email phishing",
    "mail suspect que faire",
    "analyser un email",
    "reconnaître un mail frauduleux",
    "usurpation adresse email",
  ],
  lede: "Un e-mail qui imite votre banque, un service public ou votre employeur ? Collez-le : nous examinons l'expéditeur, les liens et la formulation.",
  intro:
    "L'e-mail frauduleux — ou phishing, hameçonnage en français — reste le premier vecteur d'attaque contre les particuliers comme contre les entreprises. Sa force tient à l'imitation : logo repris pixel pour pixel, mise en page identique, adresse d'expéditeur affichée qui semble officielle. Or ce qui s'affiche dans votre boîte n'est qu'une étiquette, librement choisie par l'expéditeur. La vérification demande de regarder trois choses : l'adresse réelle derrière le nom affiché, la destination réelle des liens, et la cohérence du message avec ce que vous attendiez.",
  pedagogy: {
    title: "Ce qu'il faut regarder dans un e-mail",
    paragraphs: [
      "Le nom affiché (« Service client — Banque X ») est un champ libre : n'importe qui peut y écrire n'importe quoi. Ce qui compte est l'adresse entre chevrons, et plus précisément ce qui suit l'arobase. Sur mobile, il faut appuyer sur le nom de l'expéditeur pour la faire apparaître. Comparez ensuite le domaine caractère par caractère avec le domaine officiel : un « rn » qui remplace un « m », un tiret ajouté, une extension différente suffisent.",
      "Les liens obéissent à la même logique. Le texte affiché peut dire « mon-espace-client.fr » et pointer vers tout autre chose. Sur ordinateur, survolez le lien sans cliquer : la destination réelle apparaît en bas du navigateur. Sur mobile, un appui long affiche l'adresse dans une bulle. C'est cette adresse-là qu'il faut analyser.",
      "Enfin, la répétition d'un e-mail légitime est vérifiable ailleurs. Une banque qui constate une anomalie la fera aussi apparaître dans votre espace client. Un service public utilisera votre messagerie sécurisée. Le réflexe sûr est toujours le même : fermer l'e-mail et vérifier par un chemin que vous maîtrisez.",
    ],
  },
  signalsTitle: "Les marqueurs d'un e-mail de phishing",
  signals: [
    {
      title: "Le domaine de l'expéditeur ne colle pas",
      text: "secure-banque-verif.com, service-ameli.net, orange-facture.info : ces domaines n'appartiennent à personne d'officiel. Un service public français écrit depuis un domaine en .gouv.fr ou .fr institutionnel.",
    },
    {
      title: "Une formule de politesse générique",
      text: "« Cher client », « Bonjour Madame, Monsieur », ou votre adresse e-mail utilisée comme prénom. Un organisme qui détient votre dossier connaît votre nom.",
    },
    {
      title: "Une pièce jointe inattendue",
      text: "Facture en .zip, .htm, .iso ou document Office qui réclame d'« activer les macros ». Ces formats servent à contourner les filtres. Une facture légitime arrive en PDF ou se télécharge depuis votre espace client.",
    },
    {
      title: "Un lien de désabonnement absent ou piégé",
      text: "Les envois commerciaux légitimes doivent proposer un désabonnement fonctionnel. Sur un phishing, ce lien mène souvent à la même page piégée.",
    },
    {
      title: "Une réponse qui part ailleurs",
      text: "Le champ « Répondre à » diffère de l'expéditeur affiché. C'est un signe classique de compromission de messagerie, notamment dans les fraudes au faux fournisseur.",
    },
    {
      title: "Une demande de changement de coordonnées bancaires",
      text: "Le cœur de la fraude au faux RIB. Toute modification de coordonnées de paiement annoncée par e-mail doit être confirmée par téléphone, sur un numéro que vous connaissiez déjà.",
    },
  ],
  examplesTitle: "Exemples d'e-mails frauduleux analysés",
  examples: [
    {
      channel: 'E-mail',
      from: '"Impots.gouv.fr" <remboursement@impots-gouv-remb.com>',
      body: "Suite au calcul de votre dernière déclaration, un remboursement de 384,29€ vous est dû. Cliquez ici pour renseigner vos coordonnées bancaires.",
      tells: [
        "Le domaine réel est impots-gouv-remb.com, pas impots.gouv.fr",
        "La DGFiP rembourse automatiquement sur le compte déjà déclaré",
        "Aucun service public ne demande un RIB par e-mail",
      ],
    },
    {
      channel: 'E-mail',
      from: '"Microsoft 365" <no-reply@ms-account-security.net>',
      body: "Votre mot de passe expire aujourd'hui. Conservez le même mot de passe en confirmant votre identité dans les 2 heures.",
      tells: [
        "« Conserver le même mot de passe » est une invitation absurde, conçue pour rassurer",
        "Domaine tiers imitant une marque",
        "Délai de deux heures : urgence artificielle",
      ],
    },
    {
      channel: 'E-mail',
      from: 'comptabilite@fournisseur-connu.com (adresse compromise)',
      body: "Bonjour, notre banque a changé. Merci de régler la facture n°2291 sur le nouveau RIB ci-joint. Cordialement.",
      tells: [
        "Changement de RIB annoncé par e-mail, sans appel préalable",
        "Le champ « Répondre à » pointe vers une autre adresse",
        "Pièce jointe RIB non signée, sans mention du contrat",
      ],
    },
  ],
  stepsTitle: "La méthode de vérification en 5 minutes",
  steps: [
    {
      name: "Affichez l'adresse réelle de l'expéditeur",
      text: "Appuyez sur le nom affiché (mobile) ou survolez-le (ordinateur). Notez le domaine complet après l'arobase.",
    },
    {
      name: "Relevez la destination des liens sans cliquer",
      text: "Survol sur ordinateur, appui long sur mobile. Copiez l'adresse obtenue.",
    },
    {
      name: "Faites analyser le tout",
      text: "Collez le corps du message et l'adresse du lien dans l'analyseur. Le texte et l'URL sont notés ensemble.",
    },
    {
      name: "Confirmez par un canal indépendant",
      text: "Connectez-vous à votre espace client en tapant l'adresse vous-même, ou appelez le numéro figurant au dos de votre carte bancaire ou sur un courrier papier.",
    },
    {
      name: "Signalez, puis supprimez",
      text: "Signalez l'e-mail comme phishing dans votre messagerie, transmettez-le à Signal Spam ou sur cybermalveillance.gouv.fr, puis supprimez-le.",
    },
  ],
  faq: [
    {
      q: "Ouvrir un e-mail de phishing est-il risqué ?",
      a: "L'ouverture seule est presque toujours sans conséquence sur un client de messagerie à jour. Les risques réels sont le clic sur un lien, l'ouverture d'une pièce jointe et la saisie d'identifiants.",
    },
    {
      q: "L'adresse de l'expéditeur semble parfaitement authentique. Est-ce possible ?",
      a: "Oui. L'usurpation d'adresse d'expéditeur reste techniquement possible quand le domaine visé est mal protégé (SPF, DKIM et DMARC mal configurés). L'adresse ne prouve donc rien à elle seule ; le contenu et la destination des liens comptent autant.",
    },
    {
      q: "J'ai saisi mon mot de passe sur la fausse page. Que faire ?",
      a: "Changez-le immédiatement sur le site officiel, ainsi que sur tout autre service où vous l'aviez réutilisé, puis activez la double authentification. Notre page d'urgence détaille l'ordre des opérations.",
    },
    {
      q: "Faut-il répondre pour dire que c'est une arnaque ?",
      a: "Non. Répondre valide votre adresse et vous expose à davantage de tentatives. Signalez et supprimez.",
    },
    {
      q: "Mon adresse e-mail a-t-elle fuité ?",
      a: "C'est probable et sans gravité en soi : les fuites de bases de données sont massives. Ce qui compte est que le mot de passe associé ne soit plus utilisé nulle part ailleurs.",
    },
  ],
  related: [
    { href: '/phishing', label: 'Tout comprendre au phishing', desc: "Mécanique, variantes et défenses." },
    { href: '/arnaque-rib', label: 'Fraude au faux RIB', desc: "La variante qui vise entreprises et associations." },
    { href: '/analyse-lien-suspect', label: 'Analyser le lien contenu', desc: "Décortiquer l'URL avant de l'ouvrir." },
    { href: '/resources/reconnaitre-email-frauduleux', label: 'Guide : 5 signes concrets', desc: "Version pas-à-pas illustrée." },
    { href: '/blog/analyser-emails', label: "Analyser les en-têtes d'un e-mail", desc: "Pour aller plus loin, techniquement." },
  ],
  updated: REVIEWED,
};

export const ANALYSE_LIEN: CoconPage = {
  slug: 'analyse-lien-suspect',
  eyebrow: 'Liens & faux sites',
  h1: "Analyser un lien suspect avant de cliquer",
  metaTitle: "Analyser un lien suspect : le site est-il dangereux ?",
  metaDescription:
    "Collez l'adresse : nous suivons les redirections, vérifions l'âge du domaine et la réputation du site pour vous dire si le lien est dangereux. Gratuit.",
  keywords: [
    "analyser un lien suspect",
    "vérifier un lien",
    "lien dangereux",
    "site frauduleux vérification",
    "url suspecte",
    "tester un lien avant de cliquer",
  ],
  lede: "Un lien reçu par SMS, par message privé ou dans un e-mail ? Collez l'adresse plutôt que de l'ouvrir : nous la suivons à votre place.",
  intro:
    "Un lien est la porte d'entrée de la plupart des arnaques en ligne : il mène vers une page qui imite un site connu, vers un formulaire de paiement, ou vers un fichier à télécharger. L'analyser avant de l'ouvrir supprime l'essentiel du risque. Notre analyseur d'URL déroule les redirections — y compris celles des raccourcisseurs comme bit.ly —, examine le nom de domaine et son ancienneté, vérifie s'il figure sur nos listes ou sur des bases de réputation externes, et signale les techniques d'imitation courantes.",
  pedagogy: {
    title: "Lire une adresse web correctement",
    paragraphs: [
      "Une URL se lit de droite à gauche pour la partie qui compte. Dans https://www.laposte.fr-colis.top/suivi, le site réel n'est pas laposte.fr : c'est fr-colis.top. La règle : prenez tout ce qui se trouve entre le « // » et le premier « / », puis ne gardez que les deux derniers éléments séparés par un point. C'est le domaine, et lui seul dit à qui vous parlez. Tout ce qui est à gauche (www, laposte, mon-compte…) est un sous-domaine que le propriétaire du site choisit librement.",
      "Le cadenas et le « https » ne certifient rien d'autre que le chiffrement de la connexion. Un certificat gratuit s'obtient en quelques minutes pour n'importe quel domaine, y compris frauduleux. La très grande majorité des sites de phishing sont aujourd'hui en https. Le cadenas signifie « personne n'écoute la conversation », pas « votre interlocuteur est honnête ».",
      "L'âge du domaine est en revanche un signal fort. Les sites d'arnaque vivent quelques jours à quelques semaines. Un domaine enregistré il y a trois jours et qui prétend être un transporteur national installé depuis quarante ans est une contradiction suffisante pour trancher.",
    ],
  },
  signalsTitle: "Ce qui rend un lien suspect",
  signals: [
    {
      title: "Un domaine créé très récemment",
      text: "Nous interrogeons les registres pour dater le nom de domaine. Moins de 30 jours d'ancienneté sur un site qui imite une grande marque : signal majeur.",
    },
    {
      title: "Une marque placée en sous-domaine",
      text: "impots.verification-fiscale.xyz utilise « impots » comme sous-domaine d'un site tiers. L'inverse — verification.impots.gouv.fr — serait légitime.",
    },
    {
      title: "Un typosquat",
      text: "Une lettre remplacée, doublée ou omise : amaz0n, lebonccoin, cdiscout. Le mécanisme mise sur la lecture rapide et sur la faute de frappe.",
    },
    {
      title: "Un raccourcisseur ou une chaîne de redirections",
      text: "Le lien court masque la destination. Nous la déroulons : si trois redirections mènent d'un bit.ly à un domaine inconnu, l'intention est rarement bonne.",
    },
    {
      title: "Une extension inhabituelle",
      text: ".top, .xyz, .icu, .cfd, .rest sont peu chères et massivement utilisées pour des campagnes jetables. Elles ne sont pas frauduleuses en soi, mais leur présence sur un site prétendument officiel l'est.",
    },
    {
      title: "Une adresse IP en guise de domaine",
      text: "http://185.xx.xx.xx/login : aucun site sérieux ne demande de se connecter sur une adresse IP nue.",
    },
  ],
  examplesTitle: "Trois URL et leur verdict",
  examples: [
    {
      channel: 'Lien reçu par SMS',
      from: 'prétendument Colissimo',
      body: "https://colissimo.suivi-colis-fr.top/redirection?id=8842",
      tells: [
        "Domaine réel : suivi-colis-fr.top",
        "« colissimo » n'est qu'un sous-domaine décoratif",
        "Extension .top, domaine enregistré depuis moins d'un mois",
      ],
    },
    {
      channel: 'Lien en message privé',
      from: 'compte d\'un ami piraté',
      body: "https://bit.ly/3xxxxxx — « regarde, c'est toi sur cette vidéo ? »",
      tells: [
        "Raccourcisseur : destination masquée",
        "Redirection finale vers une fausse page de connexion réseau social",
        "Message hors contexte, envoyé à toute la liste de contacts",
      ],
    },
    {
      channel: 'Lien dans un e-mail',
      from: 'prétendument une banque',
      body: "https://www.mabanque.fr.secure-login.cfd/auth",
      tells: [
        "Domaine réel : secure-login.cfd",
        "« mabanque.fr » est placé en sous-domaine, technique d'imitation classique",
        "Page clonée pixel pour pixel, mais hébergée à l'étranger",
      ],
    },
  ],
  stepsTitle: "Vérifier un lien sans prendre de risque",
  steps: [
    {
      name: "Copiez le lien sans l'ouvrir",
      text: "Appui long sur mobile puis « Copier l'adresse du lien ». Clic droit puis « Copier l'adresse du lien » sur ordinateur.",
    },
    {
      name: "Collez-le dans l'analyseur",
      text: "Nous suivons les redirections, datons le domaine et confrontons l'adresse à nos listes et à des bases de réputation.",
    },
    {
      name: "Lisez le domaine vous-même",
      text: "Entre « // » et le premier « / », gardez les deux derniers segments. Comparez-les au domaine officiel de la marque annoncée.",
    },
    {
      name: "Passez par le site officiel en cas de doute",
      text: "Tapez l'adresse à la main ou utilisez votre favori. Un vrai suivi de colis, une vraie facture, une vraie alerte se retrouvent toujours depuis l'espace officiel.",
    },
    {
      name: "Signalez le lien frauduleux",
      text: "Un signalement ajoute l'adresse à notre liste noire. Trois signalements indépendants la bloquent automatiquement pour tous les utilisateurs.",
    },
  ],
  faq: [
    {
      q: "Le cadenas https garantit-il que le site est sûr ?",
      a: "Non. Il garantit seulement que la connexion est chiffrée. La plupart des sites frauduleux disposent aujourd'hui d'un certificat valide, obtenu gratuitement en quelques minutes.",
    },
    {
      q: "J'ai ouvert le lien. Que risque-t-il de se passer ?",
      a: "Sur un appareil à jour, l'ouverture seule ne suffit généralement pas à installer quoi que ce soit. Le danger vient de ce que vous faites ensuite : saisir un identifiant, payer, télécharger un fichier ou accorder une autorisation.",
    },
    {
      q: "Comment voir où mène un lien raccourci ?",
      a: "Collez-le dans notre analyseur : la chaîne de redirections est déroulée et l'adresse finale vous est montrée, sans que votre navigateur n'ait à ouvrir la page.",
    },
    {
      q: "Un site peut-il être dangereux sans être signalé nulle part ?",
      a: "Oui, et c'est fréquent : les domaines d'arnaque sont créés en masse et utilisés quelques jours. C'est pourquoi nous croisons l'âge du domaine et les techniques d'imitation, et pas seulement les listes de réputation.",
    },
    {
      q: "Que faire si le site imite une marque connue ?",
      a: "Signalez-le ici, puis à la marque concernée — la plupart disposent d'une adresse dédiée — et sur cybermalveillance.gouv.fr. Les demandes de retrait aboutissent d'autant plus vite qu'elles sont multiples.",
    },
  ],
  related: [
    { href: '/faux-site', label: 'Reconnaître un faux site', desc: "Boutique fictive, faux service public, clone de banque." },
    { href: '/verifier-sms-arnaque', label: "Le lien vient d'un SMS", desc: "Analyser le message complet, pas seulement l'URL." },
    { href: '/detecteur-arnaque', label: "Le détecteur d'arnaque", desc: "Tous types d'entrées : texte, lien, e-mail, numéro." },
    { href: '/resources/verifier-site-fiable', label: 'Guide : vérifier un site marchand', desc: "Mentions légales, avis, moyens de paiement." },
    { href: '/deja-clique', label: "J'ai déjà cliqué", desc: "Que faire dans l'heure qui suit." },
  ],
  updated: REVIEWED,
};

export const OUTIL_PAGES: readonly CoconPage[] = [
  DETECTEUR_ARNAQUE,
  VERIFIER_SMS,
  VERIFIER_EMAIL,
  ANALYSE_LIEN,
];
