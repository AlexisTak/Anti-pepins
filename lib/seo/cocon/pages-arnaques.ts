// lib/seo/cocon/pages-arnaques.ts
// Pages piliers « type d'arnaque » : l'utilisateur cherche à comprendre une
// mécanique précise (faux colis, faux conseiller, deepfake…). Angle
// informationnel large, qui redistribue vers les guides et articles détaillés.

import type { CoconPage } from './types';

const REVIEWED = '2026-07-27';

export const PHISHING: CoconPage = {
  slug: 'phishing',
  eyebrow: 'Hameçonnage',
  h1: "Phishing : comprendre, reconnaître et réagir",
  metaTitle: "Phishing : reconnaître un hameçonnage et réagir",
  metaDescription:
    "Qu'est-ce que le phishing, comment le repérer en trois réflexes et que faire si vous avez cliqué. Explications claires et outil de vérification gratuit.",
  keywords: [
    "phishing",
    "hameçonnage",
    "reconnaître un phishing",
    "phishing exemple",
    "que faire après un phishing",
    "protection phishing",
  ],
  lede: "Le phishing consiste à se faire passer pour un organisme de confiance afin d'obtenir vos identifiants, vos coordonnées bancaires ou un code de validation.",
  intro:
    "Le phishing — hameçonnage en français — est une attaque qui ne vise pas votre machine mais votre attention. L'escroc imite un émetteur légitime (banque, service public, transporteur, employeur), crée une raison d'agir vite, et vous conduit vers un formulaire qui capture ce que vous saisissez. Il se décline par e-mail, par SMS (smishing), par téléphone (vishing), par QR code (quishing) et par messagerie instantanée. Le point commun de toutes ces variantes : à un moment, on vous demande de sortir de vos habitudes — cliquer sur un lien fourni plutôt que d'ouvrir vous-même votre application, communiquer un code plutôt que de vérifier une opération.",
  pedagogy: {
    title: "Comment se déroule une attaque de phishing",
    paragraphs: [
      "Première étape, la collecte : l'attaquant récupère des adresses e-mail ou des numéros, souvent issus de fuites de données publiques. Aucune sélection fine n'est nécessaire ; le volume compense le manque de ciblage. Une campagne rentable n'a besoin que de quelques dixièmes de pourcent de réussite.",
      "Deuxième étape, l'appât : un message calibré sur une situation banale et vérifiable — un colis en attente, un remboursement, une facture, une connexion inhabituelle. Il est conçu pour que le destinataire se dise « c'est possible ». S'y ajoute une contrainte de temps, qui empêche la vérification.",
      "Troisième étape, la capture : une page clonée, hébergée sur un domaine créé pour l'occasion, recueille identifiants ou données bancaires. Les kits de phishing modernes relaient la saisie en temps réel vers le vrai site, ce qui permet à l'attaquant de récupérer aussi le code de double authentification pendant qu'il est encore valide. C'est pourquoi ne jamais communiquer un code reçu compte davantage que la simple présence d'une double authentification.",
      "Quatrième étape, l'exploitation : virement, achat, revente des identifiants, ou utilisation de votre boîte mail pour attaquer vos contacts. Les premières minutes après la saisie sont donc décisives.",
    ],
  },
  signalsTitle: "Les invariants d'un message de phishing",
  signals: [
    {
      title: "Une action urgente demandée",
      text: "Compte bloqué, colis retourné, amende majorée : le délai court est presque toujours artificiel. Un organisme légitime accepte que vous rappeliez plus tard par vos propres moyens.",
    },
    {
      title: "Un lien fourni plutôt qu'un chemin connu",
      text: "Le message vous évite délibérément le passage par le site ou l'application officiels, seul endroit où l'anomalie annoncée serait vérifiable.",
    },
    {
      title: "Une demande d'information que le destinataire possède déjà",
      text: "Votre banque connaît votre RIB, l'Assurance maladie connaît votre numéro de sécurité sociale. Redemander ce qu'on possède déjà n'a aucun sens opérationnel.",
    },
    {
      title: "Un code de validation à transmettre",
      text: "Aucun conseiller, aucun service technique, aucun livreur n'a besoin d'un code reçu sur votre téléphone. Ce code signe une opération.",
    },
    {
      title: "Une pression émotionnelle",
      text: "Peur (fraude en cours), gain (remboursement), honte (contenu compromettant), autorité (police, fisc). L'émotion vise à suspendre l'analyse.",
    },
  ],
  examplesTitle: "Les variantes les plus vues en France",
  examples: [
    {
      channel: 'E-mail',
      from: 'faux service public',
      body: "Remboursement d'impôts / CAF / Assurance maladie disponible : renseignez vos coordonnées bancaires pour le percevoir.",
      tells: [
        "Les remboursements publics utilisent le RIB déjà déclaré",
        "Aucun organisme public ne collecte de RIB par e-mail",
        "Le domaine n'est pas en .gouv.fr",
      ],
    },
    {
      channel: 'Téléphone (vishing)',
      from: 'numéro de votre agence, falsifié',
      body: "Service anti-fraude : une opération suspecte est en cours, je vous accompagne pour l'annuler. Confirmez le code que vous recevez.",
      tells: [
        "L'affichage du numéro appelant est falsifiable sans compétence particulière",
        "Le « code d'annulation » valide en réalité le virement",
        "Un vrai conseiller vous laissera raccrocher et rappeler le numéro de votre carte",
      ],
    },
    {
      channel: 'QR code (quishing)',
      from: 'autocollant sur un horodateur ou une borne',
      body: "Scannez pour payer votre stationnement — QR collé par-dessus l'original.",
      tells: [
        "Un QR code physique peut être recouvert par un autre",
        "La page de paiement demande des données inhabituelles",
        "Le domaine affiché après le scan n'est pas celui de la ville ou de l'opérateur",
      ],
    },
  ],
  stepsTitle: "Réagir à une tentative de phishing",
  steps: [
    {
      name: "Ne suivez aucun lien du message",
      text: "Fermez-le. Si l'information annoncée est réelle, vous la retrouverez en vous connectant vous-même au service concerné.",
    },
    {
      name: "Faites analyser le message",
      text: "Collez-le dans l'analyseur : vous obtenez le niveau de risque et surtout la liste des signaux, utile pour reconnaître la prochaine tentative.",
    },
    {
      name: "Signalez",
      text: "Phishing par e-mail : Signal Spam et votre bouton « signaler comme hameçonnage ». Par SMS : transfert au 33700. Dans tous les cas : cybermalveillance.gouv.fr, et ici pour alimenter la liste noire partagée.",
    },
    {
      name: "Si vous avez saisi quelque chose, agissez dans l'heure",
      text: "Changez le mot de passe concerné et tous ses jumeaux, activez la double authentification, faites opposition si des données bancaires sont en jeu, puis déposez plainte.",
    },
  ],
  faq: [
    {
      q: "Quelle différence entre phishing, smishing et vishing ?",
      a: "Le mécanisme est identique, seul le canal change : e-mail pour le phishing, SMS pour le smishing, appel téléphonique pour le vishing. On parle aussi de quishing pour les QR codes piégés.",
    },
    {
      q: "La double authentification protège-t-elle du phishing ?",
      a: "Elle élève fortement la barre mais ne suffit pas : les kits de phishing relaient votre saisie en direct vers le vrai site et récupèrent le code pendant sa validité. Une clé de sécurité physique ou une validation dans l'application bancaire résiste, contrairement à un code SMS recopié.",
    },
    {
      q: "Comment savoir si un message vient vraiment de ma banque ?",
      a: "Ne cherchez pas à trancher depuis le message. Ouvrez votre application ou appelez le numéro figurant au dos de votre carte. Toute alerte réelle y apparaîtra.",
    },
    {
      q: "J'ai cliqué mais rien saisi, dois-je m'inquiéter ?",
      a: "Le risque est faible sur un appareil à jour. Vérifiez qu'aucune application ou extension inconnue n'a été installée, et surveillez vos comptes quelques jours.",
    },
    {
      q: "Pourquoi les fautes d'orthographe sont-elles fréquentes ?",
      a: "En partie par traduction automatique, en partie volontairement : un message grossier filtre les personnes les plus attentives et ne retient que les cibles les plus susceptibles d'aller jusqu'au bout.",
    },
  ],
  related: [
    { href: '/verifier-email-arnaque', label: 'Vérifier un e-mail', desc: "La méthode de contrôle en cinq minutes." },
    { href: '/verifier-sms-arnaque', label: 'Vérifier un SMS', desc: "Smishing : les campagnes en cours." },
    { href: '/arnaque-banque', label: 'Faux conseiller bancaire', desc: "La forme la plus coûteuse du vishing." },
    { href: '/blog/comment-reconnaitre-phishing', label: 'Article : reconnaître un phishing', desc: "Analyse détaillée avec captures." },
    { href: '/quiz', label: 'Testez-vous', desc: "Sauriez-vous repérer les pièges ? Quiz en 5 minutes." },
  ],
  updated: REVIEWED,
};

