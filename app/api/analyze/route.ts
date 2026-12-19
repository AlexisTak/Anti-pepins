/** Analyse à la demande : aucun stockage applicatif du contenu ou des résultats. */

// Même environnement d'exécution que les essais d'intégration Ollama.
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { scoreToRisk } from '@/lib/analyzer/constants';
import { readBoundedJson } from '@/lib/analyzer/read-bounded-json';
import { calculateFinalScore, incompleteAnalysis } from '@/lib/analyzer/scoring';
import { mergeAnalysisEvidence, analyzeEvidenceContext } from '@/lib/analyzer/evidence';
import { effectiveOllamaAssessment } from '@/lib/analyzer/verification-harness';
import {
  analyze,
  detectType,
  analyzeQuick,
  isAIConfigured,
  analyzeImageWithAI,
  SanitizationError,
} from '@/lib/analyzer';
import {
  verifyWithInsee,
  isValidLuhn,
  extractSiretOrSiren,
  formatSiret,
  generateWarningMessage,
} from '@/lib/analyzer/siret';
import { verifyRnaWithGov, extractRna } from '@/lib/analyzer/rna';
import type {
  AnalyzableType,
  AnalysisContextFields,
  AnalysisResult,
  ScamType,
} from '@/lib/analyzer';

import { createPublicAnalysisLimiter, getPublicAnalysisClient } from '@/lib/public-analysis-limit';

// ─── Constantes ───────────────────────────────────────────────────────────────

// ⚠️ 'image' doit exister dans l'union AnalyzableType (voir note en haut du fichier)
const VALID_TYPES = new Set<AnalyzableType>(['url', 'email', 'message', 'phone', 'text', 'siret', 'rna', 'image']);

// 2,5 Mo de fichier, encodage base64 et métadonnées JSON inclus.
const MAX_JSON_BYTES       = 4_000_000;
const MAX_ANALYZED_LINKS   = 10;
const MAX_VALUE_LENGTH     = 10_000;
const MAX_CONTEXT_LENGTH   = 5_000;
const MAX_FIELD_LENGTH     = 500;
const MAX_COMPANY_NAME_LEN = 200;

/** Clés allowlistées pour contextFields */
const ALLOWED_CONTEXT_KEYS = new Set<keyof AnalysisContextFields>([
  'senderName',
  'senderEmail',
  'recipientEmail',
  'senderPhone',
  'platform',
  'subject',
]);

/** Regex URL stricte pour emailLinks */
const URL_REGEX = /^https?:\/\/\S{1,2000}$/i;

const RETIRED_GET_ACTIONS = new Set(['history', 'reported', 'blacklist', 'whitelist', 'export', 'siret-alerts']);
const RETIRED_POST_ACTIONS = new Set(['report', 'manage-list', 'import']);
const RESPONSE_HEADERS = { 'Cache-Control': 'no-store' };
const acquirePublicAnalysis = createPublicAnalysisLimiter();

async function limitPublicAnalysis(request: NextRequest, run: () => Promise<NextResponse>): Promise<NextResponse> {
  const permit = acquirePublicAnalysis(await getPublicAnalysisClient(request.headers));
  if ('retryAfter' in permit) return NextResponse.json({ error: 'Trop de demandes. Réessayez dans un instant.' }, {
    status: 429,
    headers: { ...RESPONSE_HEADERS, 'Retry-After': String(permit.retryAfter) },
  });
  try { return await run(); } finally { permit.release(); }
}
const REGISTRY_DISABLED = 'La vérification du registre en ligne est désactivée.';

function canLookupPublicRegistry(): boolean {
  return process.env.ENABLE_REGISTRY_LOOKUPS === '1';
}

interface AnalyzeBody {
  readonly action?: 'analyze';
  readonly type?: AnalyzableType;
  readonly value: string;
  readonly context?: string;
  readonly quick?: boolean;
  readonly contextFields?: AnalysisContextFields;
  readonly emailLinks?: string[];
  readonly claimedCompanyName?: string;
  /** Data URL base64 de l'image à analyser (ex: "data:image/jpeg;base64,...") — requis si type === 'image' */
  readonly imageBase64?: string;
}

// ─── Type Guards exhaustifs ───────────────────────────────────────────────────

/** Vérifie qu'une valeur est un objet non-null non-array */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Vérifie qu'un string est un AnalyzableType valide */
function isAnalyzableType(value: unknown): value is AnalyzableType {
  return typeof value === 'string' && VALID_TYPES.has(value as AnalyzableType);
}

/** Vérifie qu'un corps est un AnalyzeBody (champ 'value' string requis) */
function isAnalyzeBody(body: unknown): body is AnalyzeBody {
  return isRecord(body) && typeof body['value'] === 'string';
}

// ─── Helpers de réponse ───────────────────────────────────────────────────────

