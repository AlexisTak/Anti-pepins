/**
 * @file message.ts
 * Analyse sémantique des messages pour la détection d'Escroqueries.
 */

import type { RegexResult, ScamType, ConversationAnalysis } from "./types";
import { analyzeWithRegex } from "./regex";
import { assessSensitiveActions } from "./sensitive-actions";
import { extractDomain, isTrustedDomain } from "./url";
import { scoreToRisk } from "./constants";
import { containsAnyKeyword, matchedKeywords } from "./keywords";

// ─── Groupes d'indicateurs d'Escroquerie ─────────────────────────────────────────

interface ScamIndicatorGroup {
  readonly keywords: readonly string[];
  /** Points par match (plafonnés à 3 matches) */
  readonly weightPerMatch: number;
  readonly scamType: ScamType;
}

const SCAM_INDICATOR_GROUPS: readonly ScamIndicatorGroup[] = [
  {
    keywords: [
      "cliquez ici", "cliquez sur", "lien suivant", "vérifiez votre compte",
      "confirmez vos informations", "mettez à jour", "suspendu", "bloqué",
      "activité suspecte", "connexion inhabituelle", "sécurité de votre compte",
      "mot de passe expiré",
    ],
    weightPerMatch: 20,
    scamType: "phishing",
  },
  {
    keywords: [
      "mon amour", "mon cœur", "ma chérie", "mon cher", "je t'aime",
      "âme sœur", "envoyer de l'argent", "aide-moi financièrement",
      "feu mon père", "héritage", "diamant", "or", "mine",
      "homme d'affaires", "transférer",
    ],
    weightPerMatch: 25,
    scamType: "romance",
  },
  {
    keywords: [
      "support technique", "assistance microsoft", "assistance apple",
      "virus détecté", "ordinateur infecté", "appelez maintenant",
      "numéro d'assistance", "votre ordinateur est bloqué", "alerte de sécurité",
      // Patterns supplémentaires pour réduire les faux négatifs tech-support français
      "support microsoft", "support apple", "support google",
      "support orange", "support sfr", "support free", "support bouygues",
      "virus trouvé", "virus identifié",
      "votre ordinateur est infecté", "votre pc est infecté",
      "votre appareil est infecté", "votre appareil est compromis",
      "votre ordinateur est compromis", "votre pc est piraté",
      "ne fermez pas", "n'éteignez pas",
      "appelez immédiatement", "appelez tout de suite",
      "windows a détecté", "alerte de sécurité windows",
    ],
    weightPerMatch: 25,
    scamType: "tech-support",
  },
  {
    keywords: [
      "investissement", "rendement garanti", "multiplier votre argent",
      "bitcoin", "crypto", "ethereum", "trading", "forex",
      "argent facile", "devenir riche", "signal de trading",
      // Patterns crypto/mining pool français supplémentaires
      "pool de minage", "investissement garanti", "sans risque",
      "taux de rendement", "retour sur investissement",
      "gagnez par jour", "gagnez par semaine", "gagnez par mois",
      "profit journalier", "revenus passifs garantis",
    ],
    weightPerMatch: 20,
    scamType: "investment",
  },
  {
    keywords: [
      "colis en attente", "tentative de livraison", "frais de douane",
      "colis retenu", "taxe douanière", "payer les frais",
    ],
    weightPerMatch: 15,
    scamType: "fake-delivery",
  },
  {
    keywords: [
      "vous avez gagné", "loterie", "jackpot", "héritage",
      "succession", "fortune", "millions", "transfert bancaire",
    ],
    weightPerMatch: 20,
    scamType: "lottery",
  },
  {
    keywords: [
      "urgent", "immédiat", "rapidement", "confidentiel", "secret",
      "ne dites à personne", "action requise", "dernier avis",
      "poursuites", "procès", "amende",
    ],
    weightPerMatch: 15,
    scamType: "social-engineering",
  },
  {
    keywords: [
      "mot de passe", "code de vérification", "code sms", "code pin",
      "numéro de carte", "cvv", "iban", "rib",
    ],
    weightPerMatch: 25,
    scamType: "social-engineering",
  },
  {
    keywords: [
      "vidéo compromettante", "photos intimes", "webcam piratée",
      "caméra piratée", "enregistré votre écran", "images compromettantes",
      "je vais diffuser", "je vais publier", "bitcoin", "wallet",
      "portefeuille bitcoin", "adresse bitcoin", "payer en crypto",
      "vos contacts", "votre liste de contacts", "réseaux sociaux",
    ],
    weightPerMatch: 25,
    scamType: "social-engineering",
  },
  {
    keywords: [
      "scannez ce qr", "scanner le qr", "code qr", "qr code",
      "flashez ce code", "scannez pour payer", "paiement par qr",
    ],
    weightPerMatch: 15,
    scamType: "phishing",
  },
  {
    keywords: [
      "facture impayée", "facture en attente", "paiement en retard",
      "relance de facture", "mise en demeure", "dernier rappel",
      "régulariser votre situation", "solde débiteur",
      "prélèvement rejeté", "échéance dépassée",
    ],
    weightPerMatch: 15,
    scamType: "social-engineering",
  },
  {
    keywords: [
      "travail à domicile", "emploi facile", "revenus complémentaires",
      "offre d'emploi", "recrutement urgent", "commission garantie",
      "saisie de données", "testeur de produits", "mystère shopper",
      "client mystère", "complément de revenu", "gagner de l'argent facilement",
    ],
    weightPerMatch: 15,
    scamType: "social-engineering",
  },
  {
    keywords: [
      "appartement disponible", "logement à louer", "loyer très bas",
      "caution par mandat", "envoyez la caution", "western union",
      "moneygram", "mandat cash", "virement avant visite",
      "pas disponible pour la visite", "clés par courrier",
    ],
    weightPerMatch: 20,
    scamType: "social-engineering",
  },
  {
    keywords: [
      "carte cadeau", "carte itunes", "carte google play", "carte steam",
      "carte amazon", "carte pcs", "coupon recharge", "carte prépayée",
      "achetez des cartes", "envoyez les codes",
    ],
    weightPerMatch: 20,
    scamType: "social-engineering",
  },
  {
    keywords: [
      "cpf", "compte personnel de formation", "formation gratuite",
      "vos droits cpf", "crédit formation", "droit à la formation",
      "financement cpf", "cpf va expirer",
    ],
    weightPerMatch: 20,
    scamType: "social-engineering",
  },
  {
    keywords: [
      "your account has been", "verify your identity", "click here",
      "confirm your details", "you have won", "dear winner",
      "claim your prize", "act now", "limited time offer",
      "congratulations", "selected winner", "wire transfer",
    ],
    weightPerMatch: 15,
    scamType: "phishing",
  },
] as const;

