/**
 * @file index.ts
 * Point d'entrée unique du système anti-Escroquerie.
 */

import type {
  AnalyzableType,
  AnalyzeRequest,
  AnalysisResult,
  ScamType,
} from "./types";

import { sanitize, sanitizeContext, isReDoSSafe, SanitizationError } from "./sanitize";
import { analyzeWithRegex } from "./regex";
import { analyzeURL } from "./url";
import { analyzeEmail } from "./email";
import { analyzeMessage } from "./message";
import { analyzePhone } from "./phone";
import { analyzeWithAI, isAIConfigured, isOllamaSelected } from "./ai";
import { mergeAnalysisEvidence } from "./evidence";
import { calculateFinalScore, incompleteAnalysis } from "./scoring";
import { isInBlacklist } from "./static-lists";
import { analyzeSiret } from "./siret";
import { analyzeRna } from "./rna";
import { extractEntities } from "./extract";
import { analyzeBrandUsage, detectBrandInHost, standaloneWeightFor } from "./brand";
import {
  enrichURL,
  isThreatIntelEnabled,
  type ThreatIntelResult,
} from "./threat-intel";

// ─── Dispatch map des analyseurs spécialisés ──────────────────────────────────

type SpecializedResult = {
  regexResult: ReturnType<typeof analyzeWithRegex>;
  specializedScamTypes: ScamType[];
};

type SpecializedAnalyzer = (value: string, context?: string) => SpecializedResult;

/**
 * Forme d'un analyseur spécialisé (`analyzeURL`, `analyzeMessage`…) : il produit
 * un résultat regex générique PLUS un score enrichi de ses propres signaux
 * structurels (adresse IP dans une URL, mots-clés d'arnaque au colis dans un
 * message, numéro surtaxé…) et un bloc de détails.
 */
interface RichAnalyzerOutput {
  readonly regex: ReturnType<typeof analyzeWithRegex>;
  readonly score: number;
  readonly scamTypes: readonly ScamType[];
  /** Interfaces nominales (`URLAnalysisDetails`…), donc pas de signature d'index. */
  readonly details: object;
}

/**
 * Fusionne la sortie d'un analyseur spécialisé dans le `RegexResult` transmis au
 * scoring.
 *
 * Le score spécialisé remplace le score regex générique : il l'englobe (tous les
 * analyseurs partent de `regex.score` et lui ajoutent leurs propres deltas). Les
 * `triggers` sont conservés tels quels — le scoring structural s'en sert pour
 * mesurer la diversité et la sévérité des signaux.
 */
function mergeRich(r: RichAnalyzerOutput): SpecializedResult {
  return {
    regexResult: {
      ...r.regex,
      score: Math.max(0, Math.min(100, r.score)),
      details: { ...r.regex.details, ...r.details },
    },
    specializedScamTypes: [...r.scamTypes],
  };
}

/**
 * Analyse un message ET les entités qu'il transporte.
 *
 * Un SMS d'hameçonnage est un message *et* une URL. Analyser le seul corps du
 * texte revenait à juger la mise en scène en ignorant l'arme : l'URL, qui porte
 * les signaux les plus fiables (punycode, typosquatting, TLD à risque, présence
 * en liste noire), n'était jamais soumise à l'analyseur d'URL.
 *
 * Le verdict d'une entité ne peut que renforcer celui du message : on retient le
 * maximum. Un message anodin transportant `paypa1-securite.com` est dangereux ;
 * l'inverse n'est pas vrai — une URL saine ne blanchit pas un texte menaçant.
 */