function ok<T>(data: T, extra?: Record<string, unknown>): NextResponse {
  return NextResponse.json({ success: true, data, ...extra }, { headers: RESPONSE_HEADERS });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status, headers: RESPONSE_HEADERS });
}


// ─── Sanitisation des contextFields ──────────────────────────────────────────

/**
 * Filtre les contextFields côté serveur :
 *  - Seules les clés d'ALLOWED_CONTEXT_KEYS sont conservées
 *  - Chaque valeur est tronquée à MAX_FIELD_LENGTH
 *  - Les valeurs non-string sont ignorées
 */
function sanitizeContextFields(raw: unknown): AnalysisContextFields {
  if (!isRecord(raw)) return {};

  const entries: Array<[keyof AnalysisContextFields, string]> = [];

  for (const key of ALLOWED_CONTEXT_KEYS) {
    const value = raw[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      entries.push([key, value.slice(0, MAX_FIELD_LENGTH)]);
    }
  }

  return Object.fromEntries(entries) as AnalysisContextFields;
}

// ─── Utilitaires métier ───────────────────────────────────────────────────────

function extractLinksFromContext(context: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`[\]]+/g;
  return (context.match(urlRegex) ?? [])
    .map((link) => link.replace(/[.,;:!?)]+$/, ''))
    .filter((link) => link.length > 0);
}

async function analyzeContextLinks(links: string[]): Promise<AnalysisResult[]> {
  const settled = await Promise.allSettled(
    links.map((link) => analyze({ type: 'url', value: link })),
  );
  return settled
    .filter((r): r is PromiseFulfilledResult<AnalysisResult> => r.status === 'fulfilled')
    .map((r) => r.value);
}

interface LinkSummary {
  readonly url: string;
  readonly risk: string;
  readonly scamTypes: readonly string[];
  readonly recommendation: string;
}

function toLinkSummaries(results: AnalysisResult[]): LinkSummary[] {
  return results.map((r) => ({
    url:            r.inputValue,
    risk:           r.risk,
    scamTypes:      r.scamTypes,
    recommendation: r.recommendation,
  }));
}

function mergeWithSuspiciousLinks(
  result: AnalysisResult,
  suspiciousLinks: AnalysisResult[],
  allLinkResults: AnalysisResult[],
): AnalysisResult & { linkAnalysis: LinkSummary[] } {
  const merged = mergeAnalysisEvidence(result, allLinkResults);
  return {
    ...merged,
    triggers: [
      ...merged.triggers,
      ...suspiciousLinks.map((r) => `⚠️ Lien suspect détecté : ${r.inputValue}`),
    ],
    linkAnalysis: toLinkSummaries(allLinkResults),
  };
}

// ─── Enrichissement Image jointe (email/message + capture d'écran) ───────────

interface ImageSummary {
  readonly risk: string;
  readonly scamTypes: readonly string[];
  readonly extractedText: string;
  readonly score: number;
}

interface AttachedImageOutcome {
  readonly vision: Awaited<ReturnType<typeof analyzeImageWithAI>>;
  readonly text: AnalysisResult | null;
}

/**
 * Analyse une image JOINTE à un contenu principal (email, message…) — pas le
 * type 'image' à part entière, où l'image EST toute la demande et géré par
 * `handleImageAnalyze`. Ici l'image n'est qu'un enrichissement optionnel :
 * beaucoup d'Escroqueries se logent entièrement dans une pièce jointe ou une
 * capture (faux logo, faux formulaire) pour échapper à l'analyse du texte.
 *
 * Un échec vision est signalé au handler : il ne doit jamais devenir un
 * verdict rassurant obtenu en ignorant la capture fournie.
 */
async function analyzeAttachedImage(
  imageBase64: string,
): Promise<AttachedImageOutcome | null> {
  let vision: Awaited<ReturnType<typeof analyzeImageWithAI>>;
  try {
    vision = await analyzeImageWithAI(imageBase64);
  } catch {
    console.error('[analyze] ATTACHMENT_VISION_FAILED');
    return null;
  }

  const extractedText = vision.extractedText.trim();
  if (extractedText.length === 0) return { vision, text: null };

  try {
    // Réutilise le pipeline texte existant (regex/triggers/scamTypes) sur le
    // texte extrait par la vision, comme le fait `handleImageAnalyze`.
    const text = await analyze({ type: 'text', value: extractedText, skipAI: true });
    return { vision, text };
  } catch {
    // La réanalyse de l’OCR peut échouer indépendamment du verdict vision.
    console.error('[analyze] ATTACHMENT_TEXT_ANALYSIS_FAILED');
    return { vision, text: null };
  }
}

function mergeWithImage(
  result: AnalysisResult,
  outcome: AttachedImageOutcome,
): AnalysisResult & { imageAnalysis: ImageSummary } {
  const { text } = outcome;
  const vision = effectiveOllamaAssessment(outcome.vision);
  const imageScore = Math.max(vision.score, text?.score ?? 0);
  const incomplete = !vision.extractedText.trim() || !text || text.risk === "uncertain" || vision.confidence < 60;

  const visionAnalysis = calculateFinalScore(
    { score: 0, triggers: [], details: {} }, vision, 'image', '',
  );
  const merged = mergeAnalysisEvidence(result, [
    ...(text ? [text] : []),
    { ...visionAnalysis, score: vision.score, risk: incomplete && imageScore < 30 ? "uncertain" : scoreToRisk(vision.score) },
  ]);
  return {
    ...merged,
    triggers: imageScore >= 30
      ? [...merged.triggers, `⚠️ Image jointe suspecte (score ${imageScore}/100)`]
      : merged.triggers,
    imageAnalysis: {
      risk:          incomplete && imageScore < 30 ? "uncertain" : scoreToRisk(imageScore),
      scamTypes:     [...new Set([...(vision.score >= 30 && vision.type !== "unknown" ? [vision.type] : []), ...(text?.scamTypes ?? [])])],
      extractedText: vision.extractedText.slice(0, 500),
      score:         imageScore,
    },
  };
}

// ─── Enrichissement SIRET ─────────────────────────────────────────────────────

export async function enrichSiretResult(
  result: AnalysisResult,
  rawValue: string,
  claimedCompanyName?: string,
): Promise<AnalysisResult> {
  const extracted = extractSiretOrSiren(rawValue);
  if (extracted === null) return incompleteAnalysis(result);
  if (!isValidLuhn(extracted)) return incompleteAnalysis(result);

  if (!canLookupPublicRegistry()) return buildInseeErrorResult(result, REGISTRY_DISABLED);
  const inseeResult = await verifyWithInsee(extracted, claimedCompanyName);

  if (inseeResult.error !== undefined) return buildInseeErrorResult(result, inseeResult.error);
  if (!inseeResult.exists)             return buildInseeNotFoundResult(result, extracted);
  if (!inseeResult.isActive)           return buildInseeInactiveResult(result, inseeResult, extracted);

  return buildInseeActiveResult(result, inseeResult);
}

function buildInseeErrorResult(result: AnalysisResult, errorMsg: string): AnalysisResult {
  return {
    ...incompleteAnalysis(result),
    triggers: [
      ...result.triggers,
      `⚠️ Vérification INSEE impossible (${errorMsg}) — résultat non définitif`,
    ],
    regex: {
      ...result.regex,
      details: { ...result.regex.details, inseeChecked: false, inseeError: errorMsg },
    },
  };
}

function buildInseeNotFoundResult(result: AnalysisResult, extracted: string): AnalysisResult {
  const updatedScamTypes: ScamType[] = [
    ...new Set([...result.scamTypes, 'impersonation' as ScamType]),
  ];
  return {
    ...result,
    score:          Math.max(result.score, 75),
    risk:           'dangerous',
    recommendation: "Ce numéro SIRET/SIREN n'existe pas dans le registre officiel. Ne faites aucun paiement et ne communiquez aucune information personnelle.",
    actions: [
      'Ne payez rien et ne transmettez aucun document',
      "Signalez l'Escroquerie sur signal-Escroqueries.com",
      'Vérifiez sur annuaire-entreprises.data.gouv.fr',
      'Contactez la DGCCRF si vous avez déjà payé',
    ],
    scamTypes: updatedScamTypes,
    triggers: [
      ...result.triggers,
      `🚨 ${extracted} est introuvable dans le registre SIRENE — faux numéro très probable`,
    ],
    regex: {
      ...result.regex,
      details: { ...result.regex.details, inseeChecked: true, inseeExists: false, inseeActive: false },
    },
  };
}

function buildInseeInactiveResult(
  result: AnalysisResult,
  inseeResult: Awaited<ReturnType<typeof verifyWithInsee>>,
  extracted: string,
): AnalysisResult {
  const updatedScamTypes: ScamType[] = [
    ...new Set([...result.scamTypes, 'impersonation' as ScamType]),
  ];
  const companyLabel  = inseeResult.companyName ?? extracted;
  const adjustedRisk: AnalysisResult['risk'] = result.score < 50 ? 'suspicious' : result.risk;

  return {
    ...result,
    score:          Math.max(result.score, 50),
    risk:           adjustedRisk,
    recommendation: 'Cette entreprise est inactive (fermée ou radiée du registre). Un escroc pourrait utiliser ce numéro pour paraître légitime.',
    actions: [
      "Vérifiez l'identité réelle de votre interlocuteur",
      'Consultez annuaire-entreprises.data.gouv.fr pour les détails',
      "Ne payez pas avant confirmation de l'existence réelle de l'entreprise",
    ],
    scamTypes: updatedScamTypes,
    triggers: [
      ...result.triggers,
      `⚠️ ${companyLabel} est enregistrée mais INACTIVE dans le registre`,
    ],
    regex: {
      ...result.regex,
      details: {
        ...result.regex.details,
        inseeChecked:    true,
        inseeExists:     true,
        inseeActive:     false,
        companyName:     inseeResult.companyName,
        companyAddress:  inseeResult.companyAddress,
        creationDate:    inseeResult.creationDate,
        legalForm:       inseeResult.legalForm,
      },
    },
  };
}

function buildInseeActiveResult(
  result: AnalysisResult,
  inseeResult: Awaited<ReturnType<typeof verifyWithInsee>>,
): AnalysisResult {
  const companyLabel    = inseeResult.companyName ?? 'inconnue';
  const nameMatch       = inseeResult.nameMatch;
  const hasMismatch     = nameMatch?.level === 'mismatch';
  const hasPartialMatch = nameMatch?.level === 'partial';

  const adjustedScore =
    hasMismatch      ? Math.max(result.score, 70) :
    hasPartialMatch  ? Math.max(result.score, 40) :
    result.score;

  const adjustedRisk: AnalysisResult['risk'] =
    hasMismatch                               ? 'dangerous' :
    hasPartialMatch && result.score < 40      ? 'suspicious' :
    result.risk;

  const adjustedScamTypes: ScamType[] = hasMismatch
    ? [...new Set([...result.scamTypes, 'impersonation' as ScamType])] as ScamType[]
    : [...result.scamTypes];

  const baseRecommendation =
    result.risk === 'safe' && !hasMismatch && !hasPartialMatch
      ? `Numéro valide — entreprise "${companyLabel}" active dans le registre SIRENE.`
      : result.recommendation;

  const nameTrigger =
    nameMatch !== undefined && nameMatch.level !== 'unchecked'
      ? [nameMatch.message]
      : [];

  return {
    ...result,
    score:          adjustedScore,
    risk:           adjustedRisk,
    scamTypes:      adjustedScamTypes,
    recommendation: hasMismatch
      ? `Le nom d'entreprise fourni ne correspond pas au registre SIRENE. Ce numéro SIRET pourrait être utilisé pour usurper l'identité de "${companyLabel}". Ne faites aucun paiement et vérifiez l'identité de votre interlocuteur.`
      : baseRecommendation,
    actions: hasMismatch
      ? [
          `Vérifiez le vrai nom de l'entreprise sur annuaire-entreprises.data.gouv.fr`,
          'Ne payez rien et ne communiquez aucune information personnelle',
          'Signalez cette Escroquerie sur signal-Escroqueries.com',
          'Contactez la DGCCRF si vous avez déjà payé',
        ]
      : result.actions,
    triggers: [...result.triggers, ...nameTrigger],
    regex: {
      ...result.regex,
      details: {
        ...result.regex.details,
        inseeChecked:   true,
        inseeExists:    true,
        inseeActive:    true,
        companyName:    inseeResult.companyName,
        companyAddress: inseeResult.companyAddress,
        creationDate:   inseeResult.creationDate,
        legalForm:      inseeResult.legalForm,
        nameMatch:      nameMatch ?? null,
      },
    },
  };
}