export const ARNAQUE_COLIS: CoconPage = {
  slug: 'arnaque-colis',
  eyebrow: 'Faux transporteurs',
  h1: "Arnaque au colis : le SMS de livraison qui n'en est pas un",
  metaTitle: "Arnaque au colis : reconnaître un faux SMS de livraison",
  metaDescription:
    "Frais de douane, adresse à corriger, colis en attente : comment reconnaître un faux SMS Chronopost, Colissimo ou DHL, et que faire si vous avez payé.",
  keywords: [
    "arnaque colis",
    "faux sms colis",
    "arnaque chronopost",
    "faux sms colissimo",
    "frais de douane arnaque",
    "colis en attente sms",
  ],
  lede: "« Votre colis est en attente, réglez 1,95 € de frais. » C'est la campagne d'arnaque la plus massive en France. Voici comment la reconnaître.",
  intro:
    "L'arnaque au colis exploite un fait statistique simple : à tout moment, une part importante de la population attend une livraison. Un SMS générique envoyé en masse tombe donc juste pour beaucoup de destinataires. Le message annonce un colis bloqué et demande une petite somme — frais de douane, de réexpédition, de mise à jour d'adresse. Ce montant dérisoire n'est pas le but : il sert à faire saisir un numéro de carte bancaire, ensuite réutilisé pour des prélèvements récurrents, un abonnement caché ou une revente. Les marques usurpées sont toujours les mêmes : Chronopost, Colissimo, La Poste, DHL, UPS, Mondial Relay, Colis Privé.",
  pedagogy: {
    title: "Pourquoi cette arnaque fonctionne si bien",
    paragraphs: [
      "Elle repose sur trois appuis. Le premier est la vraisemblance : recevoir un avis de passage est banal, et les vrais transporteurs communiquent effectivement par SMS. Le deuxième est le montant : personne ne se méfie de 1,95 €, alors qu'on hésiterait devant 195 €. Le troisième est l'imitation graphique : la page de paiement reproduit à l'identique le site du transporteur, souvent mieux que ne le ferait un site officiel ancien.",
      "La suite est moins visible. Une fois la carte saisie, deux scénarios dominent. Soit un abonnement mensuel discret est souscrit sur un service fictif, avec des prélèvements de quelques dizaines d'euros qui passent inaperçus pendant des mois. Soit les données sont revendues et utilisées ailleurs, parfois plusieurs semaines plus tard — le décalage rendant le lien difficile à établir.",
      "Variante en hausse : après le paiement, un « conseiller bancaire » appelle la victime pour l'aider à « annuler la transaction frauduleuse ». C'est le même groupe. L'appel sert à obtenir les codes de validation nécessaires à un virement bien plus important.",
    ],
  },
  signalsTitle: "Reconnaître un faux SMS de livraison",
  signals: [
    {
      title: "Des frais réclamés",
      text: "Aucun transporteur ne demande de paiement par SMS pour livrer un colis national. Des frais de douane n'existent que pour un envoi hors Union européenne, et se règlent sur le site officiel ou à la livraison.",
    },
    {
      title: "Aucun numéro de suivi",
      text: "Un vrai avis mentionne le numéro de suivi de votre colis. Un faux reste vague : « votre colis », sans référence, parce que l'expéditeur ne sait pas qui vous êtes.",
    },
    {
      title: "Un expéditeur en 06 ou 07",
      text: "Les transporteurs utilisent un numéro court ou un nom d'expéditeur. Un SMS venant d'un mobile personnel n'est pas légitime.",
    },
    {
      title: "Un domaine qui n'est pas celui du transporteur",
      text: "chronopost-suivi.top, colissimo-livraison.info : le vrai domaine est chronopost.fr, laposte.fr, dhl.com. Vérifiez ce qui précède le premier « / ».",
    },
    {
      title: "Un colis que vous n'attendez pas",
      text: "Si aucune commande n'est en cours, la question est réglée. Et si une commande est en cours, vérifiez son statut depuis le site du marchand, pas depuis le SMS.",
    },
  ],
  examplesTitle: "Les formulations qui circulent",
  examples: [
    {
      channel: 'SMS',
      from: 'Chronopost (en-tête usurpé)',
      body: "Votre colis est en attente de paiement des frais de douane (1,95€). Réglez ici pour éviter le retour à l'expéditeur : chrono-douane.top",
      tells: [
        "Frais de douane sur un colis national : impossible",
        "Menace de retour à l'expéditeur pour créer l'urgence",
        "Domaine .top sans lien avec Chronopost",
      ],
    },
    {
      channel: 'SMS',
      from: '+33 7 xx xx xx xx',
      body: "Colis en attente : adresse incomplète. Mettez à jour vos informations sous 48h : maj-livraison-colis.info",
      tells: [
        "Une adresse incomplète bloquerait l'expédition, pas la livraison",
        "Le formulaire réclame carte bancaire « pour vérification »",
        "Aucune mention de commande ni de marchand",
      ],
    },
    {
      channel: 'E-mail',
      from: '"DHL Express" <notice@dhl-parcel-fr.cfd>',
      body: "Your parcel is on hold. Pay 2,99€ customs clearance. — mélange français/anglais, logo repris.",
      tells: [
        "Mélange de langues dans le même message",
        "Domaine dhl-parcel-fr.cfd, créé quelques jours plus tôt",
        "Le vrai DHL renvoie vers dhl.com avec un numéro de suivi",
      ],
    },
  ],
  stepsTitle: "Que faire face à un faux SMS de colis",
  steps: [
    {
      name: "Ne payez rien, ne cliquez pas",
      text: "Copiez le message et faites-le analyser. Le montant faible est précisément l'appât.",
    },
    {
      name: "Vérifiez la commande à la source",
      text: "Ouvrez le site ou l'application du marchand chez qui vous avez commandé : le suivi réel s'y trouve. Sinon, saisissez le numéro de suivi sur le site officiel du transporteur, tapé à la main.",
    },
    {
      name: "Signalez au 33700 et ici",
      text: "Transférez le SMS au 33700, puis signalez l'adresse sur Anti-Pépins pour alimenter la liste noire partagée.",
    },
    {
      name: "Si vous avez payé : opposition immédiate",
      text: "Appelez votre banque ou faites opposition depuis l'application, puis surveillez les prélèvements des mois suivants — l'abonnement caché est le mode d'exploitation le plus courant.",
    },
    {
      name: "Méfiez-vous de l'appel qui suit",
      text: "Un « conseiller » qui rappelle pour annuler la transaction fait partie de l'arnaque. Raccrochez et rappelez le numéro au dos de votre carte.",
    },
  ],
  faq: [
    {
      q: "J'ai payé 1,95 €, que peut-il vraiment m'arriver ?",
      a: "Le prélèvement lui-même est négligeable ; le problème est que votre numéro de carte, sa date d'expiration et son cryptogramme sont désormais entre les mains des escrocs. Faites opposition sans attendre et contrôlez vos relevés sur plusieurs mois.",
    },
    {
      q: "Des frais de douane peuvent-ils être réels ?",
      a: "Oui, pour un colis venant de l'extérieur de l'Union européenne. Ils sont alors réclamés par le transporteur via son site officiel ou payés à la livraison, jamais via un lien reçu par SMS.",
    },
    {
      q: "Comment savoir si mon vrai colis est concerné ?",
      a: "Passez par le marchand : il connaît le transporteur et le numéro de suivi. Un vrai suivi est toujours accessible sans payer.",
    },
    {
      q: "Pourquoi je reçois ces SMS sans rien avoir commandé ?",
      a: "Les envois sont massifs et non ciblés. Recevoir ce SMS ne signifie ni que votre numéro est compromis, ni que quelqu'un connaît vos achats.",
    },
    {
      q: "Un colis peut-il être livré sans que j'aie rien commandé ?",
      a: "Cela arrive : c'est la fraude au « brushing », où un vendeur envoie un colis non sollicité pour publier un faux avis vérifié à votre nom. Vous n'avez rien à payer et rien à renvoyer.",
    },
  ],
  related: [
    { href: '/verifier-sms-arnaque', label: 'Vérifier le SMS reçu', desc: "L'analyse complète du message." },
    { href: '/analyse-lien-suspect', label: 'Analyser le lien', desc: "Voir où mène l'adresse sans l'ouvrir." },
    { href: '/arnaque-banque', label: "L'appel qui suit le paiement", desc: "Faux conseiller : le second étage de l'arnaque." },
    { href: '/resources/colis-jamais-recu', label: 'Guide : colis jamais reçu', desc: "Vos recours quand la commande est réelle." },
    { href: '/deja-clique', label: "J'ai payé, que faire", desc: "Procédure d'urgence et opposition." },
  ],
  updated: REVIEWED,
};