function analyzeMessageWithEntities(value: string, context?: string): SpecializedResult {
  const base = mergeRich(analyzeMessage(value, context));
  const { urls, emails } = extractEntities(value);

  // L'usurpation de marque se juge sur le texte ET ses liens : elle doit donc
  // être évaluée ici, et non dans `analyzeMessage` qui ne voit pas les URLs.
  // Elle s'applique même à un message sans lien — deux transporteurs
  // concurrents cités ensemble suffisent à trahir un gabarit d'escroquerie.
  const brand = analyzeBrandUsage(value, urls);

  if (urls.length === 0 && emails.length === 0 && brand.triggers.length === 0) {
    return base;
  }

  const scamTypes = new Set<ScamType>(base.specializedScamTypes);
  const triggers = [...base.regexResult.triggers, ...brand.triggers];
  let entityScore = 0;

  for (const t of brand.triggers) {
    entityScore = Math.max(entityScore, standaloneWeightFor(t.type));
    scamTypes.add(t.type === "conflicting-brands" ? "impersonation" : "phishing");
  }
  // Deux transporteurs concurrents dans un même avis : faux suivi de colis.
  if (brand.triggers.some((t) => t.type === "conflicting-brands") &&
      brand.brands.filter((b) => b.category === "carrier").length >= 2) {
    scamTypes.add("fake-delivery");
  }

  for (const url of urls) {
    // Une entité en liste noire condamne le message entier, sans discussion.
    if (isInBlacklist(url)) {
      entityScore = 100;
      scamTypes.add("phishing");
      triggers.push({
        type: "blacklisted-entity",
        pattern: "blacklist",
        match: url.substring(0, 100),
        severity: "critical",
        description: `Le message contient un lien répertorié comme frauduleux : ${url.substring(0, 60)}`,
      });
      continue;
    }

    // Même contrôle que pour une URL soumise seule : le domaine s'approprie-t-il
    // une marque qui ne lui appartient pas ?
    const hostBrand = detectBrandInHost(url);
    if (hostBrand !== null) {
      entityScore = Math.max(entityScore, standaloneWeightFor(hostBrand.type));
      scamTypes.add("phishing");
      triggers.push(hostBrand);
    }

    const r = analyzeURL(url);
    if (r.score > entityScore) entityScore = r.score;
    for (const t of r.scamTypes) scamTypes.add(t);
    if (r.score >= 30) {
      triggers.push({
        type: "suspicious-embedded-url",
        pattern: "url-in-message",
        match: url.substring(0, 100),
        severity: r.score >= 60 ? "critical" : "high",
        description: `Lien suspect dans le message (score ${r.score}/100) : ${url.substring(0, 60)}`,
      });
    }
  }

  for (const email of emails) {
    if (isInBlacklist(email)) {
      entityScore = 100;
      scamTypes.add("impersonation");
      continue;
    }

    const r = analyzeEmail(email);
    if (r.score > entityScore) entityScore = r.score;
    for (const t of r.scamTypes) scamTypes.add(t);
  }

  return {
    regexResult: {
      ...base.regexResult,
      score: Math.max(base.regexResult.score, entityScore),
      triggers,
      details: { ...base.regexResult.details, extractedUrls: urls, extractedEmails: emails },
    },
    specializedScamTypes: Array.from(scamTypes),
  };
}

/**
 * Analyse d'URL enrichie du contrôle d'usurpation de marque dans le domaine.
 *
 * `analyzeURL` ne repère que la ressemblance globale (distance d'édition), donc
 * rate tout domaine qui ajoute des mots autour de la marque —
 * « credit-agricole-securite.com » scorait 0.
 */
function analyzeUrlWithBrand(value: string): SpecializedResult {
  return withHostBrand(mergeRich(analyzeURL(value)), value, "phishing");
}

/** Une adresse dont le domaine s'approprie une marque usurpe cette marque. */
function analyzeEmailWithBrand(value: string): SpecializedResult {
  return withHostBrand(mergeRich(analyzeEmail(value)), value.split("@").pop() ?? "", "impersonation");
}

function withHostBrand(base: SpecializedResult, host: string, scamType: ScamType): SpecializedResult {
  const brandTrigger = detectBrandInHost(host);
  if (brandTrigger === null) return base;

  return {
    regexResult: {
      ...base.regexResult,
      score: Math.max(base.regexResult.score, standaloneWeightFor(brandTrigger.type)),
      triggers: [...base.regexResult.triggers, brandTrigger],
    },
    specializedScamTypes: [...new Set([...base.specializedScamTypes, scamType])],
  };
}