// ─── Enrichissement RNA ───────────────────────────────────────────────────────

export async function enrichRnaResult(
  result: AnalysisResult,
  rawValue: string,
  claimedAssociationName?: string,
): Promise<AnalysisResult> {
  const extracted = extractRna(rawValue);
  if (extracted === null) return incompleteAnalysis(result);

  if (!canLookupPublicRegistry()) return buildRnaErrorResult(result, REGISTRY_DISABLED);
  const govResult = await verifyRnaWithGov(extracted, claimedAssociationName);

  if (govResult.error !== undefined) return buildRnaErrorResult(result, govResult.error);
  if (!govResult.exists)             return buildRnaNotFoundResult(result, extracted);
  if (!govResult.isActive)           return buildRnaInactiveResult(result, govResult);

  return buildRnaActiveResult(result, govResult);
}

function buildRnaErrorResult(result: AnalysisResult, errorMsg: string): AnalysisResult {
  return {
    ...incompleteAnalysis(result),
    triggers: [
      ...result.triggers,
      `⚠️ Vérification RNA impossible (${errorMsg}) — résultat non définitif`,
    ],
    regex: {
      ...result.regex,
      details: { ...result.regex.details, govChecked: false, govError: errorMsg },
    },
  };
}

function buildRnaNotFoundResult(result: AnalysisResult, extracted: string): AnalysisResult {
  const updatedScamTypes: ScamType[] = [
    ...new Set([...result.scamTypes, 'impersonation' as ScamType]),
  ];
  return {
    ...result,
    score:          Math.max(result.score, 75),
    risk:           'dangerous',
    recommendation: "Ce numéro RNA n'existe pas dans le Répertoire National des Associations. Ne faites aucun don ni paiement et ne communiquez aucune information personnelle.",
    actions: [
      'Ne payez rien et ne transmettez aucun document',
      "Signalez l'Escroquerie sur signal-Escroqueries.com",
      'Vérifiez sur annuaire-entreprises.data.gouv.fr',
      'Contactez la DGCCRF si vous avez déjà payé',
    ],
    scamTypes: updatedScamTypes,
    triggers: [
      ...result.triggers,
      `🚨 ${extracted} est introuvable dans le Répertoire National des Associations — faux numéro très probable`,
    ],
    regex: {
      ...result.regex,
      details: { ...result.regex.details, govChecked: true, govExists: false, govActive: false },
    },
  };
}

