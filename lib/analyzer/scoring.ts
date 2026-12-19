import { effectiveOllamaAssessment } from "./verification-harness";
/**
 * @file src/lib/analyzer/scoring.ts
 *
 * Fusion intelligente des scores regex + IA pour produire un verdict final.
 *
 * Stratégie de scoring (v2) :
 * ─────────────────────────────────────────────────────────────────────────────
 *  1. L'IA est le signal principal. Quand elle est confiante (≥ 70 %),
 *     son verdict est quasi-définitif et les regex ne servent qu'à enrichir
 *     les détails (triggers, types d'Escroquerie).
 *
 *  2. Quand l'IA est incertaine (confiance 30–69 %), les regex entrent en jeu
 *     comme renfort : leur score peut faire monter ou descendre le verdict final.
 *
 *  3. Quand l'IA est absente ou très peu confiante (< 30 %), les regex prennent
 *     le relais seuls, avec le score structural comme correcteur de diversité.
 *
 *  4. Des bonus contextuels sont appliqués pour certains signaux forts
 *     (homoglyphes, menace explicite, usurpation d'identité confirmée…).
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Conformité SonarCloud :
 *  - TypeGuards stricts, zéro `as` non vérifié
 *  - Complexité cyclomatique ≤ 10 par fonction
 *  - Immutabilité via `as const` et `ReadonlyArray`
 *  - Zéro `any` implicite
 */

import type {
  RiskLevel,
  ScamType,
  RegexResult,
  AIResult,
  AnalysisResult,
  AnalyzableType,
} from "./types";
import {
  scoreToRisk,
  SCAM_TYPE_DESCRIPTIONS,
  RECOMMENDATIONS,
} from "./constants";

// ─── Seuils de confiance IA ───────────────────────────────────────────────────

/**
 * L'IA est considérée "confiante" au-dessus de ce seuil.
 * En-dessous, les regex renforcent ou corrigent son verdict.
 */
const AI_HIGH_CONFIDENCE_THRESHOLD = 70;

/**
 * En-dessous de ce seuil, l'IA est jugée trop incertaine pour guider seule.
 * On bascule en mode "regex principal".
 * Augmenté de 30 à 60 pour éliminer les analyses IA peu fiables (v4.1).
 */
const AI_LOW_CONFIDENCE_THRESHOLD = 60;

// ─── Poids de fusion ──────────────────────────────────────────────────────────

/**
 * Mode IA confiante (≥ 70 %) : l'IA domine, les regex affinent uniquement.
 */
const WEIGHTS_AI_HIGH = {
  ai:         0.75,
  regex:      0.15,
  structural: 0.10,
} as const;

/**
 * Mode IA incertaine (30–69 %) : équilibre IA / regex, structural comme arbitre.
 */
const WEIGHTS_AI_MID = {
  ai:         0.50,
  regex:      0.35,
  structural: 0.15,
} as const;

/**
 * Mode sans IA : poids du signal structural dans la combinaison « noisy-OR »
 * (voir `computeScoreNoAi`). Volontairement inférieur à 1 — la diversité des
 * déclencheurs est un indice de corroboration, pas une preuve autonome.
 */
const NO_AI_STRUCTURAL_WEIGHT = 0.5;

/**
 * En mode IA (mid ou high), le score regex+structural pur ("comme si l'IA
 * n'existait pas") est utilisé comme PLANCHER, amorti par ce facteur.
 *
 * Sans lui, une IA confiante mais erronée (score bas, confiance haute) peut
 * écraser un signal structural réel : en mode IA confiante, regex et
 * structural ne pèsent plus que 0,15 + 0,10 = 0,25 au total, donc un message
 * de phishing avec un déclencheur clair ("colis en attente de livraison…")
 * peut retomber sous le seuil "safe" simplement parce que l'IA, jugeant sur
 * un texte sans menace ni demande de paiement explicite, s'est trompée avec
 * assurance. Un faux négatif coûte plus cher ici qu'un faux positif — le
 * plancher ne peut qu'empêcher l'IA d'effacer complètement un signal
 * structural, jamais l'empêcher de le renforcer.
 */
