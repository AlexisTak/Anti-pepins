/**
 * @file constants.ts
 */

import type { RiskLevel, ScamType } from "./types";

// ─── Seuils de risque ─────────────────────────────────────────────────────────

export const RISK_SCORE_THRESHOLDS: Readonly<Record<Exclude<RiskLevel, "uncertain">, readonly [number, number]>> = {
  safe:       [0,  15],
  low:        [16, 29],
  suspicious: [30, 50],
  dangerous:  [51, 75],
  critical:   [76, 100],
} as const;

/**
 * Détermine le niveau de risque à partir d'un score.
 * O(n) sur 5 entrées = pratiquement O(1).
 */
export function scoreToRisk(score: number): RiskLevel {
  for (const [level, [min, max]] of Object.entries(RISK_SCORE_THRESHOLDS) as [RiskLevel, readonly [number, number]][]) {
    if (score >= min && score <= max) return level;
  }
  return "critical";
}

// ─── Niveaux de sévérité ──────────────────────────────────────────────────────

export const SEVERITY_SCORES = {
  critical: 25,
  high:     15,
  medium:    8,
  low:       3,
} as const;

// ─── Types d'Escroquerie valides ──────────────────────────────────────────────────

export const VALID_SCAM_TYPES = new Set<ScamType>([
  "phishing", "fake-website", "scam-call", "investment", "romance",
  "social-engineering", "tech-support", "fake-delivery", "brouteur",
  "lottery", "crypto-scam", "impersonation", "unknown", "fake-company",
  "gaming-scam",
]);

export const VALID_RISK_LEVELS = new Set<RiskLevel>([
  "uncertain", "safe", "low", "suspicious", "dangerous", "critical",
]);

// ─── TLDs de confiance ────────────────────────────────────────────────────────

export const TRUSTED_TLDS = new Set([
  "com", "org", "net", "edu", "gov", "mil",
  "fr", "de", "uk", "it", "es", "be", "ch", "ca", "us", "eu",
]);

// ─── Domaines de confiance ────────────────────────────────────────────────────

export const TRUSTED_DOMAINS = new Set([
  // Domaine actif d’Anti-Pépins pour le lancement.
  "anti-pepins.vercel.app",
  // Autres domaines de confiance
  "google.com", "google.fr", "gmail.com",
  "apple.com", "icloud.com",
  "microsoft.com", "outlook.com", "hotmail.com", "live.com",
  "amazon.com", "amazon.fr", "amazon.de", "amazon.co.uk",
  "facebook.com", "fb.com", "instagram.com", "whatsapp.com",
  "twitter.com", "x.com",
  "linkedin.com",
  "paypal.com", "paypal.fr",
  "netflix.com",
  "spotify.com",
  "github.com",
  "wikipedia.org",
  "lemonde.fr", "lefigaro.fr", "france24.com",
  "impots.gouv.fr", "ameli.fr", "service-public.fr", "caf.fr",
  "laposte.fr", "laposte.net", "colissimo.fr",
  "chronopost.fr", "chronopost.com",
  "dhl.com", "dhl.fr", "dhl.de",
  "ups.com", "ups.fr",
  "fedex.com", "fedex.fr",
  "orange.fr", "sfr.fr", "bouygues-telecom.fr", "free.fr",
  // société-generale.fr (avec tiret) n'est pas le domaine réel — l'entreprise
  // opère sur societegenerale.fr (sans tiret). Les deux formes sont conservées :
  // rien ne garantit que le domaine à tiret soit inoffensif, mais retirer une
  // entrée existante sans certitude aurait plus de risque qu'en ajouter une.
  "boursorama.com", "credit-agricole.fr", "bnpparibas.fr",
  "societe-generale.fr", "societegenerale.fr",
  "banquepopulaire.fr", "caisse-epargne.fr", "lcl.fr",
  "leboncoin.fr",
  "cdiscount.com", "fnac.com", "darty.com",
]);

// ─── Domaines email de confiance ──────────────────────────────────────────────