function buildRnaInactiveResult(
  result: AnalysisResult,
  govResult: Awaited<ReturnType<typeof verifyRnaWithGov>>,
): AnalysisResult {
  const updatedScamTypes: ScamType[] = [
    ...new Set([...result.scamTypes, 'impersonation' as ScamType]),
  ];
  const associationLabel = govResult.associationName ?? govResult.rna ?? '';
  const adjustedRisk: AnalysisResult['risk'] = result.score < 50 ? 'suspicious' : result.risk;

  return {
    ...result,
    score:          Math.max(result.score, 50),
    risk:           adjustedRisk,
    recommendation: 'Cette association est dissoute (radiée du registre). Un escroc pourrait utiliser ce numéro pour paraître légitime.',
    actions: [
      "Vérifiez l'identité réelle de votre interlocuteur",
      'Consultez annuaire-entreprises.data.gouv.fr pour les détails',
      'Ne faites aucun don avant confirmation de l\'existence réelle de l\'association',
    ],
    scamTypes: updatedScamTypes,
    triggers: [
      ...result.triggers,
      `⚠️ ${associationLabel} est enregistrée mais DISSOUTE dans le registre`,
    ],
    regex: {
      ...result.regex,
      details: {
        ...result.regex.details,
        govChecked:          true,
        govExists:           true,
        govActive:           false,
        associationName:     govResult.associationName,
        associationAddress:  govResult.associationAddress,
        creationDate:        govResult.creationDate,
        legalForm:           govResult.legalForm,
      },
    },
  };
}