const AI_OVERRIDE_FLOOR_DAMPING = 0.5;

/**
 * Déclencheurs qui rapportent un CONSTAT vérifiable, et non une interprétation.
 *
 * La distinction est la clé de la fusion IA/regex. « urgent » dans un message
 * est un indice ambigu : un vrai rappel de rendez-vous l'emploie aussi, et
 * l'IA — qui lit le contexte — a toute légitimité à le relativiser. En
 * revanche, « l'hôte du lien n'appartient pas à la marque invoquée » ou « cette
 * URL figure dans notre liste noire » sont des faits opposables. L'IA n'a
 * aucune information que nous n'ayons déjà, et se tromper lui arrive.
 *
 * Sans cette distinction, le plancher anti-écrasement s'appliquait
 * uniformément : une entité que notre propre modération a confirmée passait de
 * 100 à 50 — « suspect » — parce qu'un modèle avait jugé le texte anodin.
 *
 * Ne mettre ici que ce qui est constatable sans jugement. Un déclencheur
 * lexical qui s'y glisserait rendrait le système sourd à toute nuance.
 */
const FACTUAL_TRIGGERS = new Set([
  // Notre propre base, alimentée par des signalements vérifiés.
  "blacklisted-entity",
  // La marque invoquée et l'hôte du lien sont comparables mécaniquement.
  "brand-domain-mismatch",
  "brand-shortened-link",
  // Le nom de la marque est présent, ou absent, du nom de domaine.
  "brand-in-domain",
  // Caractères non latins dans un domaine : présents ou absents.
  "homoglyph",
  // `user:pass@hôte` est littéralement dans l'URL.
  "url-credentials",
  // L'hôte est une adresse IP, ou porte un paramètre d'exécution.
  "ip-url",
  "ip-port-url",
  "execution-param",
  // Sources externes factuelles : Safe Browsing, âge du domaine (RDAP).
  "threat-intel",
  // Arithmétique : la clé de Luhn tombe juste ou non.
  "invalid-siret-luhn",
]);

/** Vrai si l'analyse repose sur au moins un constat opposable. */
function hasFactualEvidence(regexResult: RegexResult): boolean {
  return regexResult.triggers.some((t) => FACTUAL_TRIGGERS.has(t.type));
}

// ─── Correspondances trigger → type d'Escroquerie ─────────────────────────────────

const TRIGGER_TO_SCAM: Readonly<Record<string, ScamType>> = {
  "domain-spoofing":          "phishing",
  "suspicious-keyword":       "phishing",
  "homoglyph":                "phishing",
  "url-credentials":          "phishing",
  "execution-param":          "phishing",
  "account-alert":            "phishing",
  "call-to-action":           "phishing",
  "email-spoofing":           "impersonation",
  "disposable-email":         "social-engineering",
  "fraud-keyword":            "social-engineering",
  "urgency":                  "social-engineering",
  "banking-payment":          "social-engineering",
  "threat":                   "social-engineering",
  "personal-info-request":    "social-engineering",
  "external-messaging":       "social-engineering",
  "siret-trust-manipulation": "social-engineering",
  "financial-promise":        "investment",
  "crypto-investment":        "crypto-scam",
  "delivery-scam":            "fake-delivery",
  "romance-scam":             "romance",
  "suspicious-international": "romance",
  "tech-support":             "tech-support",
  "brouteur":                 "brouteur",
  "premium-rate":             "scam-call",
  "invalid-siret-luhn":       "impersonation",
  "siret-legitimacy-claim":   "impersonation",
  "shortened-url":            "phishing",
  "ip-url":                   "phishing",
  "encoded-redirect":        "phishing",
  "admin-path":               "phishing",
  "long-email-local":         "social-engineering",
  "short-tld-email":          "social-engineering",
  "excessive-subdomains":     "social-engineering",
  "crypto-giveaway":          "crypto-scam",
  "crypto-staking-scam":      "crypto-scam",
  "nft-scam":                 "crypto-scam",
  "social-verification-scam": "phishing",
  "influencer-scam":          "social-engineering",
  "gaming-scam":              "social-engineering",
  "game-cheat-scam":          "social-engineering",
  "medicine-scam":            "social-engineering",
  "weightloss-scam":          "social-engineering",
  "government-grant-scam":    "impersonation",
  "tax-refund-scam":           "impersonation",
  "brand-domain-mismatch":    "phishing",
  "brand-shortened-link":     "phishing",
  "brand-in-domain":          "phishing",
  "health-sender-link-mismatch": "impersonation",
  "health-portal-lookalike":     "impersonation",
  "brand-sender-prize-mismatch": "impersonation",
  "conflicting-brands":       "impersonation",
  "blacklisted-entity":       "phishing",
  "employment-scam":          "social-engineering",
  "fake-bank-advisor":        "impersonation",
  "suspicious-embedded-url":  "phishing",
} as const;