export const ARNAQUE_BANQUE: CoconPage = {
  slug: 'arnaque-banque',
  eyebrow: 'Fraude bancaire',
  h1: "Faux conseiller bancaire : l'arnaque qui vide un compte en dix minutes",
  metaTitle: "Faux conseiller bancaire : reconnaître l'arnaque",
  metaDescription:
    "Un « conseiller » appelle depuis le numéro de votre banque pour annuler un virement suspect. C'est l'arnaque la plus coûteuse en France. Les réflexes qui l'arrêtent.",
  keywords: [
    "faux conseiller bancaire",
    "arnaque bancaire téléphone",
    "arnaque virement",
    "spoofing bancaire",
    "faux sms banque",
    "fraude carte bancaire",
  ],
  lede: "Le numéro affiché est celui de votre agence, l'interlocuteur connaît vos dernières opérations, et il veut vous « protéger ». C'est précisément le scénario de l'arnaque.",
  intro:
    "L'arnaque au faux conseiller bancaire est la fraude qui coûte le plus cher aux particuliers français, avec des préjudices allant couramment de quelques milliers à plusieurs dizaines de milliers d'euros. Elle combine trois techniques : l'usurpation du numéro appelant (spoofing), qui fait apparaître le numéro réel de votre agence sur votre écran ; l'exploitation de données obtenues auparavant par phishing, qui permet à l'escroc de citer votre nom, votre banque et parfois vos dernières opérations ; et une mise en scène d'urgence — « une fraude est en cours sur votre compte, je vous accompagne pour la bloquer ». La victime croit se défendre alors qu'elle valide elle-même l'opération frauduleuse.",
  pedagogy: {
    title: "Le déroulé type de l'appel",
    paragraphs: [
      "L'appel commence par une mise en confiance : l'interlocuteur se présente comme le service anti-fraude, donne un nom, un matricule, cite votre agence. Il énonce une opération suspecte que vous ne reconnaissez pas — c'est vrai, elle n'existe pas — et propose de l'annuler. Le ton est calme, professionnel, jamais agressif : la panique est du côté de la victime, pas de l'escroc.",
      "Vient ensuite la demande décisive, formulée comme une simple formalité de sécurité : valider une notification dans l'application, communiquer un code reçu par SMS, ou « déplacer les fonds vers un compte sécurisé ». Chacune de ces actions autorise en réalité un virement vers un compte contrôlé par l'escroc. Le code reçu n'annule rien : il signe.",
      "Enfin, la consolidation : on vous demande de ne pas parler de l'opération à l'agence « pour ne pas alerter le fraudeur », ou de confirmer par téléphone toute demande de votre banque. Ce cloisonnement retarde la découverte, souvent de plusieurs heures — le temps que les fonds soient transférés puis dispersés.",
      "Sur le plan juridique, la position de la banque est souvent de refuser le remboursement en invoquant une « négligence grave » du client. La Cour de cassation et la Banque de France ont toutefois rappelé que la seule communication de données obtenues par manœuvre frauduleuse ne caractérise pas automatiquement cette négligence. Un refus se conteste : service réclamation, puis médiateur bancaire.",
    ],
  },
  signalsTitle: "Les phrases qui doivent faire raccrocher",
  signals: [
    {
      title: "« Communiquez-moi le code reçu par SMS »",
      text: "Aucun employé de banque ne demande ce code, jamais, sous aucun prétexte. Ce code valide une opération : le donner, c'est l'autoriser.",
    },
    {
      title: "« Validez la notification dans votre application »",
      text: "Regardez ce que la notification autorise réellement : c'est écrit dessus. Si le texte mentionne un virement ou un bénéficiaire, refusez.",
    },
    {
      title: "« Nous allons mettre vos fonds en sécurité »",
      text: "Un « compte sécurisé » ou « compte tampon » n'existe pas. Une banque bloque un compte, elle ne déplace pas votre argent ailleurs.",
    },
    {
      title: "« N'en parlez pas à votre agence »",
      text: "Consigne d'isolement, systématique dans ce scénario. Aucun service anti-fraude ne demande le secret vis-à-vis de sa propre agence.",
    },
    {
      title: "« Installez cet outil d'assistance »",
      text: "Toute demande d'installation d'un logiciel de prise en main à distance est une prise de contrôle de votre appareil.",
    },
    {
      title: "Le numéro affiché est celui de votre banque",
      text: "Ce n'est pas un gage d'authenticité : l'affichage du numéro appelant est falsifiable sans compétence technique particulière.",
    },
  ],
  examplesTitle: "Deux scénarios réels",
  examples: [
    {
      channel: 'Appel',
      from: "numéro affiché : celui de l'agence",
      body: "Bonjour M. X, service sécurité de votre banque. Nous voyons un virement de 2 480€ vers un bénéficiaire en Lituanie. Vous confirmez que ce n'est pas vous ? Je le bloque, validez simplement la notification pour l'annuler.",
      tells: [
        "La notification à valider autorise en réalité le virement",
        "Le montant précis crée la crédibilité et la panique",
        "La banque bloque une opération sans votre validation",
      ],
    },
    {
      channel: 'SMS puis appel',
      from: "en-tête usurpé de la banque",
      body: "Alerte : tentative de paiement de 899€ chez un marchand étranger. Si ce n'est pas vous, appelez le 09 xx xx xx xx.",
      tells: [
        "Le numéro à rappeler est celui de l'escroc",
        "Rappeler soi-même donne un faux sentiment de contrôle",
        "Le vrai numéro est au dos de la carte, jamais dans le SMS",
      ],
    },
  ],
  stepsTitle: "Les réflexes qui bloquent l'arnaque",
  steps: [
    {
      name: "Raccrochez, toujours",
      text: "Raccrocher n'est jamais une faute. Si l'appel était légitime, vous rappellerez. Attendez une minute avant de composer le nouveau numéro, ou utilisez un autre téléphone : la ligne peut rester ouverte.",
    },
    {
      name: "Rappelez le numéro au dos de votre carte",
      text: "C'est le seul numéro fiable — pas celui du SMS, pas celui de l'e-mail, pas celui affiché pendant l'appel.",
    },
    {
      name: "Ne communiquez jamais un code de validation",
      text: "Ni par téléphone, ni par SMS, ni dans un formulaire atteint depuis un lien. Le code autorise une opération.",
    },
    {
      name: "Si l'opération est partie : opposition et blocage",
      text: "Faites opposition immédiatement, demandez le blocage du virement par écrit (e-mail à l'agence, horodaté) et conservez toutes les traces.",
    },
    {
      name: "Déposez plainte et contestez un éventuel refus",
      text: "Plainte au commissariat ou en ligne, contestation écrite auprès de votre banque, puis saisine du médiateur bancaire si le remboursement est refusé. Un refus motivé par la « négligence grave » n'est pas définitif.",
    },
  ],
  faq: [
    {
      q: "Comment l'escroc connaît-il mon nom et ma banque ?",
      a: "Généralement via un phishing antérieur, un formulaire frauduleux rempli des semaines plus tôt, ou une fuite de données d'un site tiers. Sa connaissance de quelques éléments ne prouve rien.",
    },
    {
      q: "Le numéro affiché était bien celui de ma banque, comment est-ce possible ?",
      a: "Par usurpation d'affichage (spoofing). N'importe quel numéro peut être affiché à l'appelé. C'est justement pourquoi le rappel sur un numéro connu de vous est la seule vérification valable.",
    },
    {
      q: "Ma banque doit-elle me rembourser ?",
      a: "Pour une opération non autorisée, le principe légal est le remboursement. La banque peut le refuser en invoquant une négligence grave, mais la jurisprudence considère que la seule remise de données sous manœuvre frauduleuse ne suffit pas à la caractériser. Contestez par écrit, puis saisissez le médiateur.",
    },
    {
      q: "Que faire dans les premières minutes ?",
      a: "Opposition, blocage des accès en ligne, changement des mots de passe bancaires, demande écrite de rappel du virement. Chaque minute compte : au-delà de quelques heures, les fonds sont dispersés.",
    },
    {
      q: "Comment protéger un proche âgé ?",
      a: "Une consigne unique et mémorisable vaut mieux qu'une liste : « on ne donne jamais un code, on raccroche et on rappelle le numéro au dos de la carte ». Un plafond de virement bas et une alerte SMS sur chaque opération limitent aussi fortement le préjudice.",
    },
  ],
  related: [
    { href: '/arnaque-rib', label: 'Fraude au faux RIB', desc: "La variante qui vise les paiements de factures." },
    { href: '/phishing', label: "L'étage précédent : le phishing", desc: "D'où viennent les données utilisées pendant l'appel." },
    { href: '/verifier-sms-arnaque', label: 'Le SMS qui précède', desc: "Fausse alerte bancaire par SMS." },
    { href: '/resources/faux-email-banque', label: 'Guide : faux e-mail de banque', desc: "Repérer l'imitation." },
    { href: '/deja-clique', label: "Le virement est parti", desc: "Procédure d'urgence détaillée." },
  ],
  updated: REVIEWED,
};