function buildRnaActiveResult(
  result: AnalysisResult,
  govResult: Awaited<ReturnType<typeof verifyRnaWithGov>>,
): AnalysisResult {
  const associationLabel = govResult.associationName ?? 'inconnue';
  const nameMatch        = govResult.nameMatch;
  const hasMismatch      = nameMatch?.level === 'mismatch';
  const hasPartialMatch  = nameMatch?.level === 'partial';

  const adjustedScore =
    hasMismatch      ? Math.max(result.score, 70) :
    hasPartialMatch  ? Math.max(result.score, 40) :
    result.score;

  const adjustedRisk: AnalysisResult['risk'] =
    hasMismatch                               ? 'dangerous' :
    hasPartialMatch && result.score < 40      ? 'suspicious' :
    result.risk;

  const adjustedScamTypes: ScamType[] = hasMismatch
    ? [...new Set([...result.scamTypes, 'impersonation' as ScamType])] as ScamType[]
    : [...result.scamTypes];

  const baseRecommendation =
    result.risk === 'safe' && !hasMismatch && !hasPartialMatch
      ? `Numéro valide — association "${associationLabel}" active dans le Répertoire National des Associations.`
      : result.recommendation;

  const nameTrigger =
    nameMatch !== undefined && nameMatch.level !== 'unchecked'
      ? [nameMatch.message]
      : [];

  return {
    ...result,
    score:          adjustedScore,
    risk:           adjustedRisk,
    scamTypes:      adjustedScamTypes,
    recommendation: hasMismatch
      ? `Le nom d'association fourni ne correspond pas au registre RNA. Ce numéro pourrait être utilisé pour usurper l'identité de "${associationLabel}". Ne faites aucun don et vérifiez l'identité de votre interlocuteur.`
      : baseRecommendation,
    actions: hasMismatch
      ? [
          `Vérifiez le vrai nom de l'association sur annuaire-entreprises.data.gouv.fr`,
          'Ne payez rien et ne communiquez aucune information personnelle',
          'Signalez cette Escroquerie sur signal-Escroqueries.com',
          'Contactez la DGCCRF si vous avez déjà payé',
        ]
      : result.actions,
    triggers: [...result.triggers, ...nameTrigger],
    regex: {
      ...result.regex,
      details: {
        ...result.regex.details,
        govChecked:          true,
        govExists:           true,
        govActive:           true,
        associationName:     govResult.associationName,
        associationAddress:  govResult.associationAddress,
        creationDate:        govResult.creationDate,
        legalForm:           govResult.legalForm,
        nameMatch:           nameMatch ?? null,
      },
    },
  };
}

// ─── Enrichissement Image (vision + regex) ───────────────────────────