/**
 * Triggers qui valent un bonus de score contextuel,
 * car ils signalent à eux seuls un risque élevé très fiable.
 */
const HIGH_CONFIDENCE_TRIGGERS = new Set([
  "homoglyph",
  "threat",
  "invalid-siret-luhn",
  "email-spoofing",
  "url-credentials",
  // Une marque invoquée dont le lien ne lui appartient pas est un constat
  // vérifiable, pas une heuristique lexicale : une vraie notification DHL
  // renvoie chez DHL.
  "brand-domain-mismatch",
  "brand-shortened-link",
]);

/** Bonus de score par trigger "haute confiance" (plafonné à 1 occurrence) */
const HIGH_CONFIDENCE_BONUS = 15;

/** Bonus de score structural selon la sévérité maximale détectée */
const SEVERITY_STRUCT_BONUS: Readonly<
  Record<RegexResult["triggers"][number]["severity"], number>
> = {
  critical: 25,
  high:     15,
  medium:    7,
  low:       0,
} as const;

/** Ordre de sévérité pour la comparaison */
const SEVERITY_ORDER: Readonly<
  Record<RegexResult["triggers"][number]["severity"], number>
> = {
  low:      1,
  medium:   2,
  high:     3,
  critical: 4,
} as const;

// ─── Calcul du score structural ───────────────────────────────────────────────

function getMaxSeverity(
  triggers: RegexResult["triggers"],
): RegexResult["triggers"][number]["severity"] {
  return triggers.reduce<RegexResult["triggers"][number]["severity"]>(
    (best, t) =>
      SEVERITY_ORDER[t.severity] > SEVERITY_ORDER[best] ? t.severity : best,
    "low",
  );
}

/**
 * Calcule un score structural basé sur :
 * - la diversité des types de triggers (indicateur de richesse du signal)
 * - la sévérité maximale détectée
 * - un bonus pour les triggers "haute confiance" indépendants
 */
function computeStructuralScore(regexResult: RegexResult): number {
  const { triggers } = regexResult;
  if (triggers.length === 0) return 0;

  const uniqueTypes   = new Set(triggers.map((t) => t.type)).size;
  const maxSeverity   = getMaxSeverity(triggers);

  // Bonus pour les triggers à forte valeur probante (un seul suffit)
  const hasHighConfTrigger = triggers.some((t) => HIGH_CONFIDENCE_TRIGGERS.has(t.type));
  const bonus = hasHighConfTrigger ? HIGH_CONFIDENCE_BONUS : 0;

  const score = uniqueTypes * 6 + SEVERITY_STRUCT_BONUS[maxSeverity] + bonus;
  return Math.min(100, score);
}