export const ARNAQUE_RIB: CoconPage = {
  slug: 'arnaque-rib',
  eyebrow: 'Faux RIB & virements',
  h1: "Arnaque au faux RIB : quand un virement part chez l'escroc",
  metaTitle: "Arnaque au faux RIB : repérer un changement de compte",
  metaDescription:
    "Un fournisseur annonce un nouveau RIB par e-mail ? C'est la fraude au faux RIB. Comment la détecter, la procédure de contrôle et les recours en cas de virement.",
  keywords: [
    "arnaque rib",
    "faux rib",
    "fraude au virement",
    "changement de rib frauduleux",
    "fraude au président",
    "faux fournisseur",
  ],
  lede: "Une facture habituelle, un e-mail qui annonce un changement de coordonnées bancaires : le virement part, l'argent aussi. C'est la fraude qui touche le plus les associations et les TPE.",
  intro:
    "La fraude au faux RIB — ou fraude au changement de coordonnées bancaires — consiste à faire modifier le compte de destination d'un paiement légitime. L'escroc n'a pas besoin de pirater votre banque : il lui suffit de vous convaincre d'envoyer volontairement l'argent ailleurs. Elle prend deux formes principales. Côté entreprise ou association : un faux fournisseur, parfois depuis une boîte mail réellement compromise, annonce un nouveau RIB juste avant l'échéance d'une facture. Côté particulier : un faux notaire, un faux artisan, un faux propriétaire réclame le paiement d'un acompte, d'un solde de vente ou d'un dépôt de garantie sur un compte contrôlé par l'escroc.",
  pedagogy: {
    title: "Comment l'escroc obtient les bonnes informations",
    paragraphs: [
      "Le point de départ est presque toujours une messagerie compromise, celle du fournisseur ou celle du client. L'attaquant lit les échanges pendant des semaines, apprend les montants, les échéances, le ton employé, les prénoms utilisés. Quand il intervient, son message est cohérent avec l'historique : c'est ce qui le rend crédible, bien plus que la qualité de la mise en page.",
      "Certains vont plus loin et créent un domaine jumeau, à un caractère près du domaine réel, pour poursuivre la conversation même après la fermeture de la boîte compromise. Un « rn » à la place d'un « m », un tiret ajouté, une extension .co au lieu de .com : dans un fil de discussion déjà engagé, personne ne relit l'adresse.",
      "Dans le monde immobilier, la même mécanique vise les fonds de vente : l'escroc s'insère dans l'échange entre l'acheteur et l'étude notariale et fournit un RIB de substitution quelques jours avant la signature. Les montants concernés se comptent en dizaines ou centaines de milliers d'euros, ce qui explique l'investissement des groupes organisés.",
      "La contre-mesure est procédurale, pas technique : toute modification de coordonnées bancaires est confirmée par téléphone, sur un numéro déjà connu et jamais celui indiqué dans le message qui annonce le changement.",
    ],
  },
  signalsTitle: "Les signes d'une demande de RIB frauduleuse",
  signals: [
    {
      title: "Le changement arrive juste avant l'échéance",
      text: "Le calendrier n'est pas un hasard : la pression du délai décourage la vérification.",
    },
    {
      title: "Le nouveau RIB est dans un autre pays",
      text: "Un IBAN étranger pour un fournisseur français de longue date mérite un appel systématique, même si l'IBAN européen est parfaitement légal.",
    },
    {
      title: "Le champ « Répondre à » diffère de l'expéditeur",
      text: "Signe classique : le message semble venir du bon contact, mais la réponse part vers l'escroc.",
    },
    {
      title: "Le domaine est un jumeau",
      text: "Comparez lettre par lettre avec un ancien e-mail du même interlocuteur. Ne comparez pas au nom affiché, qui est libre.",
    },
    {
      title: "Le ton change subtilement",
      text: "Tutoiement/vouvoiement inhabituel, formule de politesse différente, demande de confidentialité. Dans la fraude au président, l'urgence et le secret sont explicites.",
    },
    {
      title: "On vous dissuade d'appeler",
      text: "« Je suis en déplacement », « ne me joignez que par e-mail » : l'escroc évite le canal qui le démasquerait.",
    },
  ],
  examplesTitle: "Trois mises en scène courantes",
  examples: [
    {
      channel: 'E-mail',
      from: 'comptabilite@fournisseur-habituel.com (domaine jumeau : .co au lieu de .com)',
      body: "Bonjour, suite à un changement de banque, merci de régler la facture 2291 sur le RIB ci-joint. Les anciennes coordonnées ne sont plus actives.",
      tells: [
        "Extension du domaine modifiée d'un caractère",
        "Aucune mention du contrat ni du contact habituel",
        "Le RIB joint est un PDF non signé",
      ],
    },
    {
      channel: 'E-mail (fraude au président)',
      from: "adresse imitant celle du dirigeant",
      body: "Je suis en négociation confidentielle sur une acquisition. Merci de procéder à un virement de 48 000€ aujourd'hui, sans en parler à l'équipe. Je compte sur votre discrétion.",
      tells: [
        "Urgence + secret + autorité hiérarchique : la triade caractéristique",
        "Contournement explicite des procédures internes",
        "Demande faite en fin de semaine ou en période de congés",
      ],
    },
    {
      channel: 'E-mail',
      from: "prétendument l'étude notariale",
      body: "Veuillez trouver les coordonnées bancaires pour le versement des fonds de la vente prévue vendredi.",
      tells: [
        "Une étude notariale communique ses coordonnées par un canal sécurisé et les confirme par téléphone",
        "L'IBAN diffère de celui figurant sur les documents déjà signés",
        "Le message arrive à quelques jours de la signature",
      ],
    },
  ],
  stepsTitle: "La procédure qui empêche le virement frauduleux",
  steps: [
    {
      name: "Appliquez la règle du rappel systématique",
      text: "Tout changement de coordonnées bancaires est confirmé par téléphone, sur un numéro figurant dans vos contrats ou votre annuaire interne — jamais sur celui indiqué dans l'e-mail annonçant le changement.",
    },
    {
      name: "Comparez l'adresse à un ancien échange",
      text: "Ouvrez un e-mail ancien du même interlocuteur et comparez le domaine caractère par caractère.",
    },
    {
      name: "Faites analyser le message",
      text: "Collez l'e-mail dans l'analyseur : domaine jumeau, incohérence entre expéditeur et champ de réponse, formulation d'urgence sont détectés.",
    },
    {
      name: "Exigez une double validation interne",
      text: "Au-dessus d'un seuil défini, deux personnes valident tout virement vers un nouveau bénéficiaire. C'est la mesure la plus efficace pour une association ou une TPE, et elle ne coûte rien.",
    },
    {
      name: "Virement déjà parti : agissez dans l'heure",
      text: "Demandez immédiatement le rappel de fonds (recall) à votre banque, par écrit et horodaté, déposez plainte, et informez le vrai fournisseur — sa messagerie est probablement compromise.",
    },
  ],
  faq: [
    {
      q: "Peut-on récupérer un virement frauduleux ?",
      a: "Parfois, si l'alerte est donnée très vite. La procédure de rappel de fonds n'aboutit que si les sommes n'ont pas encore été retirées ou redirigées, ce qui laisse une fenêtre de quelques heures. Formulez la demande par écrit, immédiatement.",
    },
    {
      q: "Un IBAN peut-il être vérifié à l'avance ?",
      a: "La structure d'un IBAN se contrôle (clé de vérification, pays, banque), mais cela ne prouve pas à qui appartient le compte. Certaines banques proposent une vérification du couple nom/IBAN : utilisez-la quand elle existe, et gardez l'appel téléphonique comme contrôle principal.",
    },
    {
      q: "Ma messagerie a-t-elle été piratée si ça m'arrive ?",
      a: "Pas nécessairement : la compromission est souvent chez l'interlocuteur. Vérifiez tout de même vos règles de transfert automatique — les attaquants en créent pour lire discrètement le courrier entrant.",
    },
    {
      q: "Les associations sont-elles particulièrement visées ?",
      a: "Oui : circuits de validation courts, trésorier souvent bénévole, adresses de contact publiques. Une double validation au-delà d'un seuil et une consigne écrite sur les changements de RIB suffisent à couvrir l'essentiel du risque.",
    },
    {
      q: "Comment se protéger durablement ?",
      a: "Trois mesures : rappel téléphonique obligatoire pour tout changement de RIB, double validation des virements vers un nouveau bénéficiaire, et authentification forte sur toutes les boîtes mail professionnelles.",
    },
  ],
  related: [
    { href: '/verifier-email-arnaque', label: "Vérifier l'e-mail reçu", desc: "Repérer un domaine jumeau." },
    { href: '/arnaque-banque', label: 'Faux conseiller bancaire', desc: "L'autre grande fraude au virement." },
    { href: '/blog/fraude-president', label: 'Article : la fraude au président', desc: "Mécanique et cas réels." },
    { href: '/blog/faux-rib-virement', label: 'Article : faux RIB', desc: "Analyse détaillée et jurisprudence." },
    { href: '/devenir-partenaire', label: 'Sensibiliser votre structure', desc: "Ateliers pour associations et collectivités." },
  ],
  updated: REVIEWED,
};