/**
 * Traite une analyse de type 'image' :
 *  1. Envoie l'image au modèle de vision (OCR + jugement de risque).
 *  2. Réanalyse le texte extrait avec le pipeline regex existant (`analyze`)
 *     pour bénéficier des mêmes triggers/scam-types que pour du texte.
 *  3. Fusionne les deux verdicts (score max, union des scamTypes).
 *
 * Le texte extrait peut être renvoyé dans la réponse, mais il n’est pas écrit
 * dans l’historique ordinaire de l’application.
 */
async function handleImageAnalyze(imageBase64: string): Promise<NextResponse> {
  let visionResult: Awaited<ReturnType<typeof analyzeImageWithAI>>;
  try {
    visionResult = await analyzeImageWithAI(imageBase64);
  } catch (error: unknown) {
    return err(
      error instanceof Error ? error.message : "Échec de l'analyse d'image",
      422,
    );
  }

  const extractedText = visionResult.extractedText.trim();
  const baseValue = extractedText;

  let result: AnalysisResult;
  try {
    // Réutilise le pipeline texte existant (regex/triggers/scamTypes) sur le
    // texte extrait par la vision, afin de ne pas dupliquer cette logique.
    result = baseValue ? await analyze({ type: 'text', value: baseValue, skipAI: true })
      : calculateFinalScore({ score: 0, triggers: [], details: {} }, null, 'image', '');
  } catch (error: unknown) {
    if (error instanceof SanitizationError) return err(error.message);
    throw error;
  }

  const mergedResult: AnalysisResult = {
    ...mergeWithImage(result, { vision: visionResult, text: result }),
    inputType: 'image',
    reviewMethod: undefined,
    inputValue: "Capture analysée",
  };

  return ok(mergedResult, {
    quick: false,
    aiConfigured: isAIConfigured(),

  });
}

// ─── Handlers POST ────────────────────────────────────────────────────────────

