/**
 * @file src/app/api/analyze/route.ts
 *
 * v3.1 — Cloudflare Workers / Edge Runtime + analyse d'image
 *
 * ⚠️ CHANGEMENT REQUIS AILLEURS DANS LE PROJET (obligatoire pour compiler) :
 *  - Ajoutez 'image' à l'union `AnalyzableType` dans votre fichier de types
 *    (probablement src/lib/analyzer/types.ts).
 *  - Exportez `analyzeImageWithAI` depuis le barrel src/lib/analyzer/index.ts
 *    (à côté de `analyzeWithAI`/`isAIConfigured` etc.) pour que l'import
 *    ci-dessous fonctionne.
 *
 * Changements v3.1 vs v3 :
 *  - Nouveau type analysable 'image' : reçoit une image en data URL base64,
 *    la fait analyser par le modèle de vision Mistral (OCR + jugement de
 *    risque en un seul appel), puis réinjecte le texte extrait dans le
 *    pipeline regex existant (`analyze()`) pour bénéficier des mêmes
 *    triggers/scam-types que pour du texte classique.
 *  - Aucune image n'est persistée : seul le texte extrait + le verdict sont
 *    sauvegardés dans l'historique, comme pour les autres types.
 *
 * Changements clés vs v2 :
 *  - `export const runtime = 'edge'` → compatible Cloudflare Pages Functions
 *  - getClientIp priorise CF-Connecting-IP (en-tête Cloudflare natif)
 *    puis X-Forwarded-For, puis fallback '127.0.0.1'
 *  - Corps de requête parsé une seule fois via parseRequestBody()
 *  - Type guards exhaustifs pour chaque action POST/GET
 *  - Aucun import Node.js (process, fs, path, etc.)
 *  - Constantes Cloudflare typées (CloudflareRequestMeta)
 */

// ✅ Edge Runtime — compatible Cloudflare Pages & Workers
export const runtime = 'edge';