// ─── Plateformes détectables ──────────────────────────────────────────────────

const PLATFORM_KEYWORDS: Readonly<Record<string, readonly string[]>> = {
  facebook:  ["facebook", "fb.com", "messenger"],
  instagram: ["instagram", "ig", "dm instagram"],
  whatsapp:  ["whatsapp", "wa.me"],
  telegram:  ["telegram", "t.me"],
  sms:       ["sms", "message texte"],
  email:     ["email", "courriel", "par mail"],
} as const;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MessageAnalysisDetails {
  readonly wordCount: number;
  readonly sentenceCount: number;
  readonly hasUrgency: boolean;
  readonly hasThreats: boolean;
  readonly hasFinancialRequest: boolean;
  readonly hasPersonalInfoRequest: boolean;
  readonly hasExternalLink: boolean;
  readonly hasPhoneNumber: boolean;
  readonly detectedPlatforms: readonly string[];
  readonly language: string;
  readonly scamTypes: readonly ScamType[];
  readonly indicators: readonly string[];
}

// ─── Analyse principale ───────────────────────────────────────────────────────

export function analyzeMessage(
  message: string,
  context?: string,
): {
  regex: RegexResult;
  details: MessageAnalysisDetails;
  score: number;
  scamTypes: ScamType[];
} {
  const lower = message.toLowerCase();
  // Le lexique d'arnaque s'applique à la PROSE, pas aux URLs : celles-ci ont
  // leur propre analyseur (`analyzeURL`, appelé sur les entités extraites).
  // Sans ce retrait, le paramètre de suivi d'un lien parfaitement légitime
  // — « laposte.fr/outils/suivre-vos-envois?code=6A12345678901 » — était lu
  // comme une demande de code secret et faisait basculer le message en alerte.
  const links: string[] = [];
  const maskedMessage = message.replaceAll(URL_IN_TEXT_RE, (link) => {
    links.push(link);
    return " \uE000 ";
  });
  const hasUntrustedLink = links.some(link => !isTrustedDomain(extractDomain(link).replace(/^www\./, "")));
  const { lexicalText, findings } = assessSensitiveActions(maskedMessage, hasUntrustedLink);
  let linkIndex = 0;
  const legacyInput = lexicalText === maskedMessage
    ? message
    : lexicalText.replace(/ \uE000 /g, () => links[linkIndex++] ?? " ");
  const legacy = analyzeWithRegex(legacyInput, "message");
  const prose = stripUrls(lexicalText.toLowerCase());
  const regexResult = { ...legacy, triggers: [...findings, ...legacy.triggers] };

  // Flags sémantiques : le lexique sur la prose seule, la présence d'un lien
  // sur le message complet.
  const flags = extractSemanticFlags(prose, lower);

  let indicatorScore = 0;
  const scamTypes = new Set<ScamType>();
  const indicators: string[] = [];

  // Analyse par groupe de mots-clés
  for (const group of SCAM_INDICATOR_GROUPS) {
    // Recherche bornée aux frontières de mots : `lower.includes(kw)` étiquetait
    // « al*or*s … ter*mine*r » comme arnaque sentimentale (voir keywords.ts).
    const matched = matchedKeywords(prose, group.keywords);
    if (matched.length === 0) continue;

    const contribution = group.weightPerMatch * Math.min(matched.length, 3) / 3;
    indicatorScore += contribution;
    scamTypes.add(group.scamType);
    indicators.push(`${group.scamType}: ${matched.slice(0, 3).join(", ")}`);
  }

  // Facteurs aggravants
  if (flags.hasUrgency)           { indicatorScore += 10; indicators.push("urgence_détectée"); }
  if (flags.hasThreats)           { indicatorScore += 15; indicators.push("menaces_détectées"); }
  if (flags.hasFinancialRequest)  { indicatorScore += 15; indicators.push("demande_financière"); }
  if (flags.hasPersonalInfoRequest){ indicatorScore += 20; indicators.push("demande_infos_personnelles"); }
  if (flags.hasExternalLink)      { indicatorScore +=  5; indicators.push("lien_externe"); }

  const words = message.split(/\s+/).filter(Boolean);
  if (words.length < 20 && (flags.hasFinancialRequest || flags.hasPersonalInfoRequest)) {
    indicatorScore += 10;
    indicators.push("message_court_suspect");
  }

  const mitigation = computeBenignMitigation(prose, flags);
  if (mitigation.factor < 1) {
    indicators.push(`atténuation_contexte_bénin: ${mitigation.reason}`);
  }

  if (findings.length) scamTypes.add("social-engineering");
  if (findings.some(f => f.type === "delivery-rescheduling")) scamTypes.add("fake-delivery");
  const rawScore = Math.max(findings.length ? 30 : 0, (legacy.score + indicatorScore) * mitigation.factor);
  const finalScore = Math.max(0, Math.min(100, rawScore));

  const details: MessageAnalysisDetails = {
    wordCount:            words.length,
    sentenceCount:        message.split(/[.!?]+/).filter((s) => s.trim().length > 0).length,
    hasUrgency:           flags.hasUrgency,
    hasThreats:           flags.hasThreats,
    hasFinancialRequest:  flags.hasFinancialRequest,
    hasPersonalInfoRequest: flags.hasPersonalInfoRequest,
    hasExternalLink:      flags.hasExternalLink,
    hasPhoneNumber:       flags.hasPhoneNumber,
    detectedPlatforms:    detectPlatforms(prose, context),
    language:             detectLanguage(message),
    scamTypes:            Array.from(scamTypes),
    indicators,
  };

  return {
    regex: regexResult,
    details,
    score: finalScore,
    scamTypes: Array.from(scamTypes),
  };
}