export const FAUX_SUPPORT: CoconPage = {
  slug: 'faux-support-technique',
  eyebrow: 'Faux support',
  h1: "Faux support technique : la fenêtre d'alerte qui n'en est pas une",
  metaTitle: "Faux support technique : l'arnaque à l'écran bloqué",
  metaDescription:
    "Écran bloqué, alarme sonore, numéro à appeler « Microsoft » : comment reconnaître l'arnaque au faux support technique et débloquer votre ordinateur sans payer.",
  keywords: [
    "faux support technique",
    "arnaque microsoft",
    "écran bloqué virus arnaque",
    "faux dépannage informatique",
    "arnaque assistance technique",
    "numéro support frauduleux",
  ],
  lede: "Une page plein écran, une alarme, un numéro « d'assistance Microsoft » : rien n'est infecté. C'est la page elle-même qui est l'arnaque.",
  intro:
    "L'arnaque au faux support technique commence presque toujours par une page web piégée : au détour d'une publicité ou d'une faute de frappe dans une adresse, votre navigateur affiche une alerte plein écran, souvent accompagnée d'un son strident et d'un message annonçant une infection grave. Un numéro de téléphone est affiché, présenté comme celui de Microsoft, d'Apple ou de votre fournisseur d'accès. Aucun virus n'est présent : la page exploite simplement des fonctions normales du navigateur pour empêcher de la fermer. Le danger commence si vous appelez. Le faux technicien fait installer un logiciel de prise en main à distance, met en scène un diagnostic alarmant, puis facture une « intervention » de plusieurs centaines d'euros — et conserve un accès à la machine.",
  pedagogy: {
    title: "Ce qui se passe réellement",
    paragraphs: [
      "La page d'alerte est du théâtre. Elle affiche un faux scan, imite l'interface de Windows ou de macOS, joue un fichier son, passe en plein écran et intercepte la fermeture pour afficher une boîte de dialogue en boucle. Aucune de ces actions ne requiert un accès à votre ordinateur ; ce sont des fonctions ordinaires d'une page web détournées. Aucun site web ne peut analyser votre disque dur.",
      "Si la victime appelle, le scénario se déroule en trois temps. D'abord la prise de contrôle : « pour diagnostiquer, installez cet outil ». L'opérateur ouvre alors l'observateur d'événements de Windows, où figurent normalement des centaines d'avertissements techniques anodins, et les présente comme la preuve d'une infection. Ensuite la facturation : un « forfait de nettoyage » ou un « abonnement de protection » de 200 à 800 €, réglé par carte ou par virement. Enfin, parfois, l'aggravation : depuis la machine contrôlée, l'escroc ouvre l'espace bancaire de la victime, ou installe un accès durable réactivé des mois plus tard.",
      "Variante en forte hausse : le faux remboursement. Des semaines après, un « service comptabilité » rappelle pour annoncer la fermeture de la société et proposer un remboursement. Il fait ouvrir le compte bancaire, simule une erreur de saisie (« j'ai tapé 5 000 au lieu de 500 ») et demande à la victime de renvoyer la différence. Le virement initial est fictif ou sera annulé.",
    ],
  },
  signalsTitle: "Reconnaître un faux support en cinq secondes",
  signals: [
    {
      title: "Un numéro de téléphone dans une alerte de sécurité",
      text: "Ni Microsoft, ni Apple, ni Google n'affichent de numéro d'assistance dans un message d'alerte. C'est le marqueur le plus fiable.",
    },
    {
      title: "Une alerte affichée dans le navigateur",
      text: "Une vraie alerte système apparaît hors du navigateur. Si le message est dans un onglet ou une fenêtre web, il est faux par construction.",
    },
    {
      title: "Une alarme sonore",
      text: "Aucun système d'exploitation ne signale une infection par une sirène. Le son sert uniquement à provoquer la panique.",
    },
    {
      title: "Une impossibilité de fermer la page",
      text: "Effet obtenu par le plein écran et des boîtes de dialogue en boucle. Le raccourci de fermeture forcée en vient toujours à bout.",
    },
    {
      title: "Une demande d'installation d'un outil de prise en main",
      text: "AnyDesk, TeamViewer, UltraViewer demandés par un inconnu au téléphone : c'est la prise de contrôle de votre machine.",
    },
    {
      title: "Un paiement par carte cadeau ou cryptomonnaie",
      text: "Aucun service technique légitime ne se règle en cartes prépayées. C'est le signal d'arrêt absolu.",
    },
  ],
  examplesTitle: "Ce que la victime voit",
  examples: [
    {
      channel: 'Page web',
      from: 'publicité piégée ou faute de frappe dans une URL',
      body: "ALERTE DE SÉCURITÉ WINDOWS — Votre ordinateur est infecté par un cheval de Troie. Ne redémarrez pas. Appelez le support Microsoft au 01 xx xx xx xx.",
      tells: [
        "Numéro affiché dans une alerte : Microsoft ne procède jamais ainsi",
        "« Ne redémarrez pas » : empêche le geste qui ferait disparaître la page",
        "Fenêtre plein écran avec son, impossible à fermer normalement",
      ],
    },
    {
      channel: 'Appel entrant',
      from: 'prétendu « service technique de votre opérateur »',
      body: "Nous détectons une activité anormale depuis votre box. Je vais vous aider à sécuriser vos appareils, installez simplement l'outil que je vous envoie.",
      tells: [
        "Un opérateur ne diagnostique pas les appareils du domicile à distance",
        "Installation d'un outil de contrôle demandée dès les premières minutes",
        "L'appel est entrant et non sollicité",
      ],
    },
  ],
  stepsTitle: "Débloquer et sécuriser sa machine",
  steps: [
    {
      name: "Fermez la page de force",
      text: "Windows : Ctrl + Alt + Suppr, gestionnaire des tâches, fin de tâche sur le navigateur. macOS : Cmd + Option + Échap, forcer à quitter. Au redémarrage, refusez la restauration des onglets.",
    },
    {
      name: "N'appelez jamais le numéro affiché",
      text: "Il n'y a rien à diagnostiquer : aucune page web ne peut analyser votre ordinateur.",
    },
    {
      name: "Si vous avez installé un outil de prise en main : coupez",
      text: "Déconnectez le réseau (Wi-Fi et câble), désinstallez l'outil, puis changez vos mots de passe importants depuis un autre appareil.",
    },
    {
      name: "Si vous avez payé : opposition et plainte",
      text: "Opposition immédiate auprès de la banque, conservation de toutes les preuves (numéro appelé, montants, logiciel installé), puis plainte et signalement sur cybermalveillance.gouv.fr.",
    },
    {
      name: "Vérifiez ce qui est resté",
      text: "Contrôlez les programmes installés récemment, les extensions du navigateur et les connexions actives de vos comptes principaux. En cas de doute sérieux, faites examiner la machine par un professionnel de votre choix — jamais par celui qui vous a appelé.",
    },
  ],
  faq: [
    {
      q: "Mon ordinateur est-il vraiment infecté ?",
      a: "Dans l'immense majorité des cas, non. La page d'alerte est un simple site web : elle ne peut ni scanner votre disque, ni détecter un virus. Fermer le navigateur suffit.",
    },
    {
      q: "Microsoft appelle-t-il ses utilisateurs ?",
      a: "Non. Microsoft, Apple et les fournisseurs d'accès n'appellent jamais spontanément pour signaler une infection, et n'affichent jamais de numéro dans une alerte.",
    },
    {
      q: "J'ai laissé quelqu'un prendre la main. Que dois-je faire ?",
      a: "Déconnectez la machine du réseau, désinstallez l'outil de contrôle, changez vos mots de passe depuis un autre appareil en commençant par la messagerie et la banque, et surveillez vos comptes. Une réinstallation du système est la seule garantie complète.",
    },
    {
      q: "Puis-je être remboursé du « forfait » payé ?",
      a: "Contestez l'opération auprès de votre banque en la qualifiant de paiement obtenu par manœuvre frauduleuse, avec toutes les preuves. Le résultat varie ; déposez plainte en parallèle, cela appuie la démarche.",
    },
    {
      q: "Comment éviter que cela recommence ?",
      a: "Un bloqueur de publicités réduit fortement l'exposition à ces pages, qui arrivent surtout par la régie publicitaire. Maintenez navigateur et système à jour, et gardez le réflexe : une alerte avec numéro de téléphone est fausse.",
    },
  ],
  related: [
    { href: '/faux-site', label: 'Reconnaître un faux site', desc: "Le même réflexe appliqué aux boutiques et services." },
    { href: '/analyse-lien-suspect', label: 'Analyser le lien', desc: "Vérifier une adresse avant de l'ouvrir." },
    { href: '/blog/exemple-arnaque-faux-support', label: 'Article : cas détaillé', desc: "Le déroulé complet d'une arnaque au faux support." },
    { href: '/deja-clique', label: "J'ai installé quelque chose", desc: "Procédure de reprise en main." },
    { href: '/beginners', label: 'Guide débutants', desc: "Les bases pour un usage serein." },
  ],
  updated: REVIEWED,
};