// ─── Calcul du score final selon le mode ─────────────────────────────────────

/**
 * Mode IA confiante : l'IA domine.
 * Les regex gonflent légèrement le score si elles détectent aussi un problème,
 * mais ne peuvent pas contredire un verdict IA très sûr.
 */
function computeScoreAiHigh(
  regexScore: number,
  aiResult: AIResult,
  structuralScore: number,
): number {
  // Facteur de confiance réelle (ex : 85 % → 0,85)
  const cf = aiResult.confidence / 100;

  return (
    aiResult.score  * WEIGHTS_AI_HIGH.ai         * cf +
    aiResult.score  * WEIGHTS_AI_HIGH.ai         * (1 - cf) * 0.5 + // résidu IA même si peu sûr
    regexScore      * WEIGHTS_AI_HIGH.regex      +
    structuralScore * WEIGHTS_AI_HIGH.structural
  );
}

/**
 * Mode IA incertaine : l'IA et les regex collaborent.
 * Le score IA est pondéré par la confiance réelle.
 */
function computeScoreAiMid(
  regexScore: number,
  aiResult: AIResult,
  structuralScore: number,
): number {
  const cf                 = aiResult.confidence / 100;
  const effectiveAiWeight  = WEIGHTS_AI_MID.ai * cf;
  // Le poids regex récupère la fraction "manquante" de l'IA
  const effectiveRxWeight  = WEIGHTS_AI_MID.regex + (WEIGHTS_AI_MID.ai - effectiveAiWeight);

  return (
    aiResult.score  * effectiveAiWeight          +
    regexScore      * effectiveRxWeight          +
    structuralScore * WEIGHTS_AI_MID.structural
  );
}

/**
 * Mode sans IA : combinaison « noisy-OR » du score regex et du score structural.
 *
 *   combiné = 1 − (1 − p_regex) · (1 − p_structural · w)
 *
 * Une moyenne pondérée serait ici le mauvais outil. `regexScore` porte désormais
 * le score complet de l'analyseur spécialisé (URL, message, téléphone…) : le
 * pondérer à 0,65 rabotait mécaniquement tout signal fort — un raccourcisseur
 * d'URL évalué à 40 ressortait à 26, sous le seuil d'alerte, alors même qu'aucun
 * signal contradictoire n'avait été observé.
 *
 * Le noisy-OR traite les deux scores comme des indices *indépendants* de la même
 * hypothèse (« c'est une arnaque ») : chacun ne peut que renforcer la
 * conclusion, jamais l'affaiblir, et le résultat sature naturellement vers 100
 * sans jamais le dépasser. C'est le comportement qu'on veut d'un détecteur :
 * l'absence de preuve structurelle n'est pas une preuve d'innocence.
 */
function computeScoreNoAi(
  regexScore: number,
  structuralScore: number,
): number {
  const pRegex = Math.max(0, Math.min(1, regexScore / 100));
  const pStructural =
    Math.max(0, Math.min(1, structuralScore / 100)) * NO_AI_STRUCTURAL_WEIGHT;

  return (1 - (1 - pRegex) * (1 - pStructural)) * 100;
}

/**
 * Sélectionne le mode de calcul selon la disponibilité et la confiance de l'IA,
 * puis calcule le score brut.
 */