export const TRUSTED_EMAIL_DOMAINS = new Set([
  // Autres domaines de confiance
  "gmail.com", "yahoo.com", "yahoo.fr", "outlook.com", "hotmail.com", "live.com",
  "icloud.com", "me.com", "mac.com",
  "protonmail.com", "proton.me",
  "laposte.net", "orange.fr", "sfr.fr", "free.fr", "wanadoo.fr",
]);

// ─── Domaines d'emails jetables ───────────────────────────────────────────────

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "tempmail.com", "throwaway.email", "guerrillamail.com", "mailinator.com",
  "yopmail.com", "sharklasers.com", "guerrillamailblock.com", "grr.la",
  "dispostable.com", "fakeinbox.com", "temp-mail.org", "tempail.com",
  "mohmal.com", "burnermail.io", "maildrop.cc", "harakirimail.com",
  "trashmail.com", "wegwerfmail.de", "spamgourmet.com", "mytemp.email",
  "10minutemail.com", "minutemail.com", "getairmail.com", "mailnesia.com",
  "mailcatch.com", "nada.email", "emkei.cz", "crazymailing.com",
  "tempinbox.com", "trash-mail.at", "trash-mail.com", "tempr.email",
  "emailondeck.com", "getnada.com", "moakt.com", "inboxbear.com",
  "mailsac.com", "mailtemp.net", "jetable.org", "tempomail.fr",
]);

// ─── Domaines connus d'Escroquerie ────────────────────────────────────────────────

export const KNOWN_SCAM_DOMAINS = new Set([
  // Homoglyphes de grandes marques
  "amaz0n.com", "paypaI.com", "g00gle.com",
  "amaz0n.fr", "amaz0n.de", "amaz0n.co.uk",
  "paypa1.com", "paypaI.fr", "paypa1.fr",
  "g00gle.fr", "go0gle.com", "gooogle.com",
  "faceb00k.com", "facebo0k.com",
  "micros0ft.com", "micr0soft.com",
  "app1e.com", "appIe.com",
  "netf1ix.com", "netfIix.com",
  // Homoglyphes de banques françaises
  "credit-agric0le.fr", "bnpparibas.xyz", "bnpparibas.top",
  "societe-genera1e.fr", "soci3te-generale.fr",
  "banque-popu1aire.fr", "labanquepostale.xyz",
  "boursorama.top", "bours0rama.com",
  "credit-mutu3l.fr", "lcl-banque.xyz",
  // Homoglyphes de services gouvernementaux français
  "ameli-cpam.com", "ameli-sante.com", "ameli.top",
  "impots-gouv.fr", "imp0ts.gouv.fr",
  "caf-allocations.com", "caf.top",
  "pole-emploi.top", "pole-emp1oi.fr",
  "service-pub1ic.fr", "service-public.top",
  // Homoglyphes de services de livraison
  "la-p0ste.fr", "lap0ste.fr", "colissim0.fr",
  "chronopost.top", "chron0post.fr",
  // Homoglyphes de FAI/Télécom
  "0range.fr", "sfr-mobile.top", "free-mobile.top",
  "bouygues-tel.top",
  // Domaines frauduleux génériques
  "login-secure.com", "account-verify.com", "secure-update.com",
  "verification-required.com", "update-account.com",
]);

// ─── Descriptions des types d'Escroquerie ────────────────────────────────────────

