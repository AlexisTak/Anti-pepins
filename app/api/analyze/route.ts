/**
 * @file src/app/api/analyze/route.ts
 *
 * v3 — Cloudflare Workers / Edge Runtime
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

// Pour l'OCR, on doit utiliser le runtime Node.js
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { extractTextFromImage } from '@/lib/analyzer/ocr';
import {
  analyze,
  detectType,
  analyzeQuick,
  loadListsFromSupabase,
  getHistory,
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
  SanitizationError,
  addToHistory,
} from '@/lib/analyzer';
import {
  verifyWithInsee,
  isValidLuhn,
  extractSiretOrSiren,
  formatSiret,
  generateWarningMessage,
} from '@/lib/analyzer/siret';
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
    const { data, error } = await supabase
      .from('analysis_history')
      .select('id', { count: 'exact' })
      .eq('input_value', inputValue)
      .eq('input_type', inputType);

    if (error) {
      console.error('[getPreviousVerificationCount] Supabase error:', error);
      return 0;
    }

    return data ? data.length : 0;
  } catch (err) {
    console.error('[getPreviousVerificationCount] Error:', err);
    return 0;
  }
}
import { checkRateLimit } from '@/lib/ratelimit';
import { verifyTurnstileToken, isTurnstileToken } from '@/lib/turnstile';
import { isAdminRequest } from '@/lib/supabase/auth';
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

const VALID_TYPES = new Set<AnalyzableType>(['url', 'email', 'message', 'phone', 'text', 'siret']);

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
const URL_REGEX = /^https?:\/\/.{1,2000}$/;

const RISK_SCORE_MAP = [
  { threshold: 20,  risk: 'safe'       as const },
  { threshold: 30,  risk: 'low'        as const },
  { threshold: 50,  risk: 'suspicious' as const },
  { threshold: 70,  risk: 'dangerous'  as const },
  { threshold: 100, risk: 'critical'   as const },
] as const satisfies ReadonlyArray<{
  threshold: number;
  risk: AnalysisResult['risk'];
}>;

/** Actions POST qui nécessitent un rôle admin */
const ADMIN_POST_ACTIONS = new Set<PostAction>(['manage-list', 'import']);

/** Actions GET qui nécessitent un rôle admin */
const ADMIN_GET_ACTIONS = new Set<GetAction>(['history', 'reported', 'blacklist', 'whitelist', 'export']);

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
  | 'seclog';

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
    value === 'verify-siret'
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

// ─── Rate limiting — helpers communs ─────────────────────────────────────────

interface RateLimitConfig {
  readonly key:      string;
  readonly max:      number;
  readonly windowMs: number;
}

async function applyRateLimit(config: RateLimitConfig): Promise<NextResponse | null> {
  const rl = await checkRateLimit(config.key, {
    max:      config.max,
    windowMs: config.windowMs,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Trop de requêtes. Veuillez réessayer dans une minute.' },
      { status: 429 },
    );
  }
  return null;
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

function scoreToRisk(score: number): AnalysisResult['risk'] {
  for (const { threshold, risk } of RISK_SCORE_MAP) {
    if (score <= threshold) return risk;
  }
  return 'critical';
}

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

function mergeWithSuspiciousLinks(
  result: AnalysisResult,
  suspiciousLinks: AnalysisResult[],
  allLinkResults: AnalysisResult[],
): AnalysisResult & { linkAnalysis: LinkSummary[] } {
  const allScamTypes = new Set([
    ...result.scamTypes,
    ...suspiciousLinks.flatMap((r) => r.scamTypes),
  ]);

  const maxLinkScore  = Math.max(...suspiciousLinks.map((r) => r.score), 0);
  const adjustedScore = Math.max(result.score, maxLinkScore);

  return {
    ...result,
    score:     adjustedScore,
    risk:      scoreToRisk(adjustedScore),
    scamTypes: [...allScamTypes],
    triggers: [
      ...result.triggers,
      ...suspiciousLinks.map((r) => `⚠️ Lien suspect détecté : ${r.inputValue}`),
    ],
    linkAnalysis: allLinkResults.map((r) => ({
      url:            r.inputValue,
      risk:           r.risk,
      scamTypes:      r.scamTypes,
      recommendation: r.recommendation,
    })),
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
      "Signalez l'arnaque sur signal-arnaques.com",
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
        inseeChecked: true,
        inseeExists:  true,
        inseeActive:  false,
        companyName:  inseeResult.companyName,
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

  let adjustedScore = result.score;
  if (hasMismatch) {
    adjustedScore = Math.max(result.score, 70);
  } else if (hasPartialMatch) {
    adjustedScore = Math.max(result.score, 40);
  }

  let adjustedRisk: AnalysisResult['risk'] = result.risk;
  if (hasMismatch) {
    adjustedRisk = 'dangerous';
  } else if (hasPartialMatch && result.score < 40) {
    adjustedRisk = 'suspicious';
  }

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
          'Signalez cette arnaque sur signal-arnaques.com',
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
        nameMatch:      nameMatch ?? null,
      },
    },
  };
}