async function handleAnalyze(body: unknown): Promise<NextResponse> {
  if (!isAnalyzeBody(body)) {
    return err("Le champ 'value' est requis et doit être une chaîne");
  }

  if (body.value.length > MAX_VALUE_LENGTH) {
    return err(`Le contenu ne doit pas dépasser ${MAX_VALUE_LENGTH} caractères`);
  }
  if (body.context && body.context.length > MAX_CONTEXT_LENGTH) {
    return err(`Le contexte ne doit pas dépasser ${MAX_CONTEXT_LENGTH} caractères`);
  }

  const type: AnalyzableType = isAnalyzableType(body.type)
    ? body.type
    : detectType(body.value);

  if (!VALID_TYPES.has(type)) {
    return err(`Type invalide. Types acceptés : ${[...VALID_TYPES].join(', ')}`);
  }

  // ── Type 'image' : chemin dédié (vision + réinjection dans le pipeline texte) ──
  if (type === 'image') {
    if (typeof body.imageBase64 !== 'string' || body.imageBase64.trim().length === 0) {
      return err("Aucune image fournie (champ 'imageBase64' requis pour le type 'image')");
    }
    return handleImageAnalyze(body.imageBase64);
  }

  if ((type === 'siret' || type === 'rna') && (body.imageBase64 || body.emailLinks?.length)) {
    return err('Vérifiez le numéro de registre et la capture ou les liens séparément.', 422);
  }

  if (body.quick === true && (body.imageBase64 || body.emailLinks?.length)) {
    return err("L'analyse des liens et captures nécessite une analyse complète.");
  }

  if (body.quick === true) {
    return ok(analyzeQuick(body.value, type), { quick: true });
  }

  const safeContextFields = body.contextFields !== undefined
    ? sanitizeContextFields(body.contextFields)
    : undefined;

  const hasContextFields =
    safeContextFields !== undefined &&
    Object.values(safeContextFields).some((v) => typeof v === 'string' && v.trim().length > 0);

  if (body.emailLinks !== undefined && !Array.isArray(body.emailLinks)) {
    return err('Le champ emailLinks doit être une liste de liens.');
  }

  const safeEmailLinks = (body.emailLinks ?? [])
    .filter((l): l is string => typeof l === 'string' && URL_REGEX.test(l.trim()))
    .map((l) => l.trim())
    .slice(0, MAX_ANALYZED_LINKS);

  if (safeEmailLinks.length !== (body.emailLinks ?? []).length) {
    return err(`Fournissez au maximum ${MAX_ANALYZED_LINKS} liens HTTP(S) valides.`);
  }

  const safeCompanyName = body.claimedCompanyName?.trim().slice(0, MAX_COMPANY_NAME_LEN);

  const attachedImage = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const attachmentsOnly = type === 'email' && body.value.trim().length === 0;
  if (attachmentsOnly && attachedImage.length === 0 && safeEmailLinks.length === 0) {
    return err('Ajoutez du texte, une image ou un lien à analyser.');
  }

  let result: AnalysisResult;
  try {
    // Une base neutre interne, jamais un texte inventé soumis à l'IA.
    // Le résultat n'est renvoyé qu'après l'analyse effective des pièces jointes.
    result = attachmentsOnly ? calculateFinalScore(
      { score: 0, triggers: [], details: {} }, null, 'email', '',
    ) : await analyze({
      type,
      value:         body.value,
      context:       body.context,
      contextFields: hasContextFields ? safeContextFields : undefined,
    });
  } catch (error: unknown) {
    if (error instanceof SanitizationError) return err(error.message);
    throw error;
  }

  // Récupérer le nombre de vérifications précédentes

  if (type === 'siret') {
    result = await enrichSiretResult(result, body.value, safeCompanyName);

    return ok(result, {
      quick: false,
      aiConfigured: isAIConfigured(),

    });
  }

  if (type === 'rna') {
    result = await enrichRnaResult(result, body.value, safeCompanyName);

    return ok(result, {
      quick: false,
      aiConfigured: isAIConfigured(),

    });
  }

  const explicitSet  = new Set(safeEmailLinks);
  const contextLinks = body.context ? extractLinksFromContext(body.context) : [];
  const allLinks     = [
    ...safeEmailLinks,
    ...contextLinks.filter((l) => !explicitSet.has(l)),
  ];
  if (allLinks.length > MAX_ANALYZED_LINKS) {
    return err("Trop de liens pour une analyse complète. Envoyez-les en plusieurs fois.", 422);
  }

  // Liens et image jointe s'analysent en parallèle : deux enrichissements
  // indépendants du même contenu principal, aucune raison de les enchaîner.
  const [linkResults, imageOutcome] = await Promise.all([
    allLinks.length > 0 ? analyzeContextLinks(allLinks) : Promise.resolve<AnalysisResult[]>([]),
    attachedImage.length > 0 ? analyzeAttachedImage(attachedImage) : Promise.resolve(null),
  ]);

  if (linkResults.length !== allLinks.length) {
    return err("Certains liens n'ont pas pu être analysés. Réessayez ; aucun verdict complet n'a été établi.", 422);
  }

  const suspiciousLinks = linkResults.filter((r) => r.score >= 30);

  let finalResult: AnalysisResult & { linkAnalysis?: LinkSummary[]; imageAnalysis?: ImageSummary } =
    suspiciousLinks.length > 0
      ? mergeWithSuspiciousLinks(result, suspiciousLinks, linkResults)
      : linkResults.length > 0
        ? { ...mergeAnalysisEvidence(result, linkResults), linkAnalysis: toLinkSummaries(linkResults) }
        : result;

  if (attachedImage.length > 0 && imageOutcome === null) {
    return err("La capture n'a pas pu être analysée. Réessayez ou recopiez son contenu ; aucun verdict complet n'a été établi.", 422);
  }
  if (imageOutcome !== null) {
    finalResult = mergeWithImage(finalResult, imageOutcome);
  }
  const declaredSender = safeContextFields?.senderName && safeContextFields.senderEmail
    ? { senderName: safeContextFields.senderName, senderEmail: safeContextFields.senderEmail }
    : undefined;
  if (allLinks.length > 0 || imageOutcome !== null || declaredSender) {
    const evidence = analyzeEvidenceContext(
      [body.value, body.context ?? '', safeContextFields?.subject ?? '', safeContextFields?.senderName ?? '', imageOutcome?.vision.extractedText ?? ''],
      allLinks,
      declaredSender,
    );
    if (evidence.regex.triggers.length > 0) finalResult = mergeAnalysisEvidence(finalResult, [evidence]);
  }

  if (attachmentsOnly) {
    finalResult = {
      ...finalResult,
      inputValue: "Pièces jointes analysées",
      contextFields: hasContextFields ? safeContextFields : undefined,
    };
  }

  return ok(finalResult, {
    quick: false,
    aiConfigured: isAIConfigured(),

  });
}

// ─── Handlers GET ─────────────────────────────────────────────────────────────

