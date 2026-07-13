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
import { analyzeWithAI, isAIConfigured } from "./ai";
import { calculateFinalScore, calculateConfidence } from "./scoring";
import { isInBlacklist, isInWhitelist } from "./database";
import { analyzeSiret } from "./siret";

// ─── Dispatch map des analyseurs spécialisés ──────────────────────────────────

type SpecializedResult = {
  regexResult: ReturnType<typeof analyzeWithRegex>;
  specializedScamTypes: ScamType[];
};

type SpecializedAnalyzer = (value: string, context?: string) => SpecializedResult;

const SPECIALIZED_ANALYZERS: Partial<Record<AnalyzableType, SpecializedAnalyzer>> = {
  url: (value) => {
    const r = analyzeURL(value);
    return { regexResult: r.regex, specializedScamTypes: [...r.scamTypes] };
  },
  email: (value) => {
    const r = analyzeEmail(value);
    return { regexResult: r.regex, specializedScamTypes: [...r.scamTypes] };
  },
  message: (value, context) => {
    const r = analyzeMessage(value, context);
    return { regexResult: r.regex, specializedScamTypes: [...r.scamTypes] };
  },
  text: (value, context) => {
    const r = analyzeMessage(value, context);
    return { regexResult: r.regex, specializedScamTypes: [...r.scamTypes] };
  },
  phone: (value) => {
    const r = analyzePhone(value);
    return { regexResult: r.regex, specializedScamTypes: [...r.scamTypes] };
  },
  siret: (value) => {
    const r = analyzeSiret(value);
    return { regexResult: r, specializedScamTypes: ["fake-delivery", "impersonation"] };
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

// ─── Domaines officiels ───────────────────────────────────────────────────────

const OFFICIAL_DOMAINS = ["biscuits-ia.com", "anti-pepins.biscuits-ia.com"] as const;

function isOfficialDomain(value: string): boolean {
  const lower = value.toLowerCase();
  return OFFICIAL_DOMAINS.some((d) => lower.includes(d));
}

// ─── Construction d'un résultat instantané (whitelist / blacklist) ────────────

function buildInstantResultData(
  value: string,
  listName: "whitelist" | "blacklist",
): Pick<AnalysisResult, "score" | "risk" | "triggers" | "scamTypes" | "recommendation" | "actions"> {
  if (listName === "whitelist") {
    if (isOfficialDomain(value)) {
      return {
        score: 0,
        risk: "safe",
        triggers: ["✅ Domaine officiel Biscuits IA — 100% fiable et sécurisé"],
        scamTypes: [],
        recommendation:
          "✅ DOMAINE OFFICIEL ANTI-PÉPINS CONFIRMÉ\n\n" +
          "🔒 Ce domaine (biscuits-ia.com / anti-pepins.biscuits-ia.com) est un domaine officiel de nos services anti-escroquerie. " +
          "Il a été vérifié et sécurisé par nos équipes. Vous pouvez l'utiliser en toute confiance.\n\n" +
          "🛡️ Nos outils sont conçus pour vous protéger contre toutes les formes d'escroquerie en ligne. " +
          "Impossible de se faire avoir avec nos systèmes de détection!\n\n" +
          "📊 Score d'arnaque: 0/100 (100% sûr)",
        actions: [
          "✅ Utilisez nos outils en toute confiance pour analyser tout contenu suspect",
          "🛡️ Partagez Anti-Pépins avec vos proches pour les protéger",
          "💬 Signalez-nous toute escroquerie que vous rencontrez via notre chat",
          "📚 Consultez nos guides et ressources pour apprendre à reconnaître les arnaques",
          "🔔 Activez les notifications pour recevoir des alertes sur les nouvelles escroqueries",
        ],
      };
    }
    return {
      score: 0,
      risk: "safe",
      triggers: ["✅ Liste blanche confirmée — Source vérifiée et de confiance"],
      scamTypes: [],
      recommendation:
        "✅ CONTENU OU DOMAINE DE CONFIANCE\n\n" +
        "🔍 Ce domaine ou ce contenu figure dans notre liste blanche d'organismes légitimes. " +
        "Il a été vérifié et validé par nos équipes comme étant authentique et sécurisé.\n\n" +
        "💡 Vous pouvez interagir avec ce contenu en toute sécurité, mais restez toujours vigilant " +
        "et signalez-nous tout comportement suspect.",
      actions:
        [
          "✅ Aucun risque détecté — interaction sécurisée",
          "🛡️ Continuez vos échanges en toute confiance",
          "💡 Restez vigilant aux changements de comportement",
          "📞 Signalez-nous toute activité suspecte via notre plateforme",
        ],
    };
  }

  return {
    score: 100,
    risk: "critical",
    triggers: ["🚨 Liste noire confirmée — Escroquerie connue et documentée"],
    scamTypes: ["unknown"],
    recommendation:
      "🚨🚨🚨 DANGER CRITIQUE — ESCROQUERIE CONFIRMÉE\n\n" +
      "⚠️ Ce contenu, domaine ou numéro de téléphone figure dans notre base de données d'escroqueries confirmées. " +
      "Des centaines de victimes ont déjà signalé cette arnaque.\n\n" +
      "💀 Il s'agit d'une escroquerie confirmée à 100%. " +
      "Toute interaction avec ce contenu comporte un risque élevé de vol de données, d'argent ou d'identité.\n\n" +
      "🛑 QUE FAIRE MAINTENANT:",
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
  listName: "whitelist" | "blacklist",
): AnalysisResult {
  const data = buildInstantResultData(value, listName);
  const analysisId = `${listName}_${Date.now().toString(36)}`;

  const result: AnalysisResult = {
    inputType: type,
    inputValue: value,
    ...data,
    regex: { score: data.score, triggers: [], details: { [listName]: true } },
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
  const { type, context } = request;

  const value = sanitize(request.value, type);
  const safeContext = sanitizeContext(context);

  if (!isReDoSSafe(value)) {
    throw new SanitizationError("Valeur contenant des répétitions pathologiques.", "value");
  }

  if (isInWhitelist(value)) return buildInstantResult(value, type, "whitelist");
  if (isInBlacklist(value)) return buildInstantResult(value, type, "blacklist");

  const { regexResult, specializedScamTypes } = runSpecializedAnalysis(value, type, safeContext);

  let aiResult = null;
  if (isAIConfigured()) {
    try {
    const aiInput = safeContext
      ? `${value}\n\n${safeContext}`
      : value;
    aiResult = await analyzeWithAI(aiInput.substring(0, 8000));
    } catch (err) {
      console.error("[analyze] Erreur analyse IA :", err);
    }
  }

  const result = calculateFinalScore(regexResult, aiResult, type, value, specializedScamTypes);
  const confidence = calculateConfidence(regexResult, aiResult);

  return {
    ...result,
    contextFields: request.contextFields,
    ai: aiResult ? { ...aiResult, confidence } : null,
  };
}

// ─── Analyse rapide (sans IA) ─────────────────────────────────────────────────

export function analyzeQuick(value: string, type?: AnalyzableType): AnalysisResult {
  const detectedType = type ?? detectType(value);
  let sanitized: string;
  try {
    sanitized = sanitize(value, detectedType);
  } catch {
    sanitized = value.trim().substring(0, 500);
  }
  const regexResult = analyzeWithRegex(sanitized, detectedType);
  return calculateFinalScore(regexResult, null, detectedType, sanitized);
}

// ─── Détection automatique du type ────────────────────────────────────────────

const URL_DETECT_RE   = /^https?:\/\/\S+|^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/;
const EMAIL_DETECT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_DETECT_RE = /^(?:\+?\d{1,3}[\s.-]?)?\d{2,4}[\s.-]?\d{2,4}[\s.-]?\d{2,4}$/;
// SIRET: exactement 14 chiffres (9 chiffres SIREN + 5 chiffres NIC)
// Le format complet est 14 chiffres, ou avec séparateurs entre chaque groupe
// On n'accepte pas 9 chiffres seuls car ce serait un SIREN, pas un SIRET
const SIRET_DETECT_RE = /^(\d{14}|\d[.\-\s]\d{13})$/;

export function detectType(value: string): AnalyzableType {
  const trimmed = value.trim();
  if (URL_DETECT_RE.test(trimmed))   return "url";
  if (EMAIL_DETECT_RE.test(trimmed)) return "email";
  if (SIRET_DETECT_RE.test(trimmed)) return "siret";
  if (PHONE_DETECT_RE.test(trimmed)) return "phone";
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
export { analyzeWithAI, isAIConfigured, clearAICache, getAICacheStats, analyzeImageWithAI } from "./ai";
export { calculateFinalScore, getScamTypeDescription, getRecommendations, calculateConfidence } from "./scoring";
export {
  isInBlacklist,
  isInWhitelist,
  addToBlacklist,
  removeFromBlacklist,
  addToWhitelist,
  removeFromWhitelist,
  getBlacklist,
  getWhitelist,
  addToHistory,
  getHistory,
  getHistoryEntry,
  getHistoryById,
  markAsReported,
  clearHistory,
  addReportedScam,
  getReportedScams,
  getDatabaseStats,
  exportDatabase,
  importDatabase,
  resetDatabase,
  loadListsFromSupabase,
  resetLoadFlag,
} from "./database";
export type { ReportedScam } from "./database";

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