import { NextRequest, NextResponse } from 'next/server';
import { scoreToRisk } from '@/lib/analyzer/constants';
import { calculateFinalScore } from '@/lib/analyzer/scoring';
import { mergeAnalysisEvidence, analyzeEvidenceContext } from '@/lib/analyzer/evidence';
import {
  analyze,
  detectType,
  analyzeQuick,
  loadListsFromSupabase,
  getHistory,
  getHistoryById,
  getReportedScams,
  getDatabaseStats,
  addToBlacklist,
  addToWhitelist,
  getBlacklist,
  getWhitelist,
  removeFromBlacklist,
  removeFromWhitelist,
  markAsReported,
  addReportedScam,
  exportDatabase,
  importDatabase,
  isAIConfigured,
  analyzeImageWithAI,
  SanitizationError,
  addToHistory,
  recordSiretMisuseAlert,
  getSiretMisuseAlerts,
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
import { createServerSupabaseClient } from '@/lib/supabase/server';

// ─── Previous verification count ───────────────────────────────────────────

/**
 * Récupère le nombre de fois qu'une donnée a déjà été vérifiée dans l'historique
 * Cela permet d'informer les utilisateurs si leurs données ont déjà été scannées
 */
async function getPreviousVerificationCount(
  inputValue: string,
  inputType: AnalyzableType,
): Promise<number> {
  try {
    const supabase = createServerSupabaseClient();
    const { count, error } = await supabase
      .from('analysis_history')
      .select('id', { count: 'exact', head: true })
      .eq('input_value', inputValue)
      .eq('input_type', inputType);

    if (error) {
      console.error('[getPreviousVerificationCount] Supabase error:', error);
      return 0;
    }

    return count ?? 0;
  } catch (err) {
    console.error('[getPreviousVerificationCount] Error:', err);
    return 0;
  }
}
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';
import { guardAdminRoute } from '@/lib/admin-route-guard';
import { logAdminAction } from '@/lib/admin-audit';

// ─── Cloudflare — types d'en-têtes natifs ────────────────────────────────────

/**
 * En-têtes injectés par Cloudflare sur chaque requête.
 * Référence : https://developers.cloudflare.com/fundamentals/reference/http-request-headers/
 */
interface CloudflareRequestHeaders {
  /** IP réelle du visiteur, injectée par Cloudflare (plus fiable que X-Forwarded-For) */
  readonly 'cf-connecting-ip'?: string;
  /** Code pays ISO 3166-1 alpha-2 du visiteur */
  readonly 'cf-ipcountry'?: string;
  /** Ray ID unique de la requête — utile pour les logs */
  readonly 'cf-ray'?: string;
}

/**
 * Extrait l'IP réelle du visiteur depuis les en-têtes HTTP.
 *
 * Priorité (Cloudflare recommandé) :
 *  1. CF-Connecting-IP  — toujours présent sur Cloudflare
 *  2. X-Forwarded-For   — premier élément (avant un éventuel proxy interne)
 *  3. Fallback '127.0.0.1'
 */
function getClientIp(request: NextRequest): string {
  const cfHeaders = Object.fromEntries(request.headers.entries()) as CloudflareRequestHeaders;

  const cfConnectingIp = cfHeaders['cf-connecting-ip'];
  if (cfConnectingIp?.trim()) return cfConnectingIp.trim();

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  return '127.0.0.1';
}

// ─── Constantes ───────────────────────────────────────────────────────────────

// ⚠️ 'image' doit exister dans l'union AnalyzableType (voir note en haut du fichier)
const VALID_TYPES = new Set<AnalyzableType>(['url', 'email', 'message', 'phone', 'text', 'siret', 'rna', 'image']);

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

/** Actions POST qui nécessitent un rôle admin */
const ADMIN_POST_ACTIONS = new Set<PostAction>(['manage-list', 'import']);

/** Actions GET qui nécessitent un rôle admin */
const ADMIN_GET_ACTIONS = new Set<GetAction>(['history', 'reported', 'blacklist', 'whitelist', 'export', 'siret-alerts']);

// ─── Types discriminés des corps de requête ───────────────────────────────────

type PostAction = 'analyze' | 'report' | 'manage-list' | 'import';

type GetAction =
  | 'stats'
  | 'history'
  | 'reported'
  | 'blacklist'
  | 'whitelist'
  | 'export'
  | 'detect-type'
  | 'verify-siret'
  | 'siret-alerts';

interface AnalyzeBody {
  readonly action?: 'analyze';
  readonly type?: AnalyzableType;
  readonly value: string;
  readonly context?: string;
  readonly quick?: boolean;
  readonly contextFields?: AnalysisContextFields;
  readonly emailLinks?: string[];
  readonly claimedCompanyName?: string;
  readonly turnstileToken?: string;
  /** Data URL base64 de l'image à analyser (ex: "data:image/jpeg;base64,...") — requis si type === 'image' */
  readonly imageBase64?: string;
}

interface ReportBody {
  readonly action: 'report';
  readonly analysisId: string;
  readonly details?: string;
  readonly turnstileToken?: string;
}

interface ManageListBody {
  readonly action: 'manage-list';
  readonly list: 'blacklist' | 'whitelist';
  readonly value: string;
  readonly type?: AnalyzableType;
  readonly reason?: string;
  readonly manageAction: 'add' | 'remove';
}

interface ImportBody {
  readonly action: 'import';
  readonly data: string;
}

// Union discriminée de tous les corps POST valides (utilisé pour la documentation des types)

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

/** Vérifie qu'un corps est un ReportBody */
function isReportBody(body: unknown): body is ReportBody {
  return (
    isRecord(body) &&
    body['action'] === 'report' &&
    typeof body['analysisId'] === 'string'
  );
}

/** Vérifie qu'un corps est un ManageListBody */
function isManageListBody(body: unknown): body is ManageListBody {
  return (
    isRecord(body) &&
    body['action'] === 'manage-list' &&
    typeof body['list'] === 'string' &&
    typeof body['value'] === 'string' &&
    typeof body['manageAction'] === 'string'
  );
}

/** Vérifie qu'un corps est un ImportBody */
function isImportBody(body: unknown): body is ImportBody {
  return (
    isRecord(body) &&
    body['action'] === 'import' &&
    typeof body['data'] === 'string'
  );
}

/** Vérifie qu'un string est une GetAction valide */
function isGetAction(value: unknown): value is GetAction {
  return (
    value === 'stats' ||
    value === 'history' ||
    value === 'reported' ||
    value === 'blacklist' ||
    value === 'whitelist' ||
    value === 'export' ||
    value === 'detect-type' ||
    value === 'verify-siret' ||
    value === 'siret-alerts'
  );
}

/** Vérifie qu'un string est une PostAction valide */
function isPostAction(value: unknown): value is PostAction {
  return (
    value === 'analyze' ||
    value === 'report' ||
    value === 'manage-list' ||
    value === 'import'
  );
}

// ─── Helpers de réponse ───────────────────────────────────────────────────────

function ok<T>(data: T, extra?: Record<string, unknown>): NextResponse {
  return NextResponse.json({ success: true, data, ...extra });
}

function err(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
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
  } catch (error: unknown) {
    console.error('[analyze] Image jointe : échec de l\'analyse vision :', error);
    return null;
  }

  const extractedText = vision.extractedText.trim();
  if (extractedText.length === 0) return { vision, text: null };

  try {
    // Réutilise le pipeline texte existant (regex/triggers/scamTypes) sur le
    // texte extrait par la vision, comme le fait `handleImageAnalyze`.
    const text = await analyze({ type: 'text', value: extractedText });
    return { vision, text };
  } catch (error: unknown) {
    // Le texte extrait a pu échouer la sanitisation (répétitions
    // pathologiques…) — le verdict vision seul reste exploitable.
    console.error('[analyze] Image jointe : échec de la ré-analyse du texte extrait :', error);
    return { vision, text: null };
  }
}