function computeRawScore(
  regexScore: number,
  aiResult: AIResult | null,
  structuralScore: number,
  factual: boolean,
): number {
  // Le repli heuristique (`source: "heuristic"`) cherche les mêmes mots-clés que
  // les regex, sur le même texte : ce n'est pas un signal indépendant. Le
  // traiter comme un verdict IA reviendrait à compter deux fois le même indice.
  const isRealAi = aiResult !== null && aiResult.source !== "heuristic";

  if (!isRealAi || aiResult.confidence < AI_LOW_CONFIDENCE_THRESHOLD) {
    return computeScoreNoAi(regexScore, structuralScore);
  }

  const blended =
    aiResult.confidence >= AI_HIGH_CONFIDENCE_THRESHOLD
      ? computeScoreAiHigh(regexScore, aiResult, structuralScore)
      // Zone intermédiaire : 30–69 %
      : computeScoreAiMid(regexScore, aiResult, structuralScore);

  // Sur un constat opposable, le plancher n'est pas amorti : l'IA peut aggraver
  // le verdict, jamais le descendre sous ce que l'observation établit. Sur un
  // simple indice lexical, elle garde la main pour nuancer.
  const damping = factual ? 1 : AI_OVERRIDE_FLOOR_DAMPING;
  const floor = computeScoreNoAi(regexScore, structuralScore) * damping;
  return Math.max(blended, floor);
}

// ─── Fusion des types d'Escroquerie ───────────────────────────────────────────────

function mergeScamTypes(
  triggers: RegexResult["triggers"],
  aiResult: AIResult | null,
  extra: readonly ScamType[],
): ScamType[] {
  const set = new Set<ScamType>(extra);

  for (const trigger of triggers) {
    const mapped = TRIGGER_TO_SCAM[trigger.type];
    if (mapped !== undefined) {
      set.add(mapped);
    }
  }

  if (aiResult?.type !== undefined && aiResult.type !== "unknown") {
    set.add(aiResult.type);
  }

  return Array.from(set);
}

// ─── Construction de la liste de triggers textuels ───────────────────────────

/**
 * Avertissement affiché quand IA et regex sont fortement discordants.
 * Désactivé quand l'IA est très confiante (elle prend le dessus).
 */
function buildDisagreementWarning(
  regexScore: number,
  aiResult: AIResult,
): string | null {
  // Si l'IA est confiante, pas besoin d'avertir : son verdict est fiable
  if (aiResult.confidence >= AI_HIGH_CONFIDENCE_THRESHOLD) return null;

  const gap = Math.abs(regexScore - aiResult.score);
  if (gap < 35) return null;

  const higher = regexScore > aiResult.score ? "regex" : "IA";
  const lower  = higher === "regex" ? "IA" : "regex";

  return (
    `⚠️ Signaux contradictoires : ${higher} détecte un risque élevé mais ${lower} non ` +
    `— vérification manuelle recommandée`
  );
}

function buildTriggersList(
  regexTriggers: RegexResult["triggers"],
  aiResult: AIResult | null,
  regexScore: number,
): string[] {
  const list: string[] = regexTriggers.map(
    (t) => `${t.type} [${t.severity}]: ${t.description}`,
  );

  for (const indicator of aiResult?.indicators ?? []) {
    list.push(`ia: ${indicator}`);
  }

  if (aiResult !== null) {
    const warning = buildDisagreementWarning(regexScore, aiResult);
    if (warning !== null) {
      list.push(warning);
    }
  }

  return list;
}

// ─── Masquage des données sensibles ──────────────────────────────────────────

function maskPhone(value: string): string {
  const digits = value.replaceAll(/\D/g, "");
  if (digits.length <= 4) return value;
  return "*".repeat(digits.length - 4) + digits.slice(-4);
}

function maskEmail(value: string): string {
  const [local, domain] = value.split("@");
  if (local === undefined || domain === undefined || local.length <= 3) {
    return value;
  }
  return `${local[0]}${"*".repeat(local.length - 2)}${local.slice(-1)}@${domain}`;
}

function maskUrl(value: string): string {
  try {
    const url = new URL(value.startsWith("http") ? value : `https://${value}`);
    url.search = "";
    url.hash   = "";
    return url.toString();
  } catch {
    return value;
  }
}

function maskSiret(value: string): string {
  const cleaned = value.replaceAll(/\D/g, "");
  if (cleaned.length < 9) return value;
  return "*".repeat(cleaned.length - 4) + cleaned.slice(-4);
}