// ─── Handlers POST ────────────────────────────────────────────────────────────


function validateAnalyzeBody(body: Record<string, unknown>): string | null {
  if (!isAnalyzeBody(body)) {
    return "Le champ 'value' est requis et doit être une chaîne";
  }
  if (body.value.length > MAX_VALUE_LENGTH) {
    return `Le contenu ne doit pas dépasser ${MAX_VALUE_LENGTH} caractères`;
  }
  if (body.context && body.context.length > MAX_CONTEXT_LENGTH) {
    return `Le contexte ne doit pas dépasser ${MAX_CONTEXT_LENGTH} caractères`;
  }
  return null;
}

function getAnalyzeType(body: Record<string, unknown>): AnalyzableType {
  const type = body.type;
  const value = typeof body.value === 'string' ? body.value : '';
  return isAnalyzableType(type) ? type : detectType(value);
}

function getSafeContextFields(body: Record<string, unknown>) {
  if (body.contextFields === undefined) return undefined;
  return sanitizeContextFields(body.contextFields);
}

function getSafeEmailLinks(body: Record<string, unknown>) {
  const links = Array.isArray(body.emailLinks) ? body.emailLinks : [];
  return links
    .filter((l: unknown): l is string => typeof l === 'string' && URL_REGEX.test(l.trim()))
    .map((l: string) => l.trim())
    .slice(0, MAX_ANALYZED_LINKS);
}

function getSafeCompanyName(body: Record<string, unknown>) {
  return typeof body.claimedCompanyName === 'string'
    ? body.claimedCompanyName.trim().slice(0, MAX_COMPANY_NAME_LEN)
    : undefined;
}