function mergeWithImage(
  result: AnalysisResult,
  outcome: AttachedImageOutcome,
): AnalysisResult & { imageAnalysis: ImageSummary } {
  const { vision, text } = outcome;
  const imageScore = Math.max(vision.score, text?.score ?? 0);

  const visionAnalysis = calculateFinalScore(
    { score: 0, triggers: [], details: {} }, vision, 'image', '',
  );
  const merged = mergeAnalysisEvidence(result, [
    ...(text ? [text] : []),
    { ...visionAnalysis, score: vision.score, risk: scoreToRisk(vision.score) },
  ]);
  return {
    ...merged,
    triggers: imageScore >= 30
      ? [...merged.triggers, `⚠️ Image jointe suspecte (score ${imageScore}/100)`]
      : merged.triggers,
    imageAnalysis: {
      risk:          scoreToRisk(imageScore),
      scamTypes:     [...new Set([vision.type, ...(text?.scamTypes ?? [])])],
      extractedText: vision.extractedText.slice(0, 500),
      score:         imageScore,
    },
  };
}

async function saveToHistory(result: AnalysisResult): Promise<void> {
  await addToHistory(
    result.analysisId,
    result.inputType,
    result.inputValue,
    result.score,
    result.risk,
    result.scamTypes,
  );
}

// ─── Enrichissement SIRET ─────────────────────────────────────────────────────

export async function enrichSiretResult(
  result: AnalysisResult,
  rawValue: string,
  claimedCompanyName?: string,
): Promise<AnalysisResult> {
  const extracted = extractSiretOrSiren(rawValue);
  if (extracted === null) return result;
  if (!isValidLuhn(extracted)) return result;

  const inseeResult = await verifyWithInsee(extracted, claimedCompanyName);

  if (inseeResult.error !== undefined) return buildInseeErrorResult(result, inseeResult.error);
  if (!inseeResult.exists)             return buildInseeNotFoundResult(result, extracted);
  if (!inseeResult.isActive)           return buildInseeInactiveResult(result, inseeResult, extracted);

  if (inseeResult.nameMatch?.level === 'mismatch' && inseeResult.siren !== undefined) {
    await recordSiretMisuseAlert({
      analysisId:      result.analysisId,
      siren:           inseeResult.siren,
      siret:           inseeResult.siret,
      companyName:     inseeResult.nameMatch.officialName,
      companyAddress:  inseeResult.companyAddress,
      legalForm:       inseeResult.legalForm,
      creationDate:    inseeResult.creationDate,
      claimedName:     inseeResult.nameMatch.claimedName,
      similarity:      inseeResult.nameMatch.similarity,
    });
  }

  return buildInseeActiveResult(result, inseeResult);
}