async function handleVerifySiret(params: URLSearchParams): Promise<NextResponse> {
  const siretParam = params.get('siret');
  if (!siretParam?.trim()) return err("Paramètre 'siret' requis");

  const extracted = extractSiretOrSiren(siretParam);
  if (extracted === null) {
    return err('Format SIREN/SIRET invalide (doit contenir exactement 9 ou 14 chiffres)');
  }

  const formatted   = formatSiret(extracted);
  const luhnValid   = isValidLuhn(extracted);
  const label       = extracted.length === 14 ? 'SIRET' : 'SIREN';
  const claimedName = params.get('companyName')?.slice(0, MAX_COMPANY_NAME_LEN) ?? undefined;

  if (!luhnValid) {
    return ok({
      siret:           extracted,
      siretFormatted:  formatted,
      label,
      luhnValid:       false,
      inseeVerified:   false,
      exists:          false,
      isActive:        false,
      companyName:     null,
      companyAddress:  null,
      creationDate:    null,
      nameMatch:       null,
      risk:            'dangerous',
      message:         `❌ ${formatted} : numéro mathématiquement invalide (Luhn échoué). Faux ${label} très probable.`,
      warning:         generateWarningMessage(extracted),
    });
  }

  if (!canLookupPublicRegistry()) {
    return ok({
      siret: extracted,
      siretFormatted: formatted,
      label,
      luhnValid: true,
      inseeVerified: false,
      exists: null,
      isActive: null,
      companyName: null,
      companyAddress: null,
      creationDate: null,
      nameMatch: null,
      risk: 'uncertain',
      message: REGISTRY_DISABLED,
    });
  }

  const inseeResult = await verifyWithInsee(extracted, claimedName);
  const { risk, message } = buildInseeVerdict(formatted, label, inseeResult);

  return ok({
    siret:          extracted,
    siretFormatted: formatted,
    label,
    luhnValid:      true,
    inseeVerified:  inseeResult.exists && inseeResult.error === undefined,
    exists:         inseeResult.exists,
    isActive:       inseeResult.isActive,
    companyName:    inseeResult.companyName    ?? null,
    companyAddress: inseeResult.companyAddress ?? null,
    creationDate:   inseeResult.creationDate   ?? null,
    legalForm:      inseeResult.legalForm      ?? null,
    siren:          inseeResult.siren          ?? null,
    nameMatch:      inseeResult.nameMatch      ?? null,
    risk,
    message,
    warning: generateWarningMessage(extracted, inseeResult),
    error:   inseeResult.error ?? null,
  });
}

function buildInseeVerdict(
  formatted: string,
  label: string,
  inseeResult: Awaited<ReturnType<typeof verifyWithInsee>>,
): { risk: 'safe' | 'low' | 'suspicious' | 'dangerous'; message: string } {
  if (inseeResult.error !== undefined) {
    return {
      risk:    'low',
      message: `⚠️ ${formatted} : format ${label} valide, mais la vérification auprès du registre a échoué (${inseeResult.error}). Vérifiez manuellement sur annuaire-entreprises.data.gouv.fr.`,
    };
  }
  if (!inseeResult.exists) {
    return {
      risk:    'dangerous',
      message: `❌ ${formatted} : numéro ${label} valide mathématiquement mais ABSENT du répertoire SIRENE. Il s'agit très probablement d'un faux numéro ou d'une usurpation d'identité.`,
    };
  }
  if (!inseeResult.isActive) {
    const company = inseeResult.companyName ?? formatted;
    return {
      risk:    'suspicious',
      message: `⚠️ ${formatted} (${company}) : entreprise trouvée dans le registre mais INACTIVE (fermée ou radiée). Un escroc pourrait usurper son identité.`,
    };
  }
  const company = inseeResult.companyName ?? 'inconnue';
  return {
    risk:    'safe',
    message: `✅ ${formatted} : numéro ${label} valide — entreprise "${company}" active dans le registre SIRENE.`,
  };
}

// ─── Points d'entrée HTTP ─────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  return limitPublicAnalysis(request, () => analyzePost(request));
}

async function analyzePost(request: NextRequest): Promise<NextResponse> {
  try {
    if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
      return err("Type de contenu non pris en charge.", 415);
    }

    // Parsing du corps — une seule fois
    const decoded = await readBoundedJson(request, MAX_JSON_BYTES);
    if (!decoded.ok) {
      return decoded.status === 413
        ? err('Requête trop volumineuse.', 413)
        : err('Corps de requête JSON invalide.');
    }
    const body = decoded.value;
    if (!isRecord(body)) return err('Corps de requête invalide');

    const action = body['action'] ?? 'analyze';
    if (typeof action === 'string' && RETIRED_POST_ACTIONS.has(action)) {
      return err("Cette fonctionnalité n’est plus disponible.", 410);
    }
    if (action !== 'analyze') return err('Action non reconnue.');

    return await handleAnalyze(body);

  } catch {
    console.error('[analyze] POST_ANALYSIS_FAILED');
    return err('Erreur interne du serveur', 500);
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const params    = new URL(request.url).searchParams;
    const rawAction = params.get('action') ?? 'stats';

    if (RETIRED_GET_ACTIONS.has(rawAction)) return err("Cette fonctionnalité n’est plus disponible.", 410);
    if (rawAction === 'stats') {
      return ok(null, { aiConfigured: isAIConfigured() });
    }
    if (rawAction === 'detect-type') {
      const value = params.get('value');
      return value?.trim() ? ok({ type: detectType(value) }) : err("Paramètre 'value' requis");
    }
    if (rawAction === 'verify-siret') return await limitPublicAnalysis(request, () => handleVerifySiret(params));
    return err('Action non supportée.');

  } catch {
    console.error('[analyze] GET_ANALYSIS_FAILED');
    return err('Erreur interne du serveur', 500);
  }
}