export const SCAM_TYPE_DESCRIPTIONS: Readonly<Record<ScamType, string>> = {
  "phishing":           "🎣 PHISHING (Hameçonnage) — Technique où l'escroc se fait passer pour une organisation de confiance (banque, service public, grande entreprise) pour voler vos identifiants. MÉTHODE: Email/SMS avec un lien vers un faux site identique à l'original. EXEMPLES: Faux site bancaire, fausse page de connexion PayPal, faux formulaire d'impôts. RISQUES: Vol de mots de passe, accès à vos comptes bancaires, usurpation d'identité. CONSEIL: Vérifiez toujours l'URL et utilisez l'authentification à deux facteurs.",
  "fake-website":       "🌐 SITE WEB FRAUDULEUX — Site qui copie parfaitement un site légitime (Amazon, eBay, PayPal, sites bancaires) pour tromper les victimes. INDICATEURS: URL légèrement modifiée (amaz0n.com), absence de HTTPS, fautes d'orthographe, design mal traduit. MÉTHODE: Liens envoyés par email/SMS ou résultats de recherche sponsorisés. RISQUES: Vol de données de carte bancaire, installation de malware. CONSEIL: Tapez toujours l'URL manuellement et vérifiez le cadenas HTTPS.",
  "scam-call":          "☎️ APPEL FRAUDULEUX — Escroc qui vous contacte par téléphone en se faisant passer pour une autorité (police, banque, support technique Microsoft/Apple). TECHNIQUES: Création d'urgence ('votre compte est piraté!'), menace ('procès en cours!'), promesse de récompense. CIBLES: Personnes âgées, propriétaires d'ordinateurs. RISQUES: Transferts bancaires immédiats, accès à distance à votre ordinateur. CONSEIL: Racrochez et appelez le numéro officiel de l'organisation.",
  "investment":         "💰 ARNAQUE À L'INVESTISSEMENT — Promesse de rendements exceptionnels et garantis (Bitcoin, forex, actions, vin, diamants). SIGNAUX D'ALERTE: 'Doublez votre argent en 30 jours!', 'Sans risque!', 'Opportunité exclusive!'. MÉTHODES: Plateformes de trading fictives, faux conseillers financiers, pyramides de Ponzi. RISQUES: Perte totale de votre investissement, endettement. CONSEIL: Méfiez-vous des rendements trop beaux pour être vrais et vérifiez l'enregistrement AMF.",
  "romance":            "💔 ARNAQUE SENTIMENTALE (Brouteur) — Escroc créant un faux profil sur les sites de rencontre pour établir une relation affective avant de demander de l'argent. PROFIL TYPE: Militaire à l'étranger, homme d'affaires, veuve avec enfant malade. SCÉNARIOS: 'J'ai besoin d'argent pour un visa', 'Mon enfant est à l'hôpital', 'J'ai été volé à l'étranger'. RISQUES: Perte de milliers d'euros, trauma émotionnel. CONSEIL: Ne jamais envoyer d'argent à quelqu'un que vous n'avez jamais rencontré en personne.",
  "social-engineering": "🧠 MANIPULATION PSYCHOLOGIQUE — Technique utilisant la psychologie humaine pour contourner la vigilance. MÉTHODES: Urgence artificielle ('votre compte sera fermé!'), autorité fictive ('police'), réciprocité ('je vous ai aidé'), rareté ('offre limitée'). EXEMPLES: Faux support technique, faux collègue demandant un virement, faux ami en détresse. RISQUES: Divulgation d'informations sensibles, transferts bancaires. CONSEIL: Prenez toujours le temps de vérifier avant d'agir sous pression.",
  "tech-support":       "🖥️ FAUX SUPPORT TECHNIQUE — Pop-up ou appel prétendant que votre ordinateur est infecté par un virus. MESSAGES: 'Votre PC est bloqué!', 'Appelez ce numéro immédiatement!', 'Ne fermez pas cette fenêtre!'. TECHNIQUES: Verrouillage du navigateur, fausses alertes système, appel de 'techniciens'. RISQUES: Installation de malware réel, accès à distance à votre ordinateur, vol de données. CONSEIL: Utilisez un logiciel antivirus réputé et ne jamais donner accès à distance à des inconnus.",
  "fake-delivery":      "📦 ARNAQUE AU COLIS — Email/SMS prétendant qu'un colis est en attente ou bloqué aux douanes. VARIANTES: 'Frais de livraison à payer', 'Colis retenu par la douane', 'Tentative de livraison échouée'. MÉTHODE: Lien vers un faux site de livraison (La Poste, DHL, Chronopost). RISQUES: Vol de données bancaires, installation de malware. CONSEIL: Vérifiez toujours sur le site officiel du transporteur avec votre numéro de suivi.",
  "brouteur":           "🌍 BROUTEUR (Arnaque africaine) — Escroquerie sophistiquée combinant romance et opportunité d'affaires, originaire d'Afrique de l'Ouest. PROFIL: 'Homme d'affaires', 'Militaire', 'Veuf avec enfant malade'. SCÉNARIO: Relation affective longue (semaines/mois) + proposition d'affaires (or, diamants, héritage). RISQUES: Perte de sommes très importantes (10 000€+), endettement. CONSEIL: Recherchez les phrases types ('feu mon père', 'héritage bloqué', 'transférer l'argent par Western Union').",
  "lottery":            "🎰 FAUSSE LOTERIE/HÉRITAGE — Message annonçant un gain inattendu ou un héritage d'un parent lointain. MESSAGES: 'Vous avez gagné 1 million €!', 'Un parent distant vous a légué sa fortune!'. CONDITIONS: Paiement de 'frais' (taxes, frais de notaire, frais de transfert). RISQUES: Perte d'argent, vol d'identité. CONSEIL: Les vraies loteries ne demandent jamais de payer pour recevoir un prix.",
  "crypto-scam":        "₿ ARNAQUE CRYPTOMONNAIE — Escroquerie liée aux cryptomonnaies (Bitcoin, Ethereum). VARIANTES: Faux giveaway ('Envoyez 0.1 BTC, recevez 1 BTC!'), plateforme de trading fictive, mining cloud frauduleux. TECHNIQUES: Faux témoignages, fausses célébrités, promesses de rendements impossibles. RISQUES: Perte totale et irréversible des fonds (les transactions crypto sont définitives). CONSEIL: Méfiez-vous des opportunités 'trop belles' et utilisez uniquement des plateformes réglementées.",
  "impersonation":      "🎭 USURPATION D'IDENTITÉ — Escroc se faisant passer pour une autorité ou une personne de confiance. CIBLES: Police, gendarmerie, fisc, banque, huissier, collègue, ami. MÉTHODES: Email/SMS/AppeL avec menace ('amende', 'procès', 'compte bloqué'). OBJECTIF: Paiement immédiat par virement, carte cadeau ou cryptomonnaie. RISQUES: Perte d'argent, stress intense. CONSEIL: Vérifiez toujours l'identité par un canal officiel indépendant.",
  "fake-company":       "🏢 FAUSSE ENTREPRISE — Entreprise fictive proposant des opportunités ou remboursements. INDICATEURS: Site web professionnel mais récent, numéro de SIRET invalide, adresse fictive. OFFRES: 'Opportunité d'affaires exclusive', 'Remboursement dû', 'Partenariat lucratif'. RISQUES: Vol d'argent, usurpation d'identité pour d'autres arnaques. CONSEIL: Vérifiez l'ancienneté du domaine (whois) et les avis en ligne.",
  "gaming-scam":        "🎮 ARNAQUE AUX JEUX VIDÉO — Vente de comptes, skins ou monnaie virtuelle frauduleuse. MÉTHODES: Faux sites de vente de comptes Fortnite, FIFA, Roblox avec des prix trop beaux. Promesses de skins rares ou de monnaie virtuelle gratuite. RISQUES: Vol d'argent, vol de compte, installation de malware. CONSEIL: N'achetez jamais de comptes ou de skins en dehors des plateformes officielles.",
  "unknown":            "❓ TYPE D'ESCROQUERIE NON IDENTIFIÉ — Notre analyse a détecté des éléments suspects mais n'a pas pu déterminer le type exact d'escroquerie. Cela peut indiquer une nouvelle technique ou une combinaison de méthodes. RISQUES: Inconnus mais potentiellement élevés. CONSEIL: Signalez ce cas pour nous aider à améliorer nos outils de détection et restez extrêmement prudent.",
} as const;