// ─── Atténuation en contexte bénin ────────────────────────────────────────────

export interface BenignMitigation {
  /** Multiplicateur appliqué au score. 1 = aucune atténuation. */
  readonly factor: number;
  /** Motif lisible, ajouté aux indicateurs quand `factor < 1`. */
  readonly reason: string;
}

const NO_MITIGATION: BenignMitigation = { factor: 1, reason: "" };

/**
 * Atténue le score des messages qui empruntent le vocabulaire des arnaques dans
 * un contexte parfaitement légitime.
 *
 * LE PROBLÈME
 * ───────────
 * Le vocabulaire de l'arnaque est le vocabulaire du quotidien administratif et
 * professionnel. Ces trois messages sont légitimes et scorent pourtant en zone
 * d'alerte :
 *
 *   1. « Votre code de vérification est 480321. Il expire dans 10 minutes.
 *        Si vous n'êtes pas à l'origine de cette demande, ignorez ce message. »   → 71
 *   2. « Réunion urgente demain 9h. Merci de confirmer rapidement, l'ordre du
 *        jour est en pièce jointe. »                                              → 37
 *   3. « Je vous confirme le virement de la facture n°2024-118. »                 → 34
 *
 * Un vrai OTP *délivre* un code ; une arnaque en *réclame* un. Sémantiquement
 * opposés, lexicalement identiques.
 *
 * LE PIÈGE
 * ────────
 * Toute atténuation est un mode d'emploi du contournement. Si la règle est
 * « le message contenant "ignorez ce message" voit son score baisser », l'escroc
 * ajoutera la phrase — elle ne lui coûte rien.
 *
 * Une atténuation robuste ne s'appuie donc pas sur des formules décoratives, que
 * l'attaquant peut recopier gratuitement, mais sur l'ABSENCE de ce qu'une
 * arnaque ne peut pas se permettre d'omettre : un moyen d'agir. Une arnaque doit
 * toujours offrir une prise — un lien à cliquer, un numéro à appeler, un
 * destinataire à qui répondre, une somme à envoyer. Un message qui informe sans
 * rien demander et sans offrir aucune prise est structurellement inoffensif,
 * quels que soient les mots employés.
 *
 * Les signaux disponibles dans `flags` : `hasExternalLink`, `hasPhoneNumber`,
 * `hasFinancialRequest`, `hasPersonalInfoRequest`, `hasUrgency`, `hasThreats`.
 *
 * @param lower   Le message en minuscules.
 * @param flags   Les signaux sémantiques déjà extraits du message.
 * @returns       Un facteur multiplicatif (0–1) et son motif.
 */