export const DEEPFAKE: CoconPage = {
  slug: 'deepfake-arnaque',
  eyebrow: 'IA & nouvelles fraudes',
  h1: "Deepfake et clonage vocal : les arnaques générées par IA",
  metaTitle: "Arnaque au deepfake : vidéo truquée et voix clonée",
  metaDescription:
    "Fausse vidéo d'une personnalité, voix d'un proche clonée, faux dirigeant en visioconférence : comment reconnaître une arnaque au deepfake et s'en protéger.",
  keywords: [
    "deepfake arnaque",
    "arnaque intelligence artificielle",
    "clonage vocal arnaque",
    "fausse vidéo investissement",
    "arnaque visioconférence",
    "hypertrucage",
  ],
  lede: "Une vidéo d'un présentateur connu qui recommande un placement, un appel avec la voix de votre enfant : l'IA générative a rendu ces mises en scène accessibles à tous.",
  intro:
    "Le deepfake — hypertrucage en français — désigne un contenu audio ou vidéo fabriqué ou modifié par intelligence artificielle pour faire dire ou faire faire à quelqu'un ce qu'il n'a jamais dit ni fait. Ce qui a changé récemment n'est pas la possibilité technique mais son coût : quelques secondes d'un enregistrement public suffisent aujourd'hui à cloner une voix de façon convaincante, et des outils grand public génèrent des vidéos en quelques minutes. Trois usages frauduleux dominent en France : la fausse promesse d'investissement portée par le visage d'un journaliste ou d'un dirigeant connu ; l'urgence familiale simulée par une voix clonée ; et la fraude au président version visioconférence, où un faux dirigeant apparaît à l'écran pour ordonner un virement.",
  pedagogy: {
    title: "Ce que l'IA change, et ce qu'elle ne change pas",
    paragraphs: [
      "L'IA améliore l'emballage, pas le fond. La demande finale reste identique à celle des arnaques classiques : virer de l'argent, communiquer un code, investir sur une plateforme contrôlée par l'escroc. C'est une bonne nouvelle pratique : les contre-mesures qui fonctionnaient continuent de fonctionner, à condition de ne plus considérer la voix ou le visage comme une preuve d'identité.",
      "La détection à l'œil nu devient en revanche peu fiable. Les défauts classiques — clignements absents, contours flous, synchronisation labiale imparfaite, intonation plate — disparaissent avec chaque génération d'outils. Fonder sa vigilance sur la qualité de l'image est une stratégie qui se périme. Il faut la fonder sur le canal et sur la procédure.",
      "D'où la seule parade robuste : la vérification hors canal. Si un proche appelle en urgence pour de l'argent, on raccroche et on rappelle soi-même son numéro habituel. Si un dirigeant demande un virement en visioconférence, on applique la procédure de double validation, quel que soit son visage à l'écran. Un mot de passe familial convenu à l'avance, banal et non devinable, règle la plupart des cas domestiques.",
    ],
  },
  signalsTitle: "Ce qui trahit une arnaque au deepfake",
  signals: [
    {
      title: "La demande est financière et urgente",
      text: "C'est l'invariant. Le contenu généré sert d'emballage à une demande d'argent, de code ou d'investissement immédiat.",
    },
    {
      title: "Le canal est imposé",
      text: "On vous empêche de rappeler, de raccrocher, de passer par un autre moyen. Toute résistance au changement de canal est le signal principal.",
    },
    {
      title: "Une personnalité recommande un placement",
      text: "Journalistes, présentateurs, dirigeants d'entreprise : leur image est utilisée sans leur accord pour vanter des rendements garantis. Aucun placement sérieux ne garantit un rendement.",
    },
    {
      title: "La vidéo n'existe que sur une publicité",
      text: "Cherchez la séquence sur la chaîne ou le site officiel de la personne. Une déclaration réelle est reprise ailleurs ; un deepfake ne vit que dans l'annonce.",
    },
    {
      title: "Des artefacts, quand ils sont encore visibles",
      text: "Contour du visage instable, dents ou lunettes qui déforment, respiration absente, voix sans bruit de fond. Ces indices se raréfient : leur absence ne prouve rien.",
    },
    {
      title: "Une plateforme d'investissement inconnue",
      text: "Vérifiez l'inscription sur les registres officiels (AMF, ACPR) et la liste noire des sites non autorisés. C'est une vérification décisive et gratuite.",
    },
  ],
  examplesTitle: "Trois scénarios documentés",
  examples: [
    {
      channel: 'Vidéo publicitaire',
      from: 'faux extrait de journal télévisé',
      body: "Un présentateur connu annonce une « plateforme française d'investissement soutenue par l'État », rendement de 8 % garanti, inscription immédiate.",
      tells: [
        "Rendement garanti : impossible sur un placement réel",
        "La séquence est introuvable sur le site de la chaîne",
        "La plateforme ne figure sur aucun registre AMF",
      ],
    },
    {
      channel: 'Appel téléphonique',
      from: 'voix clonée d\'un proche',
      body: "C'est moi, j'ai eu un accident, mon téléphone est cassé, je t'appelle d'un autre numéro. J'ai besoin de 1 500 € tout de suite, ne dis rien à papa.",
      tells: [
        "Numéro inconnu + demande d'argent + consigne de secret",
        "Quelques secondes de voix publique suffisent au clonage",
        "Parade : raccrocher et rappeler le numéro habituel",
      ],
    },
    {
      channel: 'Visioconférence',
      from: 'faux dirigeant, image générée',
      body: "Réunion urgente et confidentielle sur une acquisition : le « directeur financier » demande un virement immédiat, hors procédure.",
      tells: [
        "Contournement explicite de la procédure interne",
        "Confidentialité imposée, interdiction d'en parler",
        "Parade : double validation obligatoire, sans exception pour la hiérarchie",
      ],
    },
  ],
  stepsTitle: "Se protéger des arnaques générées par IA",
  steps: [
    {
      name: "Convenez d'un mot de passe familial",
      text: "Un mot banal, connu des seuls proches, jamais publié en ligne. Toute demande d'argent en urgence par téléphone doit être confirmée par ce mot.",
    },
    {
      name: "Raccrochez et rappelez",
      text: "Le rappel sur le numéro habituel casse tous les scénarios de voix clonée. Aucune urgence réelle ne survit à trois minutes de vérification.",
    },
    {
      name: "Vérifiez toute promesse d'investissement",
      text: "Consultez les listes officielles de l'AMF et de l'ACPR, y compris la liste noire des sites non autorisés. Aucune inscription : aucun placement.",
    },
    {
      name: "Cherchez la source de la vidéo",
      text: "Une déclaration authentique est publiée par la personne ou le média concerné. Si elle n'existe que dans la publicité, elle est fabriquée.",
    },
    {
      name: "Imposez la double validation en interne",
      text: "Aucun virement vers un nouveau bénéficiaire ne part sur la seule base d'une visioconférence ou d'un appel, quel que soit l'émetteur apparent.",
    },
  ],
  faq: [
    {
      q: "Peut-on encore détecter un deepfake à l'œil nu ?",
      a: "De moins en moins. Les défauts visibles disparaissent rapidement. Il vaut mieux vérifier le canal et la procédure que la qualité de l'image : c'est une méthode qui ne se périme pas.",
    },
    {
      q: "Combien de temps de voix faut-il pour cloner quelqu'un ?",
      a: "Quelques secondes suffisent aux outils actuels. Une story, un message vocal ou une vidéo publique constituent une source largement suffisante.",
    },
    {
      q: "Que faire si mon image ou ma voix est utilisée dans une arnaque ?",
      a: "Conservez les preuves, signalez le contenu à la plateforme, déposez plainte, et signalez sur cybermalveillance.gouv.fr et PHAROS. L'usurpation d'identité numérique est un délit.",
    },
    {
      q: "Une IA peut-elle détecter une autre IA ?",
      a: "Des outils de détection existent mais restent imparfaits et se dégradent à mesure que les générateurs progressent. Ils constituent un indice, jamais une preuve.",
    },
    {
      q: "Ces arnaques visent-elles surtout les entreprises ?",
      a: "Les montants les plus élevés concernent les entreprises, mais l'urgence familiale par voix clonée touche massivement les particuliers, en particulier les personnes âgées.",
    },
  ],
  related: [
    { href: '/arnaque-rib', label: 'Fraude au président', desc: "La version virement de la même mécanique." },
    { href: '/blog/deepfake-arnaque', label: 'Article : deepfakes', desc: "Analyse technique et exemples." },
    { href: '/phishing', label: 'Le socle : le phishing', desc: "L'emballage change, la demande reste la même." },
    { href: '/detecteur-arnaque', label: 'Analyser un message', desc: "Si la demande arrive par écrit." },
    { href: '/apprendre', label: 'Se former', desc: "Quiz, guides et ressources." },
  ],
  updated: REVIEWED,
};