const SPECIALIZED_ANALYZERS: Partial<Record<AnalyzableType, SpecializedAnalyzer>> = {
  url:     analyzeUrlWithBrand,
  email:   analyzeEmailWithBrand,
  message: analyzeMessageWithEntities,
  text:    analyzeMessageWithEntities,
  phone:   (value)          => mergeRich(analyzePhone(value)),
  siret:   (value) => {
    const r = analyzeSiret(value);
    return { regexResult: r, specializedScamTypes: ["fake-delivery", "impersonation"] };
  },
  rna:     (value) => {
    const r = analyzeRna(value);
    return { regexResult: r, specializedScamTypes: ["impersonation"] };
  },
};

function runSpecializedAnalysis(
  value: string,
  type: AnalyzableType,
  context: string | undefined,
): SpecializedResult {
  const analyzer = SPECIALIZED_ANALYZERS[type];
  if (analyzer) return analyzer(value, context);
  return { regexResult: analyzeWithRegex(value, type), specializedScamTypes: [] };
}

// ─── Réconciliation du type « email » ─────────────────────────────────────────

/**
 * Vrai si la valeur est une adresse email nue, et non le corps d'un message.
 * Une adresse ne contient aucune espace : c'est le critère de forme le plus
 * sûr, et il ne dépend d'aucun lexique.
 */
function isBareEmailAddress(value: string): boolean {
  const trimmed = value.trim();
  return !/\s/.test(trimmed) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed);
}

/**
 * Réconcilie le type demandé avec ce que la valeur est réellement.
 *
 * Pour l'utilisateur, « Email » désigne *un email reçu* — donc un CONTENU. Pour
 * le moteur, cela désignait une ADRESSE. Un email d'hameçonnage collé en entier
 * subissait donc deux peines :
 *
 *  - il était tronqué à 320 caractères (la longueur maximale d'une adresse
 *    RFC 5321) au lieu des 10 000 accordés à un message ;
 *  - il n'était confronté qu'aux 16 motifs d'adresse et d'URL, jamais aux 47
 *    motifs de contenu — ceux qui portent `gift-card-scam`, `lottery`,
 *    `financial-promise`…
 *
 * Mesuré sur un faux bon d'achat Intermarché : 43/100 en tant qu'« email »
 * contre 91/100 en tant que « message », pour un texte identique. Tant que la
 * couche IA fonctionnait, elle masquait l'écart ; sa moindre indisponibilité le
 * rendait visible sous forme de faux négatifs.
 */
function resolveType(value: string, type: AnalyzableType): AnalyzableType {
  if (type === "email" && !isBareEmailAddress(value)) return "message";
  return type;
}

// Mêmes types que pour une entité en liste noire trouvée dans un message.
const BLACKLIST_SCAM_TYPES: Partial<Record<AnalyzableType, ScamType>> = {
  url: "phishing",
  email: "impersonation",
  phone: "scam-call",
};

function blacklistData(type: AnalyzableType): Pick<AnalysisResult, "score" | "risk" | "triggers" | "scamTypes" | "recommendation" | "actions"> {
  return {
    score: 100,
    risk: "critical",
    triggers: ["🚨 Présent dans notre liste noire d'escroqueries signalées"],
    scamTypes: [BLACKLIST_SCAM_TYPES[type] ?? "unknown"],
    recommendation:
      "🚨 DANGER — ESCROQUERIE RÉPERTORIÉE\n\n" +
      "⚠️ Ce contenu, domaine ou numéro figure dans notre base d'escroqueries signalées et vérifiées.\n\n" +
      "💀 Toute interaction comporte un risque élevé de vol de données, d'argent ou d'identité.\n\n" +
      "🛑 QUE FAIRE MAINTENANT :",
    actions: [
      "🚨 SUPPRIMEZ IMMÉDIATEMENT ce message de votre boîte de réception",
      "📵 BLOQUEZ l'expéditeur / le numéro de téléphone dans tous vos appareils",
      "🚫 NE CLIQUEZ SUR AUCUN LIEN — risque de malware et de vol de données",
      "🤐 NE FOURNISSEZ AUCUNE INFORMATION personnelle, bancaire ou d'identification",
      "📋 SIGNALEZ OFFICIELLEMENT sur Pharos.gouv.fr (plateforme gouvernementale)",
      "📞 En cas de danger immédiat: composez le 17 (Gendarmerie) ou le 112",
      "💳 SI vous avez déjà saisi des données bancaires: CONTACTEZ VOTRE BANQUE IMMÉDIATEMENT",
      "📸 CONSERVEZ une capture d'écran comme preuve pour les autorités",
      "👥 PRÉVENEZ vos amis et famille pour les protéger de cette arnaque",
    ],
  };
}