function maskRna(value: string): string {
  const cleaned = value.trim().toUpperCase();
  if (cleaned.length < 9) return value;
  const digits = cleaned.slice(1);
  return `W${"*".repeat(Math.max(0, digits.length - 4))}${digits.slice(-4)}`;
}

function maskSensitiveData(value: string, type: AnalyzableType): string {
  switch (type) {
    case "phone":  return maskPhone(value);
    case "email":  return maskEmail(value);
    case "url":    return maskUrl(value);
    case "siret":  return maskSiret(value);
    case "rna":    return maskRna(value);
    default:       return value;
  }
}

// ─── Identifiant d'analyse ────────────────────────────────────────────────────

function generateAnalysisId(): string {
  return `analysis_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .substring(2, 8)}`;
}

// ─── Verdict IA ───────────────────────────────────────────────────────────────

/**
 * Construit l'avis explicite de l'IA (champ `aiVerdict`).
 *
 * Seuil abaissé à 20 (vs 30 précédemment) pour que l'IA s'exprime
 * même quand son score est modéré, offrant plus de transparence.
 * 
 * v4.2: Verdicts plus clairs et explications plus détaillées.
 */
function buildAiVerdict(
  aiResult: AIResult | null,
): AnalysisResult["aiVerdict"] {
  if (aiResult === null) return undefined;

  // Le repli heuristique n'est pas une IA : l'annoncer comme « Verdict IA »
  // trompe l'utilisateur sur la nature — et donc sur la fiabilité — de l'analyse
  // qu'il lit.
  if (aiResult.source === "heuristic" || (aiResult.source === "ollama" && aiResult.score < 30)) return undefined;

  if (aiResult.type !== "unknown" && aiResult.score >= 20) {
    const scamDesc = SCAM_TYPE_DESCRIPTIONS[aiResult.type] ?? "type inconnu";
    return {
      isScam:     true,
      scamType:   aiResult.type,
      confidence: aiResult.confidence,
      text:
        "Avis IA : des indices méritent une vérification. " +
        `Type détecté: ${aiResult.type.toUpperCase()}. ` +
        `${scamDesc.substring(0, 150)}...`,
    } satisfies AnalysisResult["aiVerdict"];
  }

  if (aiResult.type === "unknown" && aiResult.score < 20) {
    return {
      isScam:     false,
      scamType:   "unknown",
      confidence: aiResult.confidence,
      text:
        "Avis IA : aucun indice supplémentaire. Ce n’est pas une garantie. " +
        `Vérifiez toute demande d’argent par un autre moyen.`,
    } satisfies AnalysisResult["aiVerdict"];
  }

  // Zone grise : l'IA est indécise, on renvoie undefined pour laisser
  // le score regex trancher — le frontend affichera "Analyse IA en cours…"
  return undefined;
}

// ─── Fonction principale ──────────────────────────────────────────────────────

/**
 * Calcule le score final et produit le résultat complet de l'analyse.
 *
 * Ordre de priorité :
 *  1. IA confiante (≥ 70 %)  → verdict IA quasi-définitif, regex en complément
 *  2. IA incertaine (30–69 %) → IA et regex en équilibre
 *  3. IA absente / (< 30 %)  → regex + structural
 *
 * @param regexResult    Résultat de l'analyse regex (obligatoire)
 * @param aiResult       Résultat IA, ou null si non disponible
 * @param inputType      Type de contenu analysé
 * @param inputValue     Valeur brute (sera masquée selon le type)
 * @param extraScamTypes Types d'Escroquerie issus d'analyses spécialisées
 */