export const FAUX_SITE: CoconPage = {
  slug: 'faux-site',
  eyebrow: 'Sites frauduleux',
  h1: "Reconnaître un faux site : boutique, banque ou service public",
  metaTitle: "Faux site : comment reconnaître un site frauduleux",
  metaDescription:
    "Fausse boutique, clone de banque, faux service public : les vérifications à faire avant d'acheter ou de se connecter, et l'outil pour analyser l'adresse.",
  keywords: [
    "faux site",
    "site frauduleux",
    "fausse boutique en ligne",
    "vérifier si un site est fiable",
    "site arnaque",
    "clone de site",
  ],
  lede: "Un site peut être créé en une heure, copié pixel pour pixel, et fermé avant que quiconque ne le signale. Voici ce qui le trahit malgré tout.",
  intro:
    "Un faux site poursuit l'un de deux objectifs : encaisser un paiement sans livrer, ou capturer des identifiants. La première catégorie regroupe les boutiques fictives — souvent des articles très remisés, mis en avant par une publicité sur les réseaux sociaux — et les faux services administratifs qui facturent des démarches gratuites. La seconde regroupe les clones : reproduction fidèle d'une page de connexion bancaire, d'un espace personnel ou d'une messagerie, atteinte via un lien reçu par SMS ou e-mail. Dans les deux cas, quelques vérifications rapides suffisent le plus souvent à trancher, à condition de savoir où regarder.",
  pedagogy: {
    title: "Les vérifications qui comptent vraiment",
    paragraphs: [
      "Commencez par l'adresse. Le domaine réel est ce qui précède le premier « / » après « https:// », et seuls ses deux derniers segments comptent. Une marque placée en sous-domaine (banque.securite-client.top) est le procédé d'imitation le plus courant. Le cadenas, lui, ne dit rien de l'honnêteté du site : il indique seulement que la connexion est chiffrée, ce que fait aussi n'importe quel site frauduleux.",
      "Passez ensuite aux mentions légales. En France, un site marchand doit indiquer une raison sociale, une adresse, un numéro SIREN et un contact. Un site sans mentions légales, ou dont le SIREN ne correspond à rien dans l'annuaire des entreprises, est disqualifié. Une adresse de contact limitée à un formulaire ou à une adresse Gmail est un signal fort.",
      "Regardez enfin les moyens de paiement et la cohérence commerciale. Un site qui n'accepte que le virement bancaire, la cryptomonnaie ou un paiement « entre particuliers » supprime volontairement toute possibilité de contestation. Des prix systématiquement inférieurs de 70 % au marché, un stock qui s'épuise avec un compte à rebours, des avis tous parfaits et publiés le même mois : autant d'éléments qui, cumulés, ne laissent guère de doute.",
    ],
  },
  signalsTitle: "Le contrôle en six points",
  signals: [
    {
      title: "Le domaine et son âge",
      text: "Domaine créé il y a quelques jours pour une « boutique installée depuis 2015 » : contradiction rédhibitoire. Notre analyseur date le domaine automatiquement.",
    },
    {
      title: "Les mentions légales",
      text: "Absentes, incomplètes, ou avec un SIREN introuvable dans l'annuaire des entreprises. Vérifiez que la société existe et que son activité correspond.",
    },
    {
      title: "Les moyens de paiement",
      text: "Virement seul, cryptomonnaie, cartes prépayées : aucun recours possible. Une carte bancaire via un prestataire connu laisse au moins une voie de contestation.",
    },
    {
      title: "Les prix et l'urgence",
      text: "Remises de 70 à 90 %, compte à rebours permanent, « plus que 2 en stock ». La pression est fabriquée.",
    },
    {
      title: "Les avis",
      text: "Tous cinq étoiles, rédigés dans un français approximatif, publiés sur une période courte, et absents des plateformes d'avis indépendantes.",
    },
    {
      title: "Le contact",
      text: "Pas de numéro, pas d'adresse postale vérifiable, une adresse e-mail sur un domaine gratuit. Testez : un vendeur sérieux répond.",
    },
  ],
  examplesTitle: "Deux types de faux sites",
  examples: [
    {
      channel: 'Boutique',
      from: 'publicité sur un réseau social',
      body: "Déstockage officiel : outillage de marque à -80 %, livraison en 48h, paiement par virement uniquement.",
      tells: [
        "Paiement par virement exclusivement : aucun recours",
        "Mentions légales absentes, SIREN inexistant",
        "Domaine enregistré trois semaines plus tôt",
      ],
    },
    {
      channel: 'Clone de connexion',
      from: 'lien reçu par SMS',
      body: "Page de connexion identique à celle de la banque, y compris le logo et les mentions de sécurité.",
      tells: [
        "Le domaine est un sous-domaine d'un site tiers",
        "L'adresse ne correspond pas au favori enregistré",
        "La page demande la carte bancaire en plus des identifiants — jamais le cas sur un espace client",
      ],
    },
  ],
  stepsTitle: "Vérifier un site avant d'acheter ou de se connecter",
  steps: [
    {
      name: "Analysez l'adresse",
      text: "Collez l'URL dans l'analyseur : redirections, âge du domaine, imitation de marque et réputation sont vérifiés d'un coup.",
    },
    {
      name: "Ouvrez les mentions légales",
      text: "Relevez la raison sociale et le SIREN, puis vérifiez leur existence dans l'annuaire des entreprises. Comparez l'activité déclarée à ce que vend le site.",
    },
    {
      name: "Cherchez le site ailleurs",
      text: "Tapez le nom du site suivi de « avis » ou « arnaque ». Une absence totale de traces sur un site prétendument ancien est en soi une information.",
    },
    {
      name: "Ne vous connectez jamais depuis un lien",
      text: "Pour un espace bancaire ou administratif, tapez l'adresse vous-même ou utilisez votre favori. C'est la parade la plus efficace contre les clones.",
    },
    {
      name: "Payez de façon contestable",
      text: "Carte bancaire ou prestataire reconnu. Refusez virement, cryptomonnaie et cartes prépayées, qui suppriment toute possibilité de récupération.",
    },
  ],
  faq: [
    {
      q: "Le cadenas https signifie-t-il que le site est fiable ?",
      a: "Non. Il indique uniquement que la connexion est chiffrée. La quasi-totalité des sites frauduleux disposent aujourd'hui d'un certificat valide.",
    },
    {
      q: "J'ai commandé sur un faux site, puis-je être remboursé ?",
      a: "Si vous avez payé par carte, contestez l'opération auprès de votre banque en invoquant l'absence de livraison, dans les délais prévus par votre contrat. Par virement ou cryptomonnaie, la récupération est très improbable.",
    },
    {
      q: "Comment vérifier qu'une entreprise existe vraiment ?",
      a: "Relevez le SIREN dans les mentions légales et consultez l'annuaire des entreprises. Vérifiez la date de création, l'activité et l'adresse — une société créée le mois dernier pour une boutique « historique » ne colle pas.",
    },
    {
      q: "Les faux sites administratifs sont-ils illégaux ?",
      a: "Facturer un service d'intermédiaire pour une démarche gratuite est légal si l'information est claire et non trompeuse. Ce qui est illégal, c'est de se faire passer pour l'administration. Dans tous les cas, ces démarches se font gratuitement sur les sites en .gouv.fr.",
    },
    {
      q: "Comment signaler un faux site ?",
      a: "Signalez-le ici pour alimenter la liste noire partagée, puis sur PHAROS et cybermalveillance.gouv.fr. Prévenez aussi la marque imitée : elle dispose généralement d'un canal de retrait.",
    },
  ],
  related: [
    { href: '/analyse-lien-suspect', label: "Analyser l'adresse", desc: "Redirections, âge du domaine, imitation." },
    { href: '/faux-support-technique', label: 'Faux support technique', desc: "Quand le faux site vous fait appeler." },
    { href: '/resources/verifier-site-fiable', label: 'Guide : site marchand fiable', desc: "Checklist avant d'acheter." },
    { href: '/blog/sites-miroirs', label: 'Article : les sites miroirs', desc: "Comment les clones sont fabriqués." },
    { href: '/report', label: 'Signaler un faux site', desc: "Alimenter la liste noire partagée." },
  ],
  updated: REVIEWED,
};

export const ARNAQUE_PAGES: readonly CoconPage[] = [
  PHISHING,
  ARNAQUE_COLIS,
  ARNAQUE_BANQUE,
  ARNAQUE_RIB,
  FAUX_SUPPORT,
  DEEPFAKE,
  FAUX_SITE,
];