function computeBenignMitigation(
  lower: string,
  flags: SemanticFlags,
): BenignMitigation {
  const hasActionDemand = containsAnyKeyword(lower, ACTION_DEMAND_WORDS);

  // « Prise » = tout ce par quoi la victime peut être atteinte. Une arnaque doit
  // en offrir au moins une, sinon elle n'a aucun moyen d'aboutir : il lui faut
  // un lien à ouvrir, un ordre à exécuter, une donnée à livrer, ou une menace
  // pour forcer la main. C'est le seul critère qu'un escroc ne peut pas
  // supprimer de son message — contrairement aux formules rassurantes, qu'il
  // peut ajouter à volonté.
  const hasAffordance =
    flags.hasExternalLink ||
    flags.hasPersonalInfoRequest ||
    flags.hasThreats ||
    hasActionDemand;

  // Un vrai OTP *livre* un code ; une arnaque en *réclame* un. Ici le code est
  // énoncé (« votre code est 480321 »), ce qui est l'inverse d'une demande.
  // On exige quand même l'absence de lien, d'ordre et de menace : un message qui
  // affiche un code ET pousse à cliquer reste une arnaque.
  const deliversCode = OTP_DELIVERY_RE.test(lower);
  if (deliversCode && !flags.hasExternalLink && !hasActionDemand && !flags.hasThreats) {
    return { factor: 0.3, reason: "livraison de code (OTP), aucune demande" };
  }

  if (!hasAffordance) {
    return {
      factor: 0.4,
      reason: "aucun lien, aucun ordre, aucune demande de données, aucune menace",
    };
  }

  return NO_MITIGATION;
}

/**
 * Impératifs par lesquels une arnaque passe à l'action. Sans l'un d'eux (ou un
 * lien, ou une menace), le message ne demande rien à personne.
 *
 * Volontairement centré sur les VERBES D'ACTION et non sur le vocabulaire :
 * « je vous confirme le virement de la facture » mentionne de l'argent sans rien
 * réclamer, alors que « réglez la facture » exige un acte.
 */
const ACTION_DEMAND_WORDS = [
  "cliquez", "cliquer", "clique ici", "click here",
  "appelez", "rappelez", "contactez", "répondez", "reply",
  "envoyez", "renvoyez", "transmettez", "communiquez", "fournissez",
  "payez", "réglez", "virez", "transférez", "versez", "achetez",
  "saisissez", "renseignez", "confirmez vos", "vérifiez votre compte",
  "connectez-vous", "identifiez-vous", "téléchargez",
  "scannez", "flashez", "call now", "send",
] as const;