async function handleAnalyze(body: unknown): Promise<NextResponse> {
  const b = body as Record<string, unknown>;
  let value = typeof b.value === 'string' ? b.value : '';
  const context = typeof b.context === 'string' ? b.context : undefined;

  // Si une image est présente, extraire le texte et le concaténer à value
  if (b.image instanceof File) {
    try {
      const ocrText = await extractTextFromImage(b.image);
      value = value ? `${value}\n${ocrText}` : ocrText;
    } catch (e) {
      // On ignore l'erreur OCR, mais on log
      console.error('Erreur OCR:', e);
    }
  }

  const validationError = validateAnalyzeBody({ ...b, value });
  if (validationError) return err(validationError);

  const type = getAnalyzeType(b);
  if (!VALID_TYPES.has(type)) {
    return err(`Type invalide. Types acceptés : ${[...VALID_TYPES].join(', ')}`);
  }
  if (b.quick === true) {
    return ok(analyzeQuick(value, type), { quick: true });
  }
  const safeContextFields = getSafeContextFields(b);
  const hasContextFields =
    safeContextFields !== undefined &&
    Object.values(safeContextFields).some((v) => typeof v === 'string' && v.trim().length > 0);
  const safeEmailLinks = getSafeEmailLinks(b);
  const safeCompanyName = getSafeCompanyName(b);

  let result: AnalysisResult;
  try {
    result = await analyze({
      type,
      value,
      context,
      contextFields: hasContextFields ? safeContextFields : undefined,
    });
  } catch (error: unknown) {
    if (error instanceof SanitizationError) return err(error.message);
    throw error;
  }
  const previousCount = await getPreviousVerificationCount(value, type);
  if (type === 'siret') {
    result = await enrichSiretResult(result, value, safeCompanyName);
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
  const explicitSet = new Set(safeEmailLinks);
  const contextLinks = context ? extractLinksFromContext(context) : [];
  const allLinks = [
    ...safeEmailLinks,
    ...contextLinks.filter((l: string) => !explicitSet.has(l)),
  ].slice(0, MAX_ANALYZED_LINKS);
  if (allLinks.length === 0) {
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
  const linkResults = await analyzeContextLinks(allLinks);
  const suspiciousLinks = linkResults.filter((r) => r.risk !== 'safe' && r.risk !== 'low');
  if (suspiciousLinks.length === 0) {
    const safeLinks: LinkSummary[] = linkResults.map((r) => ({
      url: r.inputValue,
      risk: r.risk,
      scamTypes: r.scamTypes,
      recommendation: r.recommendation,
    }));
    await saveToHistory(result);
    return ok({ ...result, linkAnalysis: safeLinks }, {
      quick: false,
      aiConfigured: isAIConfigured(),
      verificationCount: previousCount,
      verificationMessage: previousCount > 0
        ? `✓ Ces données ont déjà été vérifiées ${previousCount} fois par les utilisateurs`
        : undefined,
    });
  }
  const mergedResult = mergeWithSuspiciousLinks(result, suspiciousLinks, linkResults);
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

async function handleReport(body: unknown): Promise<NextResponse> {
  if (!isReportBody(body)) {
    return err("Le champ 'analysisId' est requis");
  }

  await markAsReported(body.analysisId);

  const history  = await getHistory(100);
  const analysis = history.find((h) => h.id === body.analysisId);

  if (analysis !== undefined) {
    addReportedScam(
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
  seclog: async () => {
    // Récupère les logs de sécurité (admin only)
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('admin_audit_log')
      .select('*')
      .eq('action', 'security:upload-blocked')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) return err('Erreur lecture log sécurité');
    return ok(data);
  },
  stats: () =>
    NextResponse.json({
      success:     true,
      data:        getDatabaseStats(),
      aiConfigured: isAIConfigured(),
    }),

  history:   async (p) => ok(await getHistory(Number.parseInt(p.get('limit') ?? '50', 10))),
  reported:  (p)       => ok(getReportedScams(Number.parseInt(p.get('limit') ?? '50', 10))),
  blacklist: ()        => ok(getBlacklist()),
  whitelist: ()        => ok(getWhitelist()),
  export:    async ()  => ok(await exportDatabase()),

  'detect-type': (p) => {
    const value = p.get('value');
    if (!value?.trim()) return err("Paramètre 'value' requis");
    return ok({ type: detectType(value) });
  },

  'verify-siret': (p) => handleVerifySiret(p),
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


async function parseRequestBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.startsWith('multipart/form-data')) {
    try {
      const formData = await request.formData();
      const body: Record<string, unknown> = {};
      for (const [key, value] of formData.entries()) {
        if (typeof value === 'string') {
          body[key] = value;
        } else if (value instanceof File) {
          // On ne gère qu'un seul fichier image pour l'instant
          if (key === 'image' || key === 'file' || key === 'uploadedFile') {
            body['image'] = value;
          } else {
            // Si d'autres fichiers, on les ignore ou on les ajoute sous leur clé
            body[key] = value;
          }
        }
      }
      return body;
    } catch {
      return null;
    }
  }
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function checkCaptcha(body: Record<string, unknown>, ip: string): Promise<NextResponse | null> {
  const token = body['turnstileToken'];
  const requiresCaptcha = isAnalyzeBody(body) || isReportBody(body);
  if (requiresCaptcha) {
    if (!isTurnstileToken(token)) {
      return err('Captcha Turnstile requis.', 400);
    }
    const verification = await verifyTurnstileToken(token, ip);
    if (!verification.success) {
      return err('Captcha Turnstile invalide ou expiré.', 403);
    }
  }
  return null;
}

async function checkAdmin(action: string, ip: string): Promise<NextResponse | null> {
  if (ADMIN_POST_ACTIONS.has(action as PostAction)) {
    if (!(await isAdminRequest())) return err('Non autorisé.', 401);
    const adminRL = await applyRateLimit({ key: `admin:${ip}`, max: 5, windowMs: 60_000 });
    if (adminRL) return adminRL;
  }
  return null;
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  console.log('[API/analyze] POST called');
  try {
    await loadListsFromSupabase();
    const ip = getClientIp(request);
    const rateLimitResponse = await applyRateLimit({
      key: `analyze:${ip}`,
      max: 20,
      windowMs: 60_000,
    });
    if (rateLimitResponse) return rateLimitResponse;

    const body = await parseRequestBody(request);
    if (!body || !isRecord(body)) return err('Corps de requête invalide');

    const captchaRes = await checkCaptcha(body, ip);
    if (captchaRes) return captchaRes;

    const rawAction = body['action'] ?? 'analyze';
    const action = isPostAction(rawAction) ? rawAction : 'analyze';

    const adminRes = await checkAdmin(action, ip);
    if (adminRes) return adminRes;

    const handler = POST_HANDLERS[action];
    return await handler(body, ip);
  } catch (error: unknown) {
    console.error('Erreur API POST /analyze :', error);
    return err('Erreur interne du serveur', 500);
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    await loadListsFromSupabase();

    const ip = getClientIp(request);

    const rateLimitResponse = await applyRateLimit({
      key:      `analyze:${ip}`,
      max:      20,
      windowMs: 60_000,
    });
    if (rateLimitResponse) return rateLimitResponse;

    const params    = new URL(request.url).searchParams;
    const rawAction = params.get('action') ?? 'stats';

    if (!isGetAction(rawAction)) {
      return err(`Action non supportée : ${rawAction}`);
    }

    if (ADMIN_GET_ACTIONS.has(rawAction)) {
      if (!(await isAdminRequest())) return err('Non autorisé.', 401);
    }

    const handler = GET_HANDLERS[rawAction];
    return await handler(params);

  } catch (error: unknown) {
    console.error('Erreur API GET /analyze :', error);
    return err('Erreur interne du serveur', 500);
  }
}