function buildInstantResult(
  value: string,
  type: AnalyzableType,
): AnalysisResult {
  const data = blacklistData(type);
  const analysisId = crypto.randomUUID();

  const result: AnalysisResult = {
    inputType: type,
    inputValue: value,
    ...data,
    regex: { score: data.score, triggers: [], details: { blacklist: true } },
    ai: null,
    timestamp: new Date().toISOString(),
    analysisId,
    cached: false,
  };

  return result;
}

// ─── Analyse principale ───────────────────────────────────────────────────────

/**
 * Analyse complète d'un contenu.
 * @throws {SanitizationError} si la valeur est invalide.
 */
export async function analyze(request: AnalyzeRequest): Promise<AnalysisResult> {
  const context = [request.context, request.contextFields?.subject,
    request.contextFields?.senderName, request.contextFields?.senderEmail]
    .filter(Boolean).join("\n");

  // Résolu AVANT la sanitisation : c'est elle qui applique la limite de
  // longueur, et celle du type « email » (320 caractères) amputerait le corps
  // du message avant même qu'il soit analysé.
  const type = resolveType(request.value, request.type);

  const value = sanitize(request.value, type);
  const safeContext = sanitizeContext(context);

  if (!isReDoSSafe(value)) {
    throw new SanitizationError("Valeur contenant des répétitions pathologiques.", "value");
  }

  if (isInBlacklist(value)) return buildInstantResult(value, type);

  const specialized = runSpecializedAnalysis(value, type, safeContext);
  const { specializedScamTypes } = specialized;
  const baseline = calculateFinalScore(specialized.regexResult, null, type, value, specializedScamTypes);
  const eligibleForOllama = (type === "text" || type === "message" || !!safeContext) && baseline.score < 51;

  // IA et threat intelligence sont indépendantes : les enchaîner doublerait
  // l'attente de l'utilisateur pour rien.
  // SIRET/SIREN et RNA : le verdict vient exclusivement des registres officiels
  // (API gouvernementale, cf. enrichSiretResult/enrichRnaResult) — l'IA n'a
  // aucun signal fiable à apporter sur une simple suite de chiffres et ne fait
  // qu'introduire du bruit dans le score.
  const [aiResult, intel] = await Promise.all([
    request.skipAI || type === "siret" || type === "rna" || (isOllamaSelected() && !eligibleForOllama)
      ? Promise.resolve(null)
      : runAI(value, safeContext, (type === "text" || type === "message") && !safeContext),
    runThreatIntel(value, type),
  ]);

  const regexResult = applyThreatIntel(specialized.regexResult, intel);

  let result = calculateFinalScore(regexResult, aiResult, type, value, specializedScamTypes);
  if (safeContext) {
    // Une URL ou une adresse connue ne garantit rien sur la demande associée.
    const extra = analyzeMessageWithEntities(safeContext);
    result = mergeAnalysisEvidence(result, [
      calculateFinalScore(extra.regexResult, null, "message", "", extra.specializedScamTypes),
    ]);
  }
  const registry = type === "siret" || type === "rna";
  const truncated = context.length > 2000 || value.length + (safeContext ? safeContext.length + 2 : 0) > 8000;
  if (isOllamaSelected()) {
    result = mergeAnalysisEvidence(result, [calculateFinalScore(regexResult, null, type, value, specializedScamTypes)]);
  }
  // Un avis plafonné ou peu fiable ne doit pas produire un verdict rassurant.
  const verified = aiResult?.source === "ollama";
  if (!registry && (!verified || truncated || result.risk === "uncertain" || aiResult.score >= 29)) {
    result = incompleteAnalysis(result);
  }

  return {
    ...result,
    reviewMethod: verified ? "ollama" : aiResult ? "fallback" : "local",
    contextFields: request.contextFields,
    // Keep corroborating evidence separate from the score, including for uncertain results.
    ...(aiResult?.clefSolicitation === true ? { clefSolicitation: true as const } : {}),
  };
}

