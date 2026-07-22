// app/resources/guides.ts
// Contenu des guides anti-arnaque. Chaque guide devient une page statique
// /resources/[slug] avec metadata, schéma Article + FAQPage et maillage interne.

export interface GuideAction {
  title: string;
  text: string;
}

export interface GuideFaq {
  q: string;
  a: string;
}

export interface Guide {
  slug: string;
  category: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  mechanismTitle: string;
  mechanism: string[];
  signals: string[];
  actions: GuideAction[];
  faq: GuideFaq[];
}

export const GUIDES: readonly Guide[] = [
  {
    slug: 'reconnaitre-email-frauduleux',
    category: 'Phishing & e-mails frauduleux',
    title: "5 signes qu'un e-mail est frauduleux",
    metaTitle: "Reconnaître un e-mail frauduleux : les 5 signes",
    metaDescription:
      "Adresse d'expéditeur maquillée, urgence artificielle, lien piégé : les 5 signes qui trahissent un e-mail de phishing, avec des exemples concrets et les bons réflexes.",
    intro:
      "Chaque jour, des millions d'e-mails de phishing (hameçonnage) imitent des banques, des services publics ou des transporteurs. Leur objectif : vous faire cliquer sur un lien piégé pour voler vos mots de passe ou vos coordonnées bancaires. La bonne nouvelle : presque tous se trahissent par les mêmes signes.",
    mechanismTitle: "Comment fonctionne un e-mail de phishing",
    mechanism: [
      "L'escroc envoie en masse un e-mail qui copie l'apparence d'un organisme connu : logo, couleurs, mise en page, parfois même la signature. Le message vous pousse à cliquer sur un lien qui mène vers une fausse page de connexion, copie presque parfaite du vrai site.",
      "Tout ce que vous saisissez sur cette page — identifiant, mot de passe, numéro de carte — part directement chez l'escroc. Certains e-mails contiennent aussi une pièce jointe infectée qui installe un logiciel espion.",
      "Le phishing fonctionne au volume : même si 99 % des destinataires ne cliquent pas, le 1 % restant suffit à rentabiliser la campagne. C'est pourquoi vous en recevez autant.",
    ],
    signals: [
      "L'adresse de l'expéditeur ne correspond pas à l'organisme : regardez après le @ — « service-client@ameli-remboursement.info » n'est pas « ameli.fr ». C'est le signe le plus fiable.",
      "Le message crée une urgence artificielle : « votre compte sera suspendu sous 24 h », « dernier rappel avant poursuites ». Les organismes légitimes ne menacent jamais par e-mail avec un compte à rebours.",
      "Le lien ne va pas où il prétend : survolez le lien sans cliquer (ou appuyez longuement sur mobile) et lisez l'adresse réelle qui s'affiche. Si elle ne se termine pas par le domaine officiel, c'est un piège.",
      "On vous demande des données que l'organisme possède déjà : votre banque ne vous demandera jamais votre numéro de carte complet, votre code secret ou un code reçu par SMS.",
      "Des fautes ou des tournures étranges : de moins en moins fréquentes grâce à l'IA, mais une formule comme « Cher client estimé » ou un accent manquant dans le nom de l'organisme restent des drapeaux rouges.",
    ],
    actions: [
      {
        title: "Ne cliquez sur rien et ne répondez pas",
        text: "Répondre confirme que votre adresse est active et vous vaudra encore plus de tentatives. Ne téléchargez aucune pièce jointe.",
      },
      {
        title: "Vérifiez le message avec notre analyseur",
        text: "Copiez le texte de l'e-mail ou le lien suspect et collez-le dans notre outil d'analyse gratuit : vous obtenez un verdict en quelques secondes.",
      },
      {
        title: "Signalez l'e-mail",
        text: "Transférez-le à l'organisme usurpé (la plupart ont une adresse dédiée, comme phishing@ pour beaucoup de banques) et signalez-le sur signal-spam.fr. Vous pouvez aussi le signaler sur Anti-Pépins pour enrichir notre liste noire.",
      },
      {
        title: "Supprimez-le",
        text: "Une fois signalé, supprimez l'e-mail. Si vous avez cliqué et saisi des informations, suivez immédiatement notre guide « J'ai déjà cliqué ».",
      },
    ],
    faq: [
      {
        q: "J'ai ouvert l'e-mail sans cliquer sur le lien, est-ce grave ?",
        a: "Non. Ouvrir un e-mail ne suffit généralement pas à infecter votre appareil. Le danger vient du clic sur un lien, de la saisie d'informations sur une fausse page, ou de l'ouverture d'une pièce jointe.",
      },
      {
        q: "L'e-mail connaît mon nom et mon adresse, c'est donc un vrai ?",
        a: "Pas forcément. Les escrocs achètent ou volent des fichiers de données personnelles lors de fuites. Un e-mail personnalisé peut parfaitement être frauduleux : vérifiez toujours l'adresse d'expéditeur et le lien.",
      },
      {
        q: "Comment vérifier un lien sans cliquer dessus ?",
        a: "Sur ordinateur, survolez le lien avec la souris : l'adresse réelle s'affiche en bas du navigateur. Sur mobile, appuyez longuement sur le lien pour la faire apparaître. Vous pouvez aussi copier le lien et le coller dans notre analyseur.",
      },
      {
        q: "Pourquoi je reçois autant d'e-mails de phishing ?",
        a: "Votre adresse figure probablement dans une base de données qui a fui ou été revendue. Vous ne pouvez pas l'en retirer, mais vous pouvez activer le filtre anti-spam de votre messagerie et apprendre à reconnaître les signes ci-dessus.",
      },
    ],
  },
  {
    slug: 'faux-email-banque',
    category: 'Phishing & e-mails frauduleux',
    title: "Faux e-mails de banque : ce que votre banque ne fait jamais",
    metaTitle: "Faux e-mail de banque : comment le reconnaître",
    metaDescription:
      "Votre banque ne vous demande jamais votre code secret, un code SMS ou un virement « de sécurité ». La liste de ce qu'une vraie banque ne fait jamais, pour démasquer les faux e-mails.",
    intro:
      "Les faux e-mails de banque sont la forme de phishing la plus dangereuse : ils mènent directement à votre argent. Ils imitent le Crédit Agricole, BNP Paribas, la Banque Postale, Boursorama et toutes les autres. Le moyen le plus sûr de les démasquer n'est pas de reconnaître le faux, mais de connaître ce qu'une vraie banque ne fait jamais.",
    mechanismTitle: "Comment fonctionne l'arnaque au faux e-mail bancaire",
    mechanism: [
      "Vous recevez un e-mail alarmant : « opération suspecte détectée », « nouveau bénéficiaire ajouté », « votre carte sera bloquée ». Un bouton vous invite à « vérifier » ou « annuler » l'opération sur une fausse page de connexion identique à celle de votre banque.",
      "Une fois vos identifiants saisis, l'escroc les utilise en direct pour se connecter au vrai site. Il déclenche alors un virement, ce qui génère un vrai code de validation envoyé par votre banque sur votre téléphone — code que la fausse page vous demande de saisir « pour vérification ».",
      "En saisissant ce code, c'est vous qui validez le virement de l'escroc. C'est le mécanisme central de la plupart des fraudes bancaires actuelles, souvent complété par un appel téléphonique d'un faux « conseiller anti-fraude ».",
    ],
    signals: [
      "L'e-mail vous demande de vous connecter via un lien : une vraie banque vous dit d'ouvrir son application ou de taper vous-même son adresse — jamais de cliquer sur un lien pour « vérifier votre compte ».",
      "On vous demande un code reçu par SMS ou notification : ce code valide toujours une opération. Le communiquer, c'est signer un virement ou un paiement. Aucun conseiller n'a besoin de ce code, jamais.",
      "On vous presse d'agir dans les minutes : la panique est l'outil principal de l'escroc. Une vraie alerte bancaire bloque l'opération d'abord et vous laisse le temps de vérifier.",
      "L'adresse d'expéditeur est approximative : « credit-agricole-securite.com » n'est pas « credit-agricole.fr ». Vérifiez ce qui suit le @, pas le nom affiché.",
      "On vous propose un « virement de sécurité » vers un « compte sécurisé » : cette notion n'existe pas. C'est toujours, sans exception, une arnaque.",
    ],
    actions: [
      {
        title: "Ne cliquez jamais sur le lien",
        text: "Pour vérifier une alerte, ouvrez vous-même l'application de votre banque ou tapez son adresse dans le navigateur. Si une vraie opération est en attente, vous la verrez là.",
      },
      {
        title: "En cas de doute, appelez le numéro au dos de votre carte",
        text: "C'est le seul numéro fiable. Ne rappelez jamais un numéro donné dans l'e-mail ou par un interlocuteur au téléphone, même si l'affichage semble officiel — l'affichage du numéro peut être falsifié.",
      },
      {
        title: "Analysez le message en cas d'hésitation",
        text: "Collez le contenu de l'e-mail ou le lien dans notre analyseur gratuit pour obtenir un verdict immédiat.",
      },
      {
        title: "Si vous avez saisi vos identifiants : agissez immédiatement",
        text: "Appelez votre banque pour faire opposition et changer vos codes, puis suivez les 6 étapes de notre guide d'urgence « J'ai déjà cliqué ». Toute opération non autorisée peut être contestée auprès de votre banque — plus vous signalez tôt, mieux c'est.",
      },
    ],
    faq: [
      {
        q: "Ma banque m'envoie-t-elle parfois de vrais e-mails ?",
        a: "Oui, mais uniquement informatifs : relevé disponible, rendez-vous, publicité. Une vraie banque ne vous demande jamais par e-mail de vous connecter via un lien, de saisir un code ou de communiquer des données bancaires.",
      },
      {
        q: "J'ai reçu un appel d'un conseiller après l'e-mail, est-ce que ça confirme que c'est vrai ?",
        a: "Non, c'est au contraire le signe d'une arnaque organisée : l'appel du faux conseiller anti-fraude est la suite classique du faux e-mail. Raccrochez et rappelez vous-même le numéro au dos de votre carte.",
      },
      {
        q: "J'ai donné le code SMS, que va-t-il se passer ?",
        a: "Ce code a probablement validé un paiement ou un virement. Appelez votre banque immédiatement, faites opposition et contestez l'opération. Déposez plainte : le dépôt de plainte appuie votre demande de remboursement.",
      },
      {
        q: "La banque doit-elle me rembourser en cas de fraude ?",
        a: "Pour une opération que vous n'avez pas autorisée, la banque doit en principe rembourser, sauf négligence grave de votre part. Chaque cas est examiné individuellement — signalez vite, gardez toutes les preuves (e-mails, captures, relevés) et déposez plainte.",
      },
    ],
  },
  {
    slug: 'arnaque-sentimentale-faux-profil',
    category: 'Arnaques sentimentales',
    title: "Sites de rencontres : reconnaître un faux profil et le script type",
    metaTitle: "Arnaque sentimentale : reconnaître un faux profil",
    metaDescription:
      "Photos trop parfaites, déclaration rapide, impossibilité de se voir, puis demande d'argent : le script type de l'arnaque sentimentale (romance scam) et comment s'en protéger.",
    intro:
      "L'arnaque sentimentale — ou « romance scam » — suit presque toujours le même scénario, rodé et industrialisé. Les victimes ne sont ni naïves ni isolées : les escrocs sont des professionnels de la manipulation qui travaillent parfois plusieurs mois une même personne. Connaître leur script, c'est le meilleur vaccin.",
    mechanismTitle: "Le script type, étape par étape",
    mechanism: [
      "Premier contact : un profil séduisant vous aborde sur un site de rencontres ou un réseau social. Photos de qualité professionnelle, métier valorisant et « géographiquement excusant » : militaire en mission, ingénieur sur une plateforme pétrolière, médecin humanitaire, veuf expatrié.",
      "Emprise : très vite, la personne vous propose de quitter le site pour WhatsApp ou Telegram. Les messages deviennent quotidiens, intenses, amoureux en quelques jours. Elle parle d'avenir commun, vous appelle « mon amour » — mais un appel vidéo n'est jamais possible : connexion trop faible, matériel interdit, timidité.",
      "La demande d'argent : une fois le lien affectif installé, survient l'imprévu — colis bloqué en douane, frais médicaux, billet d'avion pour enfin vous rejoindre, problème bancaire temporaire. Les montants commencent petits puis grossissent. Certains escrocs proposent aussi de « vous faire investir » dans la cryptomonnaie : c'est la variante la plus coûteuse.",
    ],
    signals: [
      "Le profil est trop parfait et récent : photos dignes d'un magazine, peu d'abonnés ou d'historique. Faites une recherche d'image inversée (Google Images ou TinEye) : les photos sont souvent volées à un mannequin ou un inconnu.",
      "Déclaration d'amour en quelques jours, sans jamais vous avoir vu — pas même en visio malgré vos demandes répétées.",
      "La personne est toujours à l'étranger, avec une bonne raison de ne pas pouvoir vous rencontrer ni faire d'appel vidéo.",
      "L'argent arrive dans la conversation : quelle qu'en soit la raison, et surtout si le paiement demandé est intraçable — carte cadeau, coupon PCS, Western Union, cryptomonnaie.",
      "On vous demande le secret : « n'en parle à personne, ils ne comprendraient pas notre histoire ». L'isolement est une technique d'emprise, pas une preuve d'amour.",
    ],
    actions: [
      {
        title: "N'envoyez jamais d'argent",
        text: "À une personne jamais rencontrée physiquement, quelle que soit l'histoire, quel que soit le montant. C'est la règle simple qui coupe court à 100 % des arnaques sentimentales.",
      },
      {
        title: "Vérifiez les photos et le profil",
        text: "Recherche d'image inversée sur les photos, recherche du nom + « scam » sur un moteur de recherche. Vous pouvez aussi analyser les liens ou messages reçus avec notre outil gratuit.",
      },
      {
        title: "Coupez le contact d'un bloc",
        text: "Bloquez sur tous les canaux, sans annoncer ni justifier. Les escrocs sont formés pour retourner chaque conversation — y compris les adieux — en nouvelle occasion d'emprise.",
      },
      {
        title: "Si vous avez déjà payé : plainte et signalement",
        text: "Rassemblez les preuves (conversations, reçus de paiement), déposez plainte au commissariat ou en gendarmerie, signalez le profil à la plateforme et sur Anti-Pépins. N'ayez aucune honte : ces escrocs sont des professionnels, et les plaintes permettent de les poursuivre.",
      },
    ],
    faq: [
      {
        q: "Nous discutons depuis des mois et il ne m'a jamais demandé d'argent. C'est donc sérieux ?",
        a: "Pas nécessairement : les escrocs expérimentés investissent des mois avant la première demande, qui arrive souvent après un événement « grave » et imprévu. Tant qu'aucune rencontre physique ou appel vidéo spontané n'a eu lieu, gardez la règle : pas d'argent.",
      },
      {
        q: "La personne m'a envoyé une copie de son passeport, c'est une preuve ?",
        a: "Non. Les faux documents d'identité circulent massivement et les escrocs utilisent aussi des documents volés. Un passeport en photo ne prouve ni l'identité, ni les intentions.",
      },
      {
        q: "On me propose d'investir en crypto plutôt que de m'envoyer de l'argent, est-ce différent ?",
        a: "C'est la même arnaque en pire (dite « pig butchering ») : la plateforme d'investissement est fausse, les gains affichés sont fictifs, et vous ne pourrez jamais retirer. Les pertes se comptent souvent en dizaines de milliers d'euros.",
      },
      {
        q: "Peut-on récupérer l'argent envoyé ?",
        a: "C'est difficile, surtout via carte cadeau ou crypto. Pour un virement, contactez immédiatement votre banque pour tenter un rappel de fonds. Dans tous les cas, portez plainte rapidement : c'est la condition de toute action. Méfiez-vous des « sociétés de récupération de fonds » qui vous contactent ensuite — ce sont souvent les mêmes escrocs.",
      },
    ],
  },
  {
    slug: 'arnaque-bloque-etranger',
    category: 'Arnaques sentimentales',
    title: "« Je suis bloqué à l'étranger » : l'arnaque au billet d'avion",
    metaTitle: "Arnaque « bloqué à l'étranger » : billet d'avion et douane",
    metaDescription:
      "Billet d'avion pour vous rejoindre, colis bloqué en douane, frais d'hôpital à l'étranger : comment fonctionne l'arnaque « je suis bloqué », et pourquoi il ne faut jamais payer.",
    intro:
      "C'est le grand classique de la fin d'une arnaque sentimentale — et parfois d'un piratage de compte : la personne avec qui vous discutez (ou un « proche » dont le compte a été piraté) est soudain bloquée à l'étranger et a besoin d'argent en urgence. Billet d'avion, taxe de douane, caution, frais d'hôpital : le décor change, le mécanisme jamais.",
    mechanismTitle: "Comment fonctionne l'arnaque",
    mechanism: [
      "Le scénario s'appuie sur une relation déjà construite : un correspondant amoureux qui veut enfin vous rejoindre, ou le compte piraté d'un vrai proche qui vous écrit « au secours » sur WhatsApp ou Facebook. L'urgence et l'émotion court-circuitent la réflexion.",
      "L'obstacle est toujours financier et toujours temporaire : « j'ai le billet mais il manque la taxe d'aéroport », « le colis avec mes affaires est bloqué en douane, il faut payer les frais », « l'hôpital ne me laisse pas sortir sans régler ». On vous promet un remboursement immédiat à l'arrivée.",
      "Le paiement demandé est intraçable : mandat cash, Western Union, MoneyGram, carte prépayée PCS/Transcash, coupon ou cryptomonnaie. Une fois payé, un nouvel obstacle apparaît — et un autre — jusqu'à ce que vous cessiez de payer. La personne disparaît alors.",
    ],
    signals: [
      "L'urgence absolue : il faut payer aujourd'hui, tout de suite, sinon la catastrophe. Aucune administration ni compagnie aérienne ne fonctionne ainsi.",
      "Le moyen de paiement exigé est intraçable : Western Union, mandat cash, coupons PCS, cryptomonnaie. C'est le marqueur numéro un de l'arnaque.",
      "Vous n'avez jamais rencontré la personne physiquement — ou, s'il s'agit d'un proche, son message arrive par écrit avec un prétexte pour ne pas pouvoir téléphoner.",
      "Une « autorité » vous contacte pour confirmer : faux douanier, faux avocat, faux médecin. Un vrai service officiel ne réclame jamais de paiement par coupon ou transfert d'argent liquide.",
      "Chaque paiement fait apparaître un nouveau frais imprévu : c'est la spirale caractéristique — elle ne s'arrête que quand vous arrêtez.",
    ],
    actions: [
      {
        title: "Ne payez rien, même « une dernière fois »",
        text: "Chaque paiement en appelle un autre. Le remboursement promis à l'arrivée n'existe pas, et la personne n'arrivera jamais.",
      },
      {
        title: "Vérifiez l'identité par un canal indépendant",
        text: "S'il s'agit d'un proche, appelez-le directement sur son numéro habituel : dans l'immense majorité des cas, il va très bien et son compte a été piraté. Prévenez-le pour qu'il reprenne la main sur son compte.",
      },
      {
        title: "Analysez les messages et liens reçus",
        text: "Collez le message ou le lien de paiement dans notre analyseur gratuit : les faux sites de douane ou de compagnie aérienne sont souvent déjà dans notre liste noire.",
      },
      {
        title: "Si vous avez payé : plainte immédiate",
        text: "Conservez toutes les preuves (messages, références de transfert), déposez plainte, et contactez votre banque si le paiement est passé par elle. Signalez l'arnaque sur Anti-Pépins pour protéger les prochains.",
      },
    ],
    faq: [
      {
        q: "On me montre une photo du billet d'avion déjà acheté, c'est une preuve ?",
        a: "Non. Une réservation de billet se fait gratuitement et s'annule sans frais dans les 24 h chez la plupart des compagnies ; les escrocs utilisent aussi de simples montages. Un billet en photo ne prouve rien.",
      },
      {
        q: "Un « douanier » m'a appelé pour confirmer les frais, est-ce que ça change les choses ?",
        a: "Non, cela confirme au contraire une arnaque organisée à plusieurs. Les douanes françaises n'appellent pas les particuliers pour réclamer un paiement par transfert d'argent ou coupon.",
      },
      {
        q: "Un ami m'écrit sur WhatsApp qu'il est bloqué en voyage et a besoin d'argent, que faire ?",
        a: "Appelez-le sur son numéro habituel avant toute chose. Si le message vient d'un numéro inconnu « parce que mon téléphone est cassé », c'est l'arnaque du faux proche : ne payez rien.",
      },
      {
        q: "Peut-on annuler un transfert Western Union ou un mandat cash ?",
        a: "Uniquement s'il n'a pas encore été retiré : contactez immédiatement l'opérateur avec la référence du transfert. Une fois les fonds retirés, ils sont pratiquement irrécupérables — d'où l'importance d'agir dans l'heure et de porter plainte.",
      },
    ],
  },
  {
    slug: 'verifier-site-fiable',
    category: 'Faux sites e-commerce',
    title: "Vérifier un site e-commerce en 2 minutes",
    metaTitle: "Vérifier si un site est fiable : la méthode en 2 minutes",
    metaDescription:
      "Mentions légales, SIRET, avis, prix trop beaux, âge du domaine : la check-list en 6 points pour vérifier qu'une boutique en ligne est fiable avant de payer.",
    intro:
      "Un faux site e-commerce se monte en quelques heures : photos volées, promotions spectaculaires, paiement en apparence sécurisé. Commande payée, produit jamais livré — ou une contrefaçon, ou un abonnement caché. Avant de sortir la carte bancaire sur une boutique inconnue, deux minutes de vérification suffisent à écarter l'immense majorité des pièges.",
    mechanismTitle: "Comment fonctionnent les faux sites marchands",
    mechanism: [
      "Les escrocs créent des boutiques éphémères sur des produits porteurs — vêtements de marque, high-tech, électroménager — avec des remises de 50 à 80 %. Le site est souvent une copie d'un vrai site, générée automatiquement, et massivement diffusée par des publicités sur les réseaux sociaux.",
      "Trois issues classiques : le produit n'arrive jamais et le site disparaît ; le produit arrive mais c'est une contrefaçon de faible valeur ; ou vos coordonnées bancaires sont réutilisées pour des prélèvements frauduleux, parfois via un abonnement caché dans les conditions de vente.",
      "Le cadenas HTTPS ne protège que la transmission de vos données — il ne dit rien de l'honnêteté du marchand. La plupart des faux sites ont un cadenas parfaitement valide : ce n'est plus un critère de confiance.",
    ],
    signals: [
      "Pas de mentions légales complètes : en France, tout site marchand doit afficher raison sociale, adresse, SIRET/SIREN et contact. Absentes, incomplètes ou incohérentes = fuyez. Vérifiez le SIRET sur annuaire-entreprises.data.gouv.fr.",
      "Des prix cassés irréalistes sur des produits de marque : -70 % permanent sur des nouveautés, c'est l'appât classique. Comparez avec le prix officiel : personne ne vend à perte durablement.",
      "Le site est tout jeune : recherchez la date de création du domaine (whois). Une « boutique française depuis 2015 » dont le domaine a 3 mois est un faux. Notre analyseur fait cette vérification automatiquement.",
      "Les avis sont introuvables ou uniformément parfaits : cherchez le nom du site + « avis » sur un moteur de recherche. Aucun résultat = boutique fantôme ; uniquement des 5 étoiles récents = avis fabriqués.",
      "Paiement uniquement par virement, mandat ou crypto : un vrai marchand propose la carte bancaire (qui permet la contestation) et souvent PayPal. Un « virement pour profiter de la remise » est un signal d'alarme majeur.",
      "Français approximatif, pages « Contact » ou « Livraison » vides, conditions générales copiées d'un autre site : le décor est en carton.",
    ],
    actions: [
      {
        title: "Passez l'URL dans notre analyseur",
        text: "Collez l'adresse du site dans notre outil gratuit : âge du domaine, présence en liste noire, signaux de phishing — le verdict tombe en quelques secondes.",
      },
      {
        title: "Vérifiez mentions légales et SIRET",
        text: "Croisez le SIRET affiché avec annuaire-entreprises.data.gouv.fr : société inexistante, radiée ou sans rapport avec le site = arnaque.",
      },
      {
        title: "Cherchez les avis en dehors du site",
        text: "Sur Trustpilot, les forums et les moteurs de recherche. Les avis affichés sur le site lui-même ne valent rien : l'escroc les écrit lui-même.",
      },
      {
        title: "Payez toujours par carte bancaire",
        text: "Jamais par virement, mandat ou crypto sur une boutique inconnue. En cas de fraude avérée ou de non-livraison, le paiement par carte ouvre droit à contestation auprès de votre banque.",
      },
    ],
    faq: [
      {
        q: "Le site a un cadenas HTTPS, est-il forcément sûr ?",
        a: "Non. Le cadenas signifie seulement que la connexion est chiffrée. N'importe quel escroc obtient un certificat HTTPS gratuitement en quelques minutes. La quasi-totalité des faux sites en ont un.",
      },
      {
        q: "J'ai commandé et rien ne vient, que faire ?",
        a: "Contactez le vendeur par écrit (mise en demeure). Sans réponse, contestez le paiement auprès de votre banque, déposez plainte et signalez le site sur SignalConso et sur Anti-Pépins. Consultez aussi notre guide « Colis jamais reçu ».",
      },
      {
        q: "Les boutiques trouvées via une pub Instagram ou TikTok sont-elles fiables ?",
        a: "La publicité sur les réseaux n'est pas un gage de sérieux : les plateformes filtrent mal les annonceurs frauduleux. Appliquez la même check-list qu'à n'importe quelle boutique inconnue avant de payer.",
      },
      {
        q: "Un site en .fr est-il forcément français et fiable ?",
        a: "Non. L'extension du domaine ne garantit ni la localisation ni l'honnêteté du marchand. Seules les mentions légales vérifiées (SIRET réel, adresse cohérente) et la réputation externe comptent.",
      },
    ],
  },
  {
    slug: 'colis-jamais-recu',
    category: 'Faux sites e-commerce',
    title: "Colis jamais reçu : démarches et recours",
    metaTitle: "Colis jamais reçu : que faire et quels recours",
    metaDescription:
      "Commande payée mais jamais livrée : mise en demeure, contestation bancaire (chargeback), SignalConso, plainte. Les démarches dans l'ordre pour récupérer votre argent.",
    intro:
      "Commande payée, suivi muet, vendeur injoignable : le colis fantôme est le scénario le plus fréquent après un achat sur un site douteux — mais il arrive aussi avec des vendeurs simplement défaillants. Dans les deux cas, il existe des recours réels, à condition de les faire dans le bon ordre et de garder des traces écrites.",
    mechanismTitle: "Distinguer retard, litige et arnaque",
    mechanism: [
      "Le retard simple : le vendeur existe, répond, et le transporteur a un vrai numéro de suivi. La loi française fixe un cadre : en l'absence de date promise, le professionnel doit livrer sous 30 jours. Passé ce délai, vous pouvez le mettre en demeure puis annuler la commande.",
      "Le litige : le suivi indique « livré » mais vous n'avez rien reçu. C'est alors au vendeur professionnel de prouver la livraison effective — pas à vous de prouver la non-réception. Réclamez par écrit au vendeur (pas seulement au transporteur).",
      "L'arnaque : le site ne répond plus, le numéro de suivi est faux ou étranger sans rapport, la boutique a disparu. Inutile d'attendre : passez directement aux recours bancaires et au signalement. Vérifiez le site avec notre analyseur pour confirmer.",
    ],
    signals: [
      "Le numéro de suivi ne fonctionne sur aucun site de transporteur, ou correspond à un envoi vers une autre ville.",
      "Le service client ne répond ni par e-mail ni par téléphone, ou avec des réponses automatiques identiques qui demandent « encore un peu de patience ».",
      "Le site a supprimé votre compte, votre historique de commande, ou n'existe tout simplement plus.",
      "On vous propose un « remboursement » qui nécessite… vos coordonnées bancaires complètes ou un clic sur un lien : c'est une seconde arnaque qui cible les victimes de la première.",
      "Le vendeur exige un paiement supplémentaire pour « débloquer » la livraison : frais de douane surprise, « assurance colis ». N'ajoutez jamais d'argent.",
    ],
    actions: [
      {
        title: "Mettez le vendeur en demeure par écrit",
        text: "E-mail puis lettre recommandée : exigez la livraison ou le remboursement sous un délai raisonnable (par exemple 14 jours), en citant l'article L216-1 du code de la consommation. Gardez une copie de tout.",
      },
      {
        title: "Sans réponse : contestez le paiement auprès de votre banque",
        text: "Pour un paiement par carte, demandez la procédure de contestation (chargeback) en fournissant vos preuves : commande, paiement, relances restées sans réponse. PayPal a sa propre procédure de litige, à ouvrir dans les 180 jours.",
      },
      {
        title: "Signalez sur SignalConso et Anti-Pépins",
        text: "SignalConso (signal.conso.gouv.fr) transmet à la répression des fraudes (DGCCRF). Le signalement sur Anti-Pépins ajoute le site à notre liste noire et protège les prochains acheteurs.",
      },
      {
        title: "Site frauduleux avéré : déposez plainte",
        text: "En ligne ou au commissariat/gendarmerie, avec toutes vos preuves. La plainte est indispensable si les montants sont importants et appuie la contestation bancaire.",
      },
    ],
    faq: [
      {
        q: "Le suivi dit « livré » mais je n'ai rien reçu, qui doit prouver quoi ?",
        a: "Face à un vendeur professionnel, c'est à lui de prouver que vous avez effectivement reçu le colis (signature, remise contre identification). Un simple statut « livré » du transporteur ne suffit pas. Réclamez par écrit et exigez le remboursement ou une nouvelle livraison.",
      },
      {
        q: "Combien de temps ai-je pour contester un paiement par carte ?",
        a: "Signalez le plus tôt possible. Pour une opération frauduleuse (site fantôme), le délai légal de contestation va jusqu'à 13 mois — mais les chances de succès diminuent avec le temps. Pour un litige commercial, chaque banque a ses règles : contactez-la sans attendre.",
      },
      {
        q: "J'ai payé par virement, ai-je un recours ?",
        a: "C'est plus difficile : un virement exécuté est quasi irrévocable. Demandez immédiatement à votre banque de tenter un rappel de fonds, déposez plainte, et signalez le site. C'est pourquoi il ne faut jamais payer une boutique inconnue par virement.",
      },
      {
        q: "Le vendeur me rembourse en « bon d'achat », suis-je obligé d'accepter ?",
        a: "Non. Après annulation de la commande pour non-livraison, vous avez droit au remboursement intégral en argent, sous 14 jours. Le bon d'achat ne peut pas vous être imposé.",
      },
    ],
  },
  {
    slug: 'faux-remboursement-impots-caf',
    category: 'Arnaques administratives',
    title: "Faux remboursements impôts / CAF : le piège du RIB",
    metaTitle: "Faux remboursement impôts ou CAF : reconnaître l'arnaque",
    metaDescription:
      "« Vous avez droit à un remboursement » : le SMS ou e-mail aux couleurs des impôts, de la CAF ou d'Ameli est une arnaque au RIB et à la carte bancaire. Les signes et les bons réflexes.",
    intro:
      "« La Direction Générale des Finances Publiques vous informe : vous avez droit à un remboursement de 178,40 € ». Le message imite parfaitement les impôts, la CAF, Ameli ou France Travail. Le lien mène vers un faux formulaire qui réclame… votre carte bancaire pour « recevoir le virement ». Retenez une règle simple : l'État a déjà votre RIB, et un remboursement n'a jamais besoin de votre numéro de carte.",
    mechanismTitle: "Comment fonctionne l'arnaque au faux remboursement",
    mechanism: [
      "Le message arrive par SMS ou e-mail, souvent au moment crédible : campagne de déclaration de revenus, dates de versement CAF, remboursements de soins. Il annonce une bonne nouvelle — un remboursement — pour endormir la méfiance : on se méfie des menaces, moins des cadeaux.",
      "Le lien mène vers une copie du site officiel (impots.gouv.fr, caf.fr, ameli.fr) avec logo et charte graphique. Le formulaire demande vos informations personnelles puis vos coordonnées bancaires complètes : numéro de carte, date d'expiration, cryptogramme — officiellement « pour verser le remboursement ».",
      "Avec ces données, l'escroc effectue des paiements en ligne ou revend vos coordonnées. Variante : le formulaire demande vos identifiants FranceConnect ou impots.gouv.fr, qui permettent ensuite de détourner de vrais remboursements ou de monter d'autres fraudes à votre nom.",
    ],
    signals: [
      "On vous demande un numéro de carte bancaire pour recevoir de l'argent : c'est l'incohérence fatale. Un remboursement se fait par virement sur le RIB déjà enregistré — jamais via une carte (la carte sert à payer, pas à recevoir).",
      "Le lien ne pointe pas vers le vrai domaine : les sites officiels se terminent par impots.gouv.fr, caf.fr, ameli.fr. « caf-remboursement.info » ou « impots-gouv.net » sont des faux. En cas de doute, collez le lien dans notre analyseur.",
      "L'expéditeur du SMS est un numéro de mobile ordinaire (06/07) ou un e-mail générique — les administrations utilisent des expéditeurs identifiés et ne réclament rien par SMS.",
      "Un compte à rebours : « offre valable 48 h », « dernier jour pour réclamer ». Un vrai remboursement d'administration ne périme pas en 48 heures.",
      "Le montant est précis et plausible (78,20 €, 143,90 €) : la précision fabrique la crédibilité. Ce n'est pas une preuve d'authenticité.",
    ],
    actions: [
      {
        title: "Ne cliquez pas : vérifiez à la source",
        text: "Connectez-vous vous-même à votre espace sur impots.gouv.fr, caf.fr ou ameli.fr (en tapant l'adresse). Si un remboursement vous attend vraiment, il y sera visible. Aucun message ne peut vous l'apprendre avant votre espace personnel.",
      },
      {
        title: "Analysez le message en cas de doute",
        text: "Copiez le SMS ou le lien dans notre analyseur gratuit : les faux domaines d'administration font partie des signatures que nous détectons.",
      },
      {
        title: "Signalez le message",
        text: "Transférez le SMS au 33700 (gratuit) et signalez l'e-mail sur signal-spam.fr. Signalez aussi l'arnaque sur Anti-Pépins pour alimenter la liste noire.",
      },
      {
        title: "Si vous avez saisi vos coordonnées : opposition immédiate",
        text: "Numéro de carte communiqué = appelez votre banque pour faire opposition. Identifiants donnés = changez le mot de passe immédiatement (impots.gouv.fr, FranceConnect, messagerie). Puis suivez notre guide d'urgence « J'ai déjà cliqué » et surveillez vos comptes.",
      },
    ],
    faq: [
      {
        q: "La CAF ou les impôts envoient-ils parfois de vrais SMS ?",
        a: "Oui, des SMS d'information ou de rappel — mais jamais avec un lien demandant des coordonnées bancaires ou identifiants. Règle simple : un SMS d'administration qui demande une saisie de données est un faux.",
      },
      {
        q: "Le message mentionne mon nom et ma ville, comment est-ce possible ?",
        a: "Des fuites de données massives circulent chez les escrocs, qui personnalisent leurs messages pour les crédibiliser. La personnalisation ne prouve pas l'authenticité — seule la vérification dans votre espace personnel officiel compte.",
      },
      {
        q: "J'ai donné mon RIB (et non ma carte), qu'est-ce que je risque ?",
        a: "Un RIB seul permet surtout de monter des prélèvements frauduleux. Surveillez vos relevés et contestez immédiatement tout prélèvement inconnu auprès de votre banque — vous pouvez faire opposition aux prélèvements non autorisés. Le risque est moindre qu'avec une carte, mais restez vigilant plusieurs mois.",
      },
      {
        q: "J'ai donné mes identifiants impots.gouv.fr ou FranceConnect, que faire ?",
        a: "Changez le mot de passe immédiatement, vérifiez le RIB enregistré dans votre espace (les escrocs le remplacent pour détourner les vrais remboursements), activez la double authentification, et signalez sur cybermalveillance.gouv.fr.",
      },
    ],
  },
  {
    slug: 'faux-avis-contravention-antai',
    category: 'Arnaques administratives',
    title: "Faux avis de contravention : reconnaître l'arnaque ANTAI",
    metaTitle: "Faux avis de contravention ANTAI : reconnaître l'arnaque",
    metaDescription:
      "SMS ou e-mail « amende impayée » aux couleurs de l'ANTAI : comment reconnaître la fausse contravention, vérifier une vraie amende sur antai.gouv.fr et réagir si vous avez payé.",
    intro:
      "« Dernier avis avant majoration : réglez votre amende de 35 € ». Le SMS ou l'e-mail reprend les codes de l'ANTAI (Agence nationale de traitement automatisé des infractions) : logo Marianne, ton administratif, menace de majoration. Le montant est volontairement faible pour qu'on paie sans réfléchir — et c'est précisément le piège.",
    mechanismTitle: "Comment fonctionne la fausse contravention",
    mechanism: [
      "Le message joue sur deux ressorts : la peur de la majoration (35 € qui deviendraient 75 € puis 375 €) et la plausibilité — tout conducteur peut avoir oublié un stationnement ou un léger excès de vitesse. Le faible montant désamorce la méfiance : « je paie et je n'y pense plus ».",
      "Le lien mène vers une copie du site de paiement des amendes. Le faux formulaire collecte le numéro de carte, la date d'expiration et le cryptogramme. Perte réelle : rarement 35 €, mais des paiements frauduleux répétés dans les jours qui suivent, ou la revente de vos données bancaires.",
      "Ces campagnes partent par vagues de milliers de SMS. Les escrocs n'ont aucune idée de si vous avez un véhicule : ils ratissent large, et la coïncidence fait le reste.",
    ],
    signals: [
      "Le message arrive par SMS d'un numéro mobile ordinaire (06/07) ou d'un e-mail non officiel : les avis de contravention réels arrivent par courrier postal, ou par e-mail émis uniquement depuis les domaines antai.gouv.fr / amendes.gouv.fr. L'ANTAI n'envoie pas de SMS avec lien de paiement.",
      "Le lien ne se termine pas par antai.gouv.fr ou amendes.gouv.fr : « antai-amendes.com », « amendes-gouv.info » sont des faux. Le seul site officiel de paiement est amendes.gouv.fr.",
      "Aucune référence vérifiable : un vrai avis comporte un numéro d'avis et une date d'infraction que vous pouvez saisir vous-même sur le site officiel pour vérification.",
      "L'urgence à l'heure près : « majoration ce soir », « dernier rappel avant poursuites ». Les délais réels des amendes se comptent en jours et en semaines, notifiés par écrit.",
      "On vous demande des informations sans rapport : identifiants FranceConnect, RIB, photo de permis. Le paiement d'une amende réelle ne demande jamais cela.",
    ],
    actions: [
      {
        title: "Ne payez jamais depuis le lien reçu",
        text: "Si vous pensez avoir réellement une amende, vérifiez-la vous-même : tapez amendes.gouv.fr dans votre navigateur et saisissez le numéro d'avis de votre courrier. Pas de courrier, pas d'avis dans votre dossier = pas d'amende.",
      },
      {
        title: "Analysez le lien en cas de doute",
        text: "Collez le SMS ou le lien dans notre analyseur gratuit : les faux domaines ANTAI figurent parmi les signatures détectées.",
      },
      {
        title: "Signalez le SMS au 33700",
        text: "Transférez le message au 33700 (gratuit) : le numéro émetteur sera bloqué chez les opérateurs français. Signalez aussi l'arnaque sur Anti-Pépins.",
      },
      {
        title: "Si vous avez payé : opposition et plainte",
        text: "Appelez votre banque immédiatement pour faire opposition, contestez le paiement, et déposez plainte. Puis suivez notre guide d'urgence « J'ai déjà cliqué » pour sécuriser le reste.",
      },
    ],
    faq: [
      {
        q: "Comment savoir si j'ai vraiment une amende en attente ?",
        a: "Rendez-vous vous-même sur amendes.gouv.fr (en tapant l'adresse) avec le numéro d'avis reçu par courrier. Sans courrier, vous pouvez aussi vérifier votre dossier via l'ANTAI. Ne partez jamais du lien reçu par SMS ou e-mail.",
      },
      {
        q: "L'ANTAI envoie-t-elle des e-mails ?",
        a: "Oui, pour certaines notifications — mais uniquement depuis ses domaines officiels (antai.gouv.fr) et sans jamais demander de coordonnées bancaires par formulaire dans l'e-mail. Le paiement se fait toujours sur amendes.gouv.fr.",
      },
      {
        q: "J'ai payé 35 € sur le faux site, est-ce si grave ?",
        a: "Le risque dépasse les 35 € : vos coordonnées de carte complètes sont chez les escrocs. Faites opposition sans attendre, surveillez vos relevés et contestez tout paiement inconnu. La banque doit rembourser les opérations non autorisées signalées dans les délais.",
      },
      {
        q: "Le SMS mentionne ma plaque d'immatriculation, c'est donc vrai ?",
        a: "Méfiance quand même : des fuites de données de garages, assureurs ou sites de covoiturage permettent d'associer plaque et téléphone. Vérifiez toujours sur amendes.gouv.fr — la présence de votre plaque ne valide pas le message.",
      },
    ],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