export function calculateFinalScore(
  regexResult: RegexResult,
  aiResult: AIResult | null,
  inputType: AnalyzableType,
  inputValue: string,
  extraScamTypes: readonly ScamType[] = [],
): AnalysisResult {
  const structuralScore = computeStructuralScore(regexResult);

  // 🔴 BOOST CONTEXTUEL : Messages et textes = +30% poids (meilleur contexte = plus fiable)
  let regexScoreAdjusted = regexResult.score;
  if (inputType === "message" || inputType === "text") {
    regexScoreAdjusted = Math.min(100, regexResult.score * 1.3);
  }

  const factual = hasFactualEvidence(regexResult);
  const assessment = aiResult?.source === "ollama" ? effectiveOllamaAssessment(aiResult) : aiResult;
  const rawScore = assessment?.source === "ollama"
    ? Math.max(computeRawScore(regexScoreAdjusted, null, structuralScore, factual), assessment.score)
    : computeRawScore(regexScoreAdjusted, assessment, structuralScore, factual);
  // A concrete sensitive-action cue warrants a warning even with a reassuring model.
  const sensitiveAction = regexResult.triggers.some(({ type }) =>
    type === "secret-sharing-request" || type === "login-approval-request" || type === "prepaid-payment-request");
  const finalScore = Math.round(Math.max(sensitiveAction ? 30 : 0, Math.min(100, rawScore)));

  // Une analyse partielle ne peut rassurer ni effacer une alerte locale.
  const unreliable = aiResult && (
    aiResult.source === "heuristic" ||
    aiResult.confidence < AI_LOW_CONFIDENCE_THRESHOLD ||
    aiResult.risk !== scoreToRisk(aiResult.score)
  );
  const risk = unreliable && finalScore < 30 ? "uncertain" : scoreToRisk(finalScore);
  const advisory = assessment?.source === "ollama" && assessment.score < 30 ? null : assessment;
  const scamTypes = mergeScamTypes(regexResult.triggers, advisory, extraScamTypes);
  const triggers  = buildTriggersList(regexResult.triggers, advisory, regexResult.score);

  const { text: recommendation, actions } = RECOMMENDATIONS[risk];

  const aiVerdict = unreliable ? undefined : buildAiVerdict(advisory);

  return {
    inputType,
    inputValue: maskSensitiveData(inputValue, inputType),
    score:      finalScore,
    risk,
    regex:      regexResult,
    ai:         unreliable ? null : advisory,
    triggers,
    scamTypes,
    timestamp:  new Date().toISOString(),
    analysisId: generateAnalysisId(),
    cached:     false,
    recommendation,
    actions,
    aiVerdict,
  };
}

/** Conserve les alertes établies quand une vérification manque. */
export function incompleteAnalysis(result: AnalysisResult): AnalysisResult {
  if (result.score >= 30) return result;
  const { text, actions } = RECOMMENDATIONS.uncertain;
  return { ...result, risk: "uncertain", recommendation: text, actions, ai: null, aiVerdict: undefined };
}

// ─── Exports utilitaires ──────────────────────────────────────────────────────

export function getScamTypeDescription(type: ScamType): string {
  return SCAM_TYPE_DESCRIPTIONS[type] ?? "Type d'Escroquerie non documenté";
}

export function getRecommendations(
  risk: RiskLevel,
): { text: string; actions: readonly string[] } {
  return RECOMMENDATIONS[risk];
}

/**
 * Calcule un score de confiance global combinant les signaux regex et IA.
 *
 * v2 : l'IA contribue à 70 % de sa propre confiance (vs 50 % avant)
 * pour refléter sa priorité dans le scoring.
 */
export function calculateConfidence(
  regexResult: RegexResult,
  aiResult: AIResult | null,
): number {
  const fromRegex = Math.min(30, regexResult.triggers.length * 8);

  // Le repli heuristique n'ajoute pas de confiance : il n'apporte aucune
  // information que les regex n'aient déjà fournie.
  const fromAI =
    aiResult === null || aiResult.source === "heuristic"
      ? 10
      : aiResult.confidence * 0.7;

  return Math.min(100, Math.round(fromRegex + fromAI));
}