/**
 * Code effectivement énoncé dans le message : « votre code de vérification est
 * 480321 », « code : 8823 ». Le code est DONNÉ, pas demandé.
 */
const OTP_DELIVERY_RE = /(?:code|mot de passe)[^.\n]{0,40}?(?:\best\b|:)\s*\d{4,8}\b/;

// ─── Helpers internes ─────────────────────────────────────────────────────────

interface SemanticFlags {
  hasUrgency: boolean;
  hasThreats: boolean;
  hasFinancialRequest: boolean;
  hasPersonalInfoRequest: boolean;
  hasExternalLink: boolean;
  hasPhoneNumber: boolean;
}

const URGENCY_WORDS    = ["urgent", "urgence", "immédiat", "vite", "rapidement", "asap", "maintenant", "tout de suite", "dernière chance", "délai expiré", "ne perdez pas de temps", "temps limité", "expire bientôt", "dernière relance", "action requise"];
const THREAT_WORDS     = ["poursuites", "procès", "amende", "police", "tribunal", "arrestation", "saisie", "huissier", "gendarmerie", "dossier judiciaire", "sanction", "pénalité", "mise en demeure", "procédure légale"];
const FINANCIAL_WORDS  = ["envoyer", "virement", "argent", "payer", "paiement", "carte", "banque", "transférer", "western union", "moneygram", "carte cadeau", "bitcoin", "crypto", "mandat cash", "caution"];
const INFO_WORDS       = ["mot de passe", "code", "numéro", "adresse", "naissance", "iban", "rib", "carte", "cvv", "sécurité sociale", "identifiant", "coordonnées bancaires", "code otp", "code pin"];
const PHONE_RE         = /(?:\+?\d{1,3}[\s.-]?)?\d{2,4}[\s.-]?\d{2,4}[\s.-]?\d{2,4}/;

/**
 * URL complète, ou domaine nu suivi d'un chemin (« exemple.fr/page »).
 *
 * Un SMS d'arnaque omet très souvent le schéma (« laposte-suivi.tk/abc123 ») —
 * les applications de messagerie le rendent cliquable quand même. Une regex
 * exigeant `https?://` ratait ce cas et sous-comptait la « prise » offerte par
 * le message (voir `computeBenignMitigation`).
 *
 * Deux constantes distinctes plutôt qu'une seule réutilisée : celle-ci sert à
 * `.test()` (booléen, pas de fanion `g`) ; `URL_IN_TEXT_RE` ci-dessous, avec
 * `g`, sert à `replaceAll`. Partager un même objet regex global entre `.test()`
 * et `replaceAll` réintroduirait le piège classique du `lastIndex` qui persiste
 * entre les appels et fausse un `.test()` sur deux.
 */
const LINK_RE = /\bhttps?:\/\/\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*/i;

/** Équivalent de `LINK_RE`, avec le fanion `g` requis par `replaceAll`. */
const URL_IN_TEXT_RE = /\bhttps?:\/\/\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*/gi;

/**
 * Retire les URLs du texte pour que le lexique d'arnaque ne s'applique qu'à la
 * prose. Les URLs restent analysées par ailleurs (`extract.ts` + `analyzeURL`).
 */
function stripUrls(text: string): string {
  return text.replaceAll(URL_IN_TEXT_RE, " ");
}

/**
 * @param prose Texte débarrassé de ses URLs — sert au lexique.
 * @param full  Message complet — sert aux signaux structurels (lien, numéro).
 */
function extractSemanticFlags(prose: string, full: string): SemanticFlags {
  return {
    hasUrgency:             containsAnyKeyword(prose, URGENCY_WORDS),
    hasThreats:             containsAnyKeyword(prose, THREAT_WORDS),
    hasFinancialRequest:    containsAnyKeyword(prose, FINANCIAL_WORDS),
    hasPersonalInfoRequest: containsAnyKeyword(prose, INFO_WORDS),
    hasExternalLink:        LINK_RE.test(full),
    hasPhoneNumber:         PHONE_RE.test(prose),
  };
}