async function runAI(value: string, context: string | undefined, includeClef: boolean) {
  if (!isAIConfigured()) return null;

  try {
    const aiInput = context ? `${value}\n\n${context}` : value;
    // La réponse peut reprendre des extraits de l’entrée personnelle, même sans OCR.
    return await analyzeWithAI(aiInput.substring(0, 8000), { includeClef: includeClef && aiInput.length <= 8000 });
  } catch {
    console.error("[analyze] AI_ANALYSIS_FAILED");
    return null;
  }
}

/**
 * Confronte les URLs en jeu aux sources externes (Safe Browsing, âge du domaine,
 * destination réelle d'un raccourcisseur).
 *
 * Pour un message, on n'enrichit que la première URL trouvée : chaque
 * enrichissement coûte plusieurs appels réseau, et c'est presque toujours le
 * lien principal qui porte l'arnaque.
 */
async function runThreatIntel(
  value: string,
  type: AnalyzableType,
): Promise<ThreatIntelResult | null> {
  if (!isThreatIntelEnabled()) return null;

  const target =
    type === "url"
      ? value
      : (type === "message" || type === "text")
        ? extractEntities(value, 1).urls[0]
        : undefined;

  if (target === undefined) return null;

  try {
    return await enrichURL(target);
  } catch {
    console.error("[analyze] THREAT_INTELLIGENCE_UNAVAILABLE");
    return null;
  }
}

/** Reporte les constats externes dans le résultat regex transmis au scoring. */
function applyThreatIntel(
  regexResult: ReturnType<typeof analyzeWithRegex>,
  intel: ThreatIntelResult | null,
): ReturnType<typeof analyzeWithRegex> {
  if (intel === null || intel.scoreDelta === 0) return regexResult;

  return {
    ...regexResult,
    score: Math.min(100, regexResult.score + intel.scoreDelta),
    triggers: [
      ...regexResult.triggers,
      ...intel.findings.map((description) => ({
        type: "threat-intel",
        pattern: "external-source",
        match: "",
        // Ces constats viennent de sources factuelles, pas d'heuristiques :
        // ils méritent le poids maximal dans le score structural.
        severity: "critical" as const,
        description,
      })),
    ],
    details: { ...regexResult.details, resolvedUrl: intel.resolvedUrl },
  };
}

// ─── Analyse rapide (sans IA) ─────────────────────────────────────────────────

export function analyzeQuick(value: string, type?: AnalyzableType): AnalysisResult {
  const detectedType = resolveType(value, type ?? detectType(value));
  let sanitized: string;
  try {
    sanitized = sanitize(value, detectedType);
  } catch {
    sanitized = value.trim().substring(0, 500);
  }
  if (isInBlacklist(sanitized)) return buildInstantResult(sanitized, detectedType);

  const { regexResult, specializedScamTypes } = runSpecializedAnalysis(
    sanitized, detectedType, undefined,
  );
  return incompleteAnalysis(calculateFinalScore(regexResult, null, detectedType, sanitized, specializedScamTypes));
}

// ─── Détection automatique du type ────────────────────────────────────────────