function buildInseeErrorResult(result: AnalysisResult, errorMsg: string): AnalysisResult {
  return {
    ...result,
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
  if (extracted === null) return result;

  const govResult = await verifyRnaWithGov(extracted, claimedAssociationName);

  if (govResult.error !== undefined) return buildRnaErrorResult(result, govResult.error);
  if (!govResult.exists)             return buildRnaNotFoundResult(result, extracted);
  if (!govResult.isActive)           return buildRnaInactiveResult(result, govResult);

  return buildRnaActiveResult(result, govResult);
}

function buildRnaErrorResult(result: AnalysisResult, errorMsg: string): AnalysisResult {
  return {
    ...result,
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

// ─── Enrichissement Image (vision Mistral + regex) ───────────────────────────

/**
 * Traite une analyse de type 'image' :
 *  1. Envoie l'image au modèle de vision Mistral (OCR + jugement de risque).
 *  2. Réanalyse le texte extrait avec le pipeline regex existant (`analyze`)
 *     pour bénéficier des mêmes triggers/scam-types que pour du texte.
 *  3. Fusionne les deux verdicts (score max, union des scamTypes).
 *
 * Aucune image n'est conservée : seul le texte extrait et le résultat final
 * sont retournés / sauvegardés.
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
  const baseValue = extractedText.length > 0 ? extractedText : '[image sans texte détecté]';

  let result: AnalysisResult;
  try {
    // Réutilise le pipeline texte existant (regex/triggers/scamTypes) sur le
    // texte extrait par la vision, afin de ne pas dupliquer cette logique.
    result = await analyze({ type: 'text', value: baseValue });
  } catch (error: unknown) {
    if (error instanceof SanitizationError) return err(error.message);
    throw error;
  }

  const mergedResult: AnalysisResult = {
    ...mergeWithImage(result, { vision: visionResult, text: result }),
    inputType: 'image',
    inputValue: baseValue.slice(0, 200),
  };

  const previousCount = await getPreviousVerificationCount(mergedResult.inputValue, 'image');

  await saveToHistory(mergedResult);
  return ok(mergedResult, {
    quick: false,
    aiConfigured: isAIConfigured(),
    verificationCount: previousCount,
    verificationMessage: previousCount > 0
      ? `✓ Ces données ont déjà été vérifiées ${previousCount} fois par les utilisateurs`
      : undefined,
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

  // ── Type 'image' : chemin dédié (vision Mistral + réinjection dans le pipeline texte) ──
  if (type === 'image') {
    if (typeof body.imageBase64 !== 'string' || body.imageBase64.trim().length === 0) {
      return err("Aucune image fournie (champ 'imageBase64' requis pour le type 'image')");
    }
    return handleImageAnalyze(body.imageBase64);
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
  const previousCount = attachmentsOnly ? 0 : await getPreviousVerificationCount(body.value, type);

  if (type === 'siret') {
    result = await enrichSiretResult(result, body.value, safeCompanyName);
    await saveToHistory(result);
    return ok(result, {
      quick: false,
      aiConfigured: isAIConfigured(),
      verificationCount: previousCount,
      verificationMessage: previousCount > 0
        ? `✓ Ces données ont déjà été vérifiées ${previousCount} fois par les utilisateurs`
        : undefined,
    });
  }

  if (type === 'rna') {
    result = await enrichRnaResult(result, body.value, safeCompanyName);
    await saveToHistory(result);
    return ok(result, {
      quick: false,
      aiConfigured: isAIConfigured(),
      verificationCount: previousCount,
      verificationMessage: previousCount > 0
        ? `✓ Ces données ont déjà été vérifiées ${previousCount} fois par les utilisateurs`
        : undefined,
    });
  }

  const explicitSet  = new Set(safeEmailLinks);
  const contextLinks = body.context ? extractLinksFromContext(body.context) : [];
  const allLinks     = [
    ...safeEmailLinks,
    ...contextLinks.filter((l) => !explicitSet.has(l)),
  ].slice(0, MAX_ANALYZED_LINKS);

  // Liens et image jointe s'analysent en parallèle : deux enrichissements
  // indépendants du même contenu principal, aucune raison de les enchaîner.
  const [linkResults, imageOutcome] = await Promise.all([
    allLinks.length > 0 ? analyzeContextLinks(allLinks) : Promise.resolve<AnalysisResult[]>([]),
    attachedImage.length > 0 ? analyzeAttachedImage(attachedImage) : Promise.resolve(null),
  ]);

  if (linkResults.length !== allLinks.length) {
    return err("Certains liens n'ont pas pu être analysés. Réessayez ; aucun verdict complet n'a été établi.", 422);
  }

  const suspiciousLinks = linkResults.filter((r) => r.risk !== 'safe' && r.risk !== 'low');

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
  if (allLinks.length > 0 || imageOutcome !== null) {
    finalResult = {
      ...finalResult,
      ...mergeAnalysisEvidence(finalResult, [analyzeEvidenceContext(
        [body.value, body.context ?? '', safeContextFields?.subject ?? '', safeContextFields?.senderName ?? '', imageOutcome?.vision.extractedText ?? ''], allLinks,
      )]),
    };
  }

  if (attachmentsOnly) {
    finalResult = {
      ...finalResult,
      inputValue: [imageOutcome?.vision.extractedText, ...allLinks].filter(Boolean).join('\n').slice(0, MAX_VALUE_LENGTH),
      contextFields: hasContextFields ? safeContextFields : undefined,
    };
  }

  await saveToHistory(finalResult);
  return ok(finalResult, {
    quick: false,
    aiConfigured: isAIConfigured(),
    verificationCount: previousCount,
    verificationMessage: previousCount > 0
      ? `✓ Ces données ont déjà été vérifiées ${previousCount} fois par les utilisateurs`
      : undefined,
  });
}

async function handleReport(body: unknown): Promise<NextResponse> {
  if (!isReportBody(body)) {
    return err("Le champ 'analysisId' est requis");
  }

  await markAsReported(body.analysisId);

  const analysis = await getHistoryById(body.analysisId);

  if (analysis !== undefined) {
    await addReportedScam(
      analysis.inputValue,
      analysis.inputType,
      analysis.score,
      analysis.scamTypes,
      body.details ?? 'Signalement utilisateur',
    );
  }

  return ok(null, { message: 'Signalement enregistré avec succès' });
}

async function handleManageList(body: unknown, ip: string): Promise<NextResponse> {
  if (!isManageListBody(body)) {
    return err("Les champs 'manageAction', 'list' et 'value' sont requis");
  }

  const { manageAction, list, value, reason = 'Ajout manuel' } = body;
  const type = isAnalyzableType(body.type) ? body.type : detectType(value);

  if (manageAction === 'add') {
    const entry = list === 'blacklist'
      ? await addToBlacklist(value, type, reason)
      : await addToWhitelist(value, type, reason);
    await logAdminAction('manage-list:add', value, { list, type, reason }, ip);
    return ok(entry, { message: `Ajouté à la ${list}` });
  }

  if (manageAction === 'remove') {
    const removed = list === 'blacklist'
      ? await removeFromBlacklist(value)
      : await removeFromWhitelist(value);
    await logAdminAction('manage-list:remove', value, { list, removed }, ip);
    return ok(null, { message: removed ? `Retiré de la ${list}` : 'Élément non trouvé' });
  }

  return err(`Action non supportée : ${manageAction}`);
}

function handleImport(body: unknown): NextResponse {
  if (!isImportBody(body)) {
    return err("Le champ 'data' est requis");
  }
  try {
    importDatabase(body.data);
    return ok(null, { message: 'Base de données importée avec succès' });
  } catch {
    return err("Erreur lors de l'import de la base de données");
  }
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

// ─── Table des handlers GET ───────────────────────────────────────────────────

type GetHandler = (params: URLSearchParams) => NextResponse | Promise<NextResponse>;

const GET_HANDLERS: Readonly<Record<GetAction, GetHandler>> = {
  stats: async () =>
    NextResponse.json({
      success:     true,
      data:        await getDatabaseStats(),
      aiConfigured: isAIConfigured(),
    }),

  history:   async (p) => ok(await getHistory(Number.parseInt(p.get('limit') ?? '50', 10))),
  reported:  async (p) => ok(await getReportedScams(Number.parseInt(p.get('limit') ?? '50', 10))),
  blacklist: ()        => ok(getBlacklist()),
  whitelist: ()        => ok(getWhitelist()),
  export:    async ()  => ok(await exportDatabase()),

  'detect-type': (p) => {
    const value = p.get('value');
    if (!value?.trim()) return err("Paramètre 'value' requis");
    return ok({ type: detectType(value) });
  },

  'verify-siret': (p) => handleVerifySiret(p),

  'siret-alerts': async (p) =>
    ok(await getSiretMisuseAlerts(Number.parseInt(p.get('limit') ?? '50', 10))),
};

// ─── Table des handlers POST ──────────────────────────────────────────────────

type PostHandler = (body: unknown, ip: string) => NextResponse | Promise<NextResponse>;

/**
 * Construit la table des handlers POST.
 * Séparée de la fonction pour éviter de recréer des closures à chaque requête.
 */
const POST_HANDLERS: Readonly<Record<PostAction, PostHandler>> = {
  analyze:       (body)       => handleAnalyze(body),
  report:        (body)       => handleReport(body),
  'manage-list': (body, ip)   => handleManageList(body, ip),
  import:        (body)       => handleImport(body),
};

// ─── Points d'entrée HTTP ─────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const ip = getClientIp(request);

    // Parsing du corps — une seule fois
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return err('Corps de requête JSON invalide');
    }

    if (!isRecord(body)) return err('Corps de requête invalide');

    // Détermination de l'action — PostAction uniquement
    const rawAction = body['action'] ?? 'analyze';
    const action = isPostAction(rawAction) ? rawAction : 'analyze';

    if (ADMIN_POST_ACTIONS.has(action)) {
      const guard = await guardAdminRoute({ unauthorizedMessage: 'Accès refusé.' });
      if (!guard.ok) return guard.response;
    }

    // Turnstile est désormais la seule barrière contre l'abus sur les actions
    // publiques : le rate limiting a été retiré du projet.
    const token = body['turnstileToken'];
    const requiresCaptcha = isAnalyzeBody(body) || isReportBody(body);
    if (requiresCaptcha) {
      if (!isTurnstileToken(token)) {
        return err('Captcha Turnstile requis.', 400);
      }

      const verification = await verifyTurnstileToken(token, ip, request);
      if (!verification.success) {
        return err('Captcha Turnstile invalide ou expiré.', 403);
      }
    }

    // Chargement des listes uniquement apr?s authentification/captcha
    // pour ?viter de solliciter Supabase sur du trafic non autoris?.
    await loadListsFromSupabase();

    const handler = POST_HANDLERS[action];
    return await handler(body, ip);

  } catch (error: unknown) {
    console.error('Erreur API POST /analyze :', error);
    return err('Erreur interne du serveur', 500);
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const params    = new URL(request.url).searchParams;
    const rawAction = params.get('action') ?? 'stats';

    if (!isGetAction(rawAction)) {
      return err(`Action non supportée : ${rawAction}`);
    }

    if (ADMIN_GET_ACTIONS.has(rawAction)) {
      const guard = await guardAdminRoute({ unauthorizedMessage: 'Accès refusé.' });
      if (!guard.ok) return guard.response;
    }

    // Chargement des listes uniquement apr?s authentification.
    await loadListsFromSupabase();

    const handler = GET_HANDLERS[rawAction];
    return await handler(params);

  } catch (error: unknown) {
    console.error('Erreur API GET /analyze :', error);
    return err('Erreur interne du serveur', 500);
  }
}