function detectPlatforms(lower: string, context?: string): string[] {
  const contextLower = context?.toLowerCase() ?? "";
  // Frontières de mots indispensables ici : l'alias « ig » d'Instagram, testé en
  // sous-chaîne, matchait « s*ig*nal », « l*ig*ne », « v*ig*nette »…
  return Object.entries(PLATFORM_KEYWORDS)
    .filter(([, keywords]) =>
      containsAnyKeyword(lower, keywords) || containsAnyKeyword(contextLower, keywords),
    )
    .map(([platform]) => platform);
}

// ─── Analyse de conversation ──────────────────────────────────────────────────

export function analyzeConversation(messages: readonly string[]): ConversationAnalysis {
  const analyses = messages.map((msg) => analyzeMessage(msg));
  const scores   = analyses.map((a) => a.score);

  const maxScore = Math.max(...scores, 0);
  const avgScore = scores.length > 0
    ? scores.reduce((s, n) => s + n, 0) / scores.length
    : 0;

  const overallScore = Math.round(maxScore * 0.6 + avgScore * 0.4);

  const allScamTypes = new Set<ScamType>();
  for (const a of analyses) a.scamTypes.forEach((t) => allScamTypes.add(t));

  const urgencyCount    = analyses.filter((a) => a.details.hasUrgency).length;
  const financialCount  = analyses.filter((a) => a.details.hasFinancialRequest).length;
  const threatCount     = analyses.filter((a) => a.details.hasThreats).length;
  const infoRequestCount = analyses.filter((a) => a.details.hasPersonalInfoRequest).length;

  // Generate insights based on conversation patterns
  const insights: string[] = [];

  if (urgencyCount > messages.length * 0.7) {
    insights.push("🚨 URGENCE ARTIFICIELLE: La grande majorité des messages créent un sentiment d'urgence pour vous faire agir rapidement sans réfléchir.");
  }

  if (financialCount > messages.length * 0.5) {
    insights.push("💰 DEMANDES FINANCIÈRES RÉPÉTÉES: Plusieurs messages demandent de l'argent ou des informations bancaires, signe caractéristique d'une escroquerie.");
  }

  if (threatCount > 0) {
    insights.push("⚠️ MENACES DÉTECTÉES: Un ou plusieurs messages contiennent des menaces ou des conséquences négatives si vous ne réagissez pas.");
  }

  if (infoRequestCount > messages.length * 0.3) {
    insights.push("🔍 DEMANDES D'INFORMATIONS PERSONNELLES: Plusieurs tentatives pour obtenir vos données sensibles (mot de passe, numéro de carte, etc.).");
  }

  if (messages.length > 5 && overallScore > 70) {
    insights.push("📈 ESCALADE DE L'ESCROQUERIE: L'analyse montre une augmentation progressive de la pression et des demandes, typique des arnaques sophistiquées.");
  }

  if (insights.length === 0) {
    insights.push("💡 ANALYSE EN COURS: La conversation est surveillée pour détecter tout comportement suspect.");
  }

  return {
    overallScore,
    scamTypes:  Array.from(allScamTypes),
    riskLevel:  scoreToRisk(overallScore),
    messageAnalyses: analyses.map((a) => ({ score: a.score, scamTypes: a.scamTypes })),
    conversationFlags: {
      escalationDetected: urgencyCount > messages.length * 0.5,
      repeatedRequests:   financialCount > 1,
      urgencyIncreasing:  messages.length >= 3 &&
        analyses.slice(-2).every((a) => a.details.hasUrgency),
    },
    conversationInsights: insights,
  };
}

// ─── Détection de langue (exportée) ──────────────────────────────────────────

const FR_WORDS = new Set([
  "le","la","les","un","une","des","est","sont","je","tu","il",
  "nous","vous","ils","elle","et","ou","mais","donc","car","que",
  "qui","dans","sur","avec","pour","par","de",
]);
const EN_WORDS = new Set([
  "the","a","an","is","are","was","were","i","you","he","she","it",
  "we","they","have","has","had","and","or","but","so","because",
  "that","which","who","in","on","at","with","for","by","from",
]);

export function detectLanguage(text: string): string {
  let fr = 0, en = 0;
  for (const word of text.toLowerCase().split(/\s+/)) {
    if (FR_WORDS.has(word)) fr++;
    if (EN_WORDS.has(word)) en++;
  }
  if (fr > en) return "fr";
  if (en > fr) return "en";
  return "unknown";
}