// ─── Recommandations par niveau de risque ─────────────────────────────────────

export const RECOMMENDATIONS: Readonly<Record<RiskLevel, { text: string; actions: readonly string[] }>> = {
  uncertain: {
    text: "Analyse incomplète. Impossible de confirmer la fiabilité de ce contenu.",
    actions: [
      "Ne payez rien et ne communiquez aucun code.",
      "Contactez directement l’organisme avec des coordonnées que vous connaissez déjà.",
      "Réessayez plus tard ou demandez de l’aide à une personne de confiance.",
    ],
  },
  safe: {
    text: "Aucun signal détecté. Une arnaque reste possible.",
    actions: [
      "Vérifiez toute demande d’argent ou de données par un autre moyen avant d’agir.",
      "Conseils de sécurité: vérifiez toujours les URL et les expéditeurs avant de cliquer",
      "Aidez-nous à améliorer la détection en signalant toute escroquerie que vous rencontrez",
      "Consultez nos guides pour apprendre à reconnaître les arnaques courantes",
    ],
  },
  low: {
    text: "RISQUE FAIBLE — Quelques signaux demandent une vérification.",
    actions: [
      "Vérifiez l'authenticité: domaine officiel? Expéditeur connu?",
      "Prudence: évitez de cliquer sur les liens si vous avez un doute",
      "Contactez l'organisation directement via leurs coordonnées officielles (pas celles du message)",
      "Besoin d'aide ? Info Escroqueries : 0 805 805 817 (gratuit, lun-ven 9h-18h30)",
      "Conservez le message au cas où vous auriez besoin de le signaler plus tard",
    ],
  },
  suspicious: {
    text: "RISQUE MODÉRÉ — Plusieurs indicateurs d'escroquerie détectés. Soyez très prudent!",
    actions: [
      "NE RÉPONDEZ PAS au message ou à l'email",
      "NE CLIQUEZ SUR AUCUN LIEN — ils pourraient installer des logiciels malveillants",
      "NE PARTAGEZ AUCUNE information personnelle, bancaire ou d'identification",
      "Vérifiez indépendamment via le site officiel ou un numéro de téléphone fiable",
      "Prenez une capture d'écran pour conserver des preuves",
      "Signalez immédiatement sur Pharos.gouv.fr ou signal-escroqueries.gouv.fr",
      "Faites-vous accompagner : France Victimes au 116 006, ou cybermalveillance.gouv.fr",
      "Avertissez vos proches si cette arnaque circule",
    ],
  },
  dangerous: {
    text: "RISQUE ÉLEVÉ — Il s'agit très probablement d'une escroquerie! Agissez immédiatement!",
    actions: [
      "BLOQUEZ IMMÉDIATEMENT l'expéditeur/numéro dans vos contacts",
      "SUPPRIMEZ le message de votre boîte de réception",
      "N'APPELEZ JAMAIS les numéros fournis dans le message",
      "NE CLIQUEZ SUR AUCUN LIEN — risque élevé de malware ou de phishing",
      "FAITES UNE CAPTURE D'ÉCRAN pour conserver des preuves",
      "SI vous avez déjà répondu: contactez votre banque URGEMMENT via leur numéro officiel",
      "SIGNALEZ aux autorités: Pharos.gouv.fr (cybercriminalité) ou 0 805 805 817",
      "PRÉVENEZ vos amis et famille — cette arnaque pourrait les cibler aussi",
      "En cas de menace ou d'urgence: composez le 17 (Gendarmerie)",
    ],
  },
  critical: {
    text: "RISQUE CRITIQUE : indices forts d’arnaque. Ne suivez pas la demande et vérifiez par un canal officiel.",
    actions: [
      "SUPPRIMEZ CE MESSAGE MAINTENANT sans y répondre",
      "BLOQUEZ L'EXPÉDITEUR dans tous vos comptes (email, téléphone, réseaux sociaux)",
      "SI vous avez saisi des informations bancaires: CONTACTEZ VOTRE BANQUE IMMÉDIATEMENT pour bloquer les transactions",
      "SI vous avez effectué un virement: SIGNALEZ-LE à votre banque et demandez un rappel",
      "APPELEZ LE 17 (Gendarmerie) ou le 112 si vous êtes en danger immédiat",
      "SIGNALEZ OFFICIELLEMENT sur Pharos.gouv.fr et signal-escroqueries.gouv.fr",
      "AGISSEZ RAPIDEMENT: les escrocs peuvent vider vos comptes en quelques minutes",
      "CONSERVEZ TOUTES LES PREUVES (messages, emails, captures, relevés bancaires)",
      "Appelez Info Escroqueries au 0 805 805 817 pour assistance (gratuit, lun-ven 9h-18h30)",
      "SIGNALEZ l'escroquerie sur les réseaux sociaux pour protéger les autres",
      "CHANGEZ VOS MOTS DE PASSE si vous avez utilisé les mêmes identifiants ailleurs",
    ],
  },
} as const;