// Une correspondance partielle ferait perdre le corps d'un message qui débute
// par un lien ou une adresse. Le domaine nu doit aussi couvrir les sous-domaines.
const URL_DETECT_RE = /^(?:https?:\/\/\S+|(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?::\d+)?(?:[/?#]\S*)?)$/i;
// SIRET: exactement 14 chiffres (9 chiffres SIREN + 5 chiffres NIC)
// Le format complet est 14 chiffres, ou avec séparateurs entre chaque groupe
// On n'accepte pas 9 chiffres seuls car ce serait un SIREN, pas un SIRET
const SIRET_DETECT_RE = /^(?:\d{3}[.\s-]?){3}\d{5}$/;
// RNA (Répertoire National des Associations) : la lettre W suivie de 9 chiffres,
// avec ou sans l'espace qu'un utilisateur tape naturellement après le W.
const RNA_DETECT_RE = /^W\s?\d{9}$/i;

/** Caractères admissibles dans un numéro de téléphone écrit par un humain. */
const PHONE_SHAPE_RE = /^[+()\d\s.-]{4,25}$/;

/**
 * Un numéro est reconnu à sa FORME (rien que des chiffres et de la ponctuation
 * d'appel) et à son NOMBRE de chiffres, pas à un découpage en groupes.
 *
 * L'ancienne regex imposait au plus trois groupes de chiffres après l'indicatif.
 * `+33 6 12 34 56 78` en compte cinq : il n'était donc pas reconnu comme un
 * numéro et, faisant plus de trois « mots », finissait analysé comme un message.
 * La plage 4–15 chiffres couvre les numéros courts (3949) jusqu'à la longueur
 * maximale E.164.
 */
function looksLikePhone(value: string): boolean {
  if (!PHONE_SHAPE_RE.test(value)) return false;
  const digitCount = value.replaceAll(/\D/g, "").length;
  return digitCount >= 4 && digitCount <= 15;
}

export function detectType(value: string): AnalyzableType {
  const trimmed = value.trim();
  if (URL_DETECT_RE.test(trimmed))   return "url";
  if (isBareEmailAddress(trimmed)) return "email";
  if (SIRET_DETECT_RE.test(trimmed)) return "siret";
  if (RNA_DETECT_RE.test(trimmed))   return "rna";
  if (looksLikePhone(trimmed))       return "phone";
  if (trimmed.split(/\s+/).length > 3) return "message";
  return "text";
}

// ─── Réexports ────────────────────────────────────────────────────────────────

export type {
  AnalyzableType,
  RiskLevel,
  ScamType,
  AnalyzeRequest,
  AnalysisResult,
  RegexResult,
  RegexTrigger,
  AIResult,
  ListEntry,
  AnalysisHistory,
  AnalysisContextFields,
  CustomField,
  SanitizedString,
  ConversationAnalysis,
} from "./types";

export { analyzeWithRegex } from "./regex";
export { analyzeURL, isTrustedDomain, isKnownScamDomain, extractDomain } from "./url";
export type { URLAnalysisDetails } from "./url";
export { analyzeEmail, isDisposableEmail, isValidEmailFormat } from "./email";
export type { EmailAnalysisDetails } from "./email";
export { analyzeMessage, analyzeConversation, detectLanguage } from "./message";
export type { MessageAnalysisDetails } from "./message";
export { analyzePhone, isEmergencyNumber, isPremiumRateNumber, identifyCountry } from "./phone";
export type { PhoneAnalysisDetails } from "./phone";
export { analyzeWithAI, isAIConfigured, isAIVisionConfigured, analyzeImageWithAI, resetAICredentialState } from "./ai";
export { calculateFinalScore, getScamTypeDescription, getRecommendations, calculateConfidence } from "./scoring";
export { isInBlacklist, isInWhitelist } from "./static-lists";

export { extractEntities } from "./extract";
export type { ExtractedEntities } from "./extract";
export {
  enrichURL,
  checkSafeBrowsing,
  getDomainAgeDays,
  resolveRedirects,
  isThreatIntelEnabled,
} from "./threat-intel";
export type { ThreatIntelResult } from "./threat-intel";
export { skeleton, levenshtein, matchBrand } from "./homoglyph";
export type { BrandMatch } from "./homoglyph";

export { sanitize, sanitizeContext, isReDoSSafe, SanitizationError } from "./sanitize";
export { SCAM_TYPE_DESCRIPTIONS, RECOMMENDATIONS, scoreToRisk } from "./constants";
export {
  analyzeSiret,
  detectSiretType,
  isValidLuhn,
  verifyWithInsee,
  extractSiret,  // 14 chiffres seulement
  extractSiren,  // 9 chiffres seulement
  extractSiretOrSiren,  // Compatibilité - à déprécier
  containsSiret,  // 14 chiffres seulement
  containsSiren,  // 9 chiffres seulement
  containsSiretOrSiren,  // Compatibilité - à déprécier
  formatSiret,
  generateWarningMessage,
} from "./siret";
export type { SiretVerificationResult } from "./siret";
export {
  analyzeRna,
  isRna,
  extractRna,
  containsRna,
  formatRna,
  verifyRnaWithGov,
  generateRnaWarningMessage,
} from "./rna";
export type { RnaVerificationResult } from "./rna";
