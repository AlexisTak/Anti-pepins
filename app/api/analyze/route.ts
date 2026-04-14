/**
 * @file src/app/api/analyze/route.ts
 *
 * Sécurité v2 :
 *  - contextFields validés (clés allowlistées + longueur par champ)
 *  - emailLinks validés (format URL strict)
 *  - context limité à 5 000 caractères
 *  - getClientIp préfère CF-Connecting-IP
 *  - sanitizeContextFields isole les clés autorisées
 */

import { NextRequest, NextResponse } from "next/server";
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
} from "@/lib/analyzer";
import {
  verifyWithInsee,
  isValidLuhn,
  extractSiretOrSiren,
  formatSiret,
  generateWarningMessage,
} from "@/lib/analyzer/siret";
import type {
  AnalyzableType,
  AnalysisContextFields,
  AnalysisResult,
  ScamType,
} from "@/lib/analyzer";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";
import { isAdminRequest } from "@/lib/supabase/auth";
import { logAdminAction } from "@/lib/admin-audit";

// ─── Constantes ───────────────────────────────────────────────────────────────

const VALID_TYPES: ReadonlyArray<AnalyzableType> = [
  "url",
  "email",
  "message",
  "phone",
  "text",
  "siret",
];

const MAX_ANALYZED_LINKS   = 10;
const MAX_VALUE_LENGTH     = 10_000;
const MAX_CONTEXT_LENGTH   = 5_000;   // réduit de 50 000 → 5 000 (mitigation injection prompt)
const MAX_FIELD_LENGTH     = 500;     // longueur max par champ contextFields
const MAX_COMPANY_NAME_LEN = 200;

/**
 * Clés autorisées pour contextFields.
 * Toute clé absente de cette liste est silencieusement ignorée.
 */
const ALLOWED_CONTEXT_KEYS = new Set<keyof AnalysisContextFields>([
  "senderName",
  "senderEmail",
  "recipientEmail",
  "senderPhone",
  "platform",
  "subject",
]);

/** Regex stricte pour valider les URLs des emailLinks */
const URL_REGEX = /^https?:\/\/.{1,2000}$/;

const RISK_SCORE_MAP: ReadonlyArray<{
  readonly threshold: number;
  readonly risk: AnalysisResult["risk"];
}> = [
  { threshold: 20,  risk: "safe" },
  { threshold: 30,  risk: "low" },
  { threshold: 50,  risk: "suspicious" },
  { threshold: 70,  risk: "dangerous" },
  { threshold: 100, risk: "critical" },
];

const ADMIN_POST_ACTIONS = new Set<PostAction>(["manage-list", "import"]);

const ADMIN_GET_ACTIONS = new Set([
  "history",
  "reported",
  "blacklist",
  "whitelist",
  "export",
]);

// ─── Types des corps de requête ───────────────────────────────────────────────

type PostAction = "analyze" | "report" | "manage-list" | "import";
type GetAction =
  | "stats"
  | "history"
  | "reported"
  | "blacklist"
  | "whitelist"
  | "export"
  | "detect-type"
  | "verify-siret";

interface AnalyzeBody {
  readonly action?: PostAction;
  readonly type?: AnalyzableType;
  readonly value: string;
  readonly context?: string;
  readonly quick?: boolean;
  readonly contextFields?: AnalysisContextFields;
  readonly emailLinks?: string[];
  readonly claimedCompanyName?: string;
}

interface ReportBody {
  readonly action: "report";
  readonly analysisId: string;
  readonly details?: string;
}

interface ManageListBody {
  readonly action: "manage-list";
  readonly list: "blacklist" | "whitelist";
  readonly value: string;
  readonly type?: AnalyzableType;
  readonly reason?: string;
  readonly manageAction: "add" | "remove";
}

interface ImportBody {
  readonly action: "import";
  readonly data: string;
}

type PostBody = AnalyzeBody | ReportBody | ManageListBody | ImportBody;

// ─── TypeGuards ───────────────────────────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAnalyzeBody(body: PostBody): body is AnalyzeBody {
  if (!isRecord(body)) return false;
  return "value" in body && typeof body["value"] === "string";
}

function isReportBody(body: PostBody): body is ReportBody {
  if (!isRecord(body)) return false;
  return (
    body["action"] === "report" &&
    "analysisId" in body &&
    typeof body["analysisId"] === "string"
  );
}

function isManageListBody(body: PostBody): body is ManageListBody {
  if (!isRecord(body)) return false;
  return (
    body["action"] === "manage-list" &&
    typeof body["list"] === "string" &&
    typeof body["value"] === "string" &&
    typeof body["manageAction"] === "string"
  );
}

function isImportBody(body: PostBody): body is ImportBody {
  if (!isRecord(body)) return false;
  return body["action"] === "import" && typeof body["data"] === "string";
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
 * Filtre les contextFields reçus du client :
 *  - Seules les clés de ALLOWED_CONTEXT_KEYS sont conservées
 *  - Chaque valeur est tronquée à MAX_FIELD_LENGTH
 *  - Les valeurs non-string sont ignorées
 */
function sanitizeContextFields(
  raw: unknown,
): AnalysisContextFields {
  if (!isRecord(raw)) return {};

  const entries: Array<[keyof AnalysisContextFields, string]> = [];

  for (const key of ALLOWED_CONTEXT_KEYS) {
    const value = raw[key];
    if (typeof value === "string" && value.trim().length > 0) {
      entries.push([key, value.slice(0, MAX_FIELD_LENGTH)]);
    }
  }

  return Object.fromEntries(entries) as AnalysisContextFields;
}

// ─── Utilitaires ──────────────────────────────────────────────────────────────

function scoreToRisk(
  score: number,
): "safe" | "low" | "suspicious" | "dangerous" | "critical" {
  for (const { threshold, risk } of RISK_SCORE_MAP) {
    if (score <= threshold) return risk;
  }
  return "critical";
}

function extractLinksFromContext(context: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`[\]]+/g;
  return (context.match(urlRegex) ?? [])
    .map((link) => link.replace(/[.,;:!?)]+$/, ""))
    .filter((link) => link.length > 0);
}

async function analyzeContextLinks(
  links: string[],
): Promise<AnalysisResult[]> {
  const settled = await Promise.allSettled(
    links.map((link) => analyze({ type: "url", value: link })),
  );

  return settled
    .filter(
      (r): r is PromiseFulfilledResult<AnalysisResult> =>
        r.status === "fulfilled",
    )
    .map((r) => r.value);
}

function mergeWithSuspiciousLinks(
  result: AnalysisResult,
  suspiciousLinks: AnalysisResult[],
  allLinkResults: AnalysisResult[],
): AnalysisResult & {
  linkAnalysis: {
    url: string;
    risk: string;
    scamTypes: readonly string[];
    recommendation: string;
  }[];
} {
  const allScamTypes = new Set([
    ...result.scamTypes,
    ...suspiciousLinks.flatMap((r) => r.scamTypes),
  ]);

  const maxLinkScore = Math.max(
    ...suspiciousLinks.map((r) => r.score),
    0,
  );
  const adjustedScore = Math.max(result.score, maxLinkScore);

  return {
    ...result,
    score: adjustedScore,
    risk: scoreToRisk(adjustedScore),
    scamTypes: [...allScamTypes],
    triggers: [
      ...result.triggers,
      ...suspiciousLinks.map(
        (r) => `⚠️ Lien suspect détecté : ${r.inputValue}`,
      ),
    ],
    linkAnalysis: allLinkResults.map((r) => ({
      url: r.inputValue,
      risk: r.risk,
      scamTypes: r.scamTypes,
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

  if (inseeResult.error !== undefined) {
    return buildInseeErrorResult(result, inseeResult.error);
  }
  if (!inseeResult.exists) {
    return buildInseeNotFoundResult(result, extracted);
  }
  if (!inseeResult.isActive) {
    return buildInseeInactiveResult(result, inseeResult, extracted);
  }
  return buildInseeActiveResult(result, inseeResult);
}

function buildInseeErrorResult(
  result: AnalysisResult,
  errorMsg: string,
): AnalysisResult {
  return {
    ...result,
    triggers: [
      ...result.triggers,
      `⚠️ Vérification INSEE impossible (${errorMsg}) — résultat non définitif`,
    ],
    regex: {
      ...result.regex,
      details: {
        ...result.regex.details,
        inseeChecked: false,
        inseeError: errorMsg,
      },
    },
  };
}

function buildInseeNotFoundResult(
  result: AnalysisResult,
  extracted: string,
): AnalysisResult {
  const updatedScamTypes: ScamType[] = [
    ...new Set([...result.scamTypes, "impersonation" as ScamType]),
  ];

  return {
    ...result,
    score: Math.max(result.score, 75),
    risk: "dangerous",
    recommendation:
      "Ce numéro SIRET/SIREN n'existe pas dans le registre officiel. " +
      "Ne faites aucun paiement et ne communiquez aucune information personnelle.",
    actions: [
      "Ne payez rien et ne transmettez aucun document",
      "Signalez l'arnaque sur signal-arnaques.com",
      "Vérifiez sur annuaire-entreprises.data.gouv.fr",
      "Contactez la DGCCRF si vous avez déjà payé",
    ],
    scamTypes: updatedScamTypes,
    triggers: [
      ...result.triggers,
      `🚨 ${extracted} est introuvable dans le registre SIRENE — faux numéro très probable`,
    ],
    regex: {
      ...result.regex,
      details: {
        ...result.regex.details,
        inseeChecked: true,
        inseeExists: false,
        inseeActive: false,
      },
    },
  };
}

function buildInseeInactiveResult(
  result: AnalysisResult,
  inseeResult: Awaited<ReturnType<typeof verifyWithInsee>>,
  extracted: string,
): AnalysisResult {
  const updatedScamTypes: ScamType[] = [
    ...new Set([...result.scamTypes, "impersonation" as ScamType]),
  ];
  const companyLabel = inseeResult.companyName ?? extracted;
  const adjustedRisk: AnalysisResult["risk"] =
    result.score < 50 ? "suspicious" : result.risk;

  return {
    ...result,
    score: Math.max(result.score, 50),
    risk: adjustedRisk,
    recommendation:
      "Cette entreprise est inactive (fermée ou radiée du registre). " +
      "Un escroc pourrait utiliser ce numéro pour paraître légitime.",
    actions: [
      "Vérifiez l'identité réelle de votre interlocuteur",
      "Consultez annuaire-entreprises.data.gouv.fr pour les détails",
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
        inseeExists: true,
        inseeActive: false,
        companyName: inseeResult.companyName,
      },
    },
  };
}

function buildInseeActiveResult(
  result: AnalysisResult,
  inseeResult: Awaited<ReturnType<typeof verifyWithInsee>>,
): AnalysisResult {
  const companyLabel   = inseeResult.companyName ?? "inconnue";
  const nameMatch      = inseeResult.nameMatch;
  const hasMismatch    = nameMatch?.level === "mismatch";
  const hasPartialMatch = nameMatch?.level === "partial";

  let adjustedScore: number;
  if (hasMismatch)      { adjustedScore = Math.max(result.score, 70); }
  else if (hasPartialMatch) { adjustedScore = Math.max(result.score, 40); }
  else                  { adjustedScore = result.score; }

  let adjustedRisk: AnalysisResult["risk"];
  if (hasMismatch)                          { adjustedRisk = "dangerous"; }
  else if (hasPartialMatch && result.score < 40) { adjustedRisk = "suspicious"; }
  else                                       { adjustedRisk = result.risk; }

  const adjustedScamTypes: ScamType[] = hasMismatch
    ? [...new Set([...result.scamTypes, "impersonation" as ScamType])] as ScamType[]
    : [...result.scamTypes];

  const baseRecommendation =
    result.risk === "safe" && !hasMismatch && !hasPartialMatch
      ? `Numéro valide — entreprise "${companyLabel}" active dans le registre SIRENE.`
      : result.recommendation;

  const nameTrigger =
    nameMatch !== undefined && nameMatch.level !== "unchecked"
      ? [nameMatch.message]
      : [];

  return {
    ...result,
    score: adjustedScore,
    risk: adjustedRisk,
    scamTypes: adjustedScamTypes,
    recommendation: hasMismatch
      ? `Le nom d'entreprise fourni ne correspond pas au registre SIRENE. ` +
        `Ce numéro SIRET pourrait être utilisé pour usurper l'identité de "${companyLabel}". ` +
        `Ne faites aucun paiement et vérifiez l'identité de votre interlocuteur.`
      : baseRecommendation,
    actions: hasMismatch
      ? [
          `Vérifiez le vrai nom de l'entreprise sur annuaire-entreprises.data.gouv.fr`,
          "Ne payez rien et ne communiquez aucune information personnelle",
          "Signalez cette arnaque sur signal-arnaques.com",
          "Contactez la DGCCRF si vous avez déjà payé",
        ]
      : result.actions,
    triggers: [...result.triggers, ...nameTrigger],
    regex: {
      ...result.regex,
      details: {
        ...result.regex.details,
        inseeChecked: true,
        inseeExists: true,
        inseeActive: true,
        companyName: inseeResult.companyName,
        companyAddress: inseeResult.companyAddress,
        creationDate: inseeResult.creationDate,
        nameMatch: nameMatch ?? null,
      },
    },
  };
}

// ─── Handlers POST ────────────────────────────────────────────────────────────

async function handleAnalyze(body: PostBody): Promise<NextResponse> {
  if (!isAnalyzeBody(body)) {
    return err("Le champ 'value' est requis et doit être une chaîne");
  }

  if (body.value.length > MAX_VALUE_LENGTH) {
    return err(`Le contenu ne doit pas dépasser ${MAX_VALUE_LENGTH} caractères`);
  }

  // Limite réduite à 5 000 pour mitiger les injections de prompt
  if (body.context && body.context.length > MAX_CONTEXT_LENGTH) {
    return err(`Le contexte ne doit pas dépasser ${MAX_CONTEXT_LENGTH} caractères`);
  }

  const type = body.type ?? detectType(body.value);

  if (!VALID_TYPES.includes(type)) {
    return err(`Type invalide. Types acceptés : ${VALID_TYPES.join(", ")}`);
  }

  if (body.quick === true) {
    return ok(analyzeQuick(body.value, type), { quick: true });
  }

  // Sanitisation stricte des contextFields (clés allowlistées + troncature)
  const safeContextFields =
    body.contextFields !== undefined
      ? sanitizeContextFields(body.contextFields)
      : undefined;

  const hasContextFields =
    safeContextFields !== undefined &&
    Object.values(safeContextFields).some((v) => (v as string)?.trim());

  // Validation stricte des emailLinks (format URL requis)
  const safeEmailLinks = (body.emailLinks ?? [])
    .filter((l): l is string => typeof l === "string" && URL_REGEX.test(l.trim()))
    .map((l) => l.trim())
    .slice(0, MAX_ANALYZED_LINKS);

  // Troncature du claimedCompanyName
  const safeCompanyName = body.claimedCompanyName?.trim().slice(0, MAX_COMPANY_NAME_LEN);

  let result: AnalysisResult;
  try {
    result = await analyze({
      type,
      value: body.value,
      context: body.context,
      contextFields: hasContextFields ? safeContextFields : undefined,
    });
  } catch (error: unknown) {
    if (error instanceof SanitizationError) return err(error.message);
    throw error;
  }

  if (type === "siret") {
    result = await enrichSiretResult(result, body.value, safeCompanyName);
    await saveToHistory(result);
    return ok(result, { quick: false, aiConfigured: isAIConfigured() });
  }

  const explicitSet    = new Set(safeEmailLinks);
  const contextLinks   = body.context ? extractLinksFromContext(body.context) : [];
  const allLinks       = [
    ...safeEmailLinks,
    ...contextLinks.filter((l) => !explicitSet.has(l)),
  ].slice(0, MAX_ANALYZED_LINKS);

  if (allLinks.length === 0) {
    await saveToHistory(result);
    return ok(result, { quick: false, aiConfigured: isAIConfigured() });
  }

  const linkResults      = await analyzeContextLinks(allLinks);
  const suspiciousLinks  = linkResults.filter(
    (r) => r.risk !== "safe" && r.risk !== "low",
  );

  if (suspiciousLinks.length === 0) {
    const safeLinks = linkResults.map((r) => ({
      url: r.inputValue,
      risk: r.risk,
      scamTypes: r.scamTypes,
      recommendation: r.recommendation,
    }));
    await saveToHistory(result);
    return ok(
      { ...result, linkAnalysis: safeLinks },
      { quick: false, aiConfigured: isAIConfigured() },
    );
  }

  const mergedResult = mergeWithSuspiciousLinks(result, suspiciousLinks, linkResults);
  await saveToHistory(mergedResult);
  return ok(mergedResult, { quick: false, aiConfigured: isAIConfigured() });
}

async function handleReport(body: PostBody): Promise<NextResponse> {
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
      body.details ?? "Signalement utilisateur",
    );
  }

  return ok(null, { message: "Signalement enregistré avec succès" });
}

async function handleManageList(
  body: PostBody,
  ip: string,
): Promise<NextResponse> {
  if (!isManageListBody(body)) {
    return err("Les champs 'manageAction', 'list' et 'value' sont requis");
  }

  const { manageAction, list, value, reason = "Ajout manuel" } = body;
  const type = body.type ?? detectType(value);

  if (manageAction === "add") {
    const entry =
      list === "blacklist"
        ? await addToBlacklist(value, type, reason)
        : await addToWhitelist(value, type, reason);
    await logAdminAction("manage-list:add", value, { list, type, reason }, ip);
    return ok(entry, { message: `Ajouté à la ${list}` });
  }

  if (manageAction === "remove") {
    const removed =
      list === "blacklist"
        ? await removeFromBlacklist(value)
        : await removeFromWhitelist(value);
    await logAdminAction("manage-list:remove", value, { list, removed }, ip);
    return ok(null, {
      message: removed ? `Retiré de la ${list}` : "Élément non trouvé",
    });
  }

  return err(`Action non supportée : ${manageAction}`);
}

function handleImport(body: PostBody): NextResponse {
  if (!isImportBody(body)) {
    return err("Le champ 'data' est requis");
  }

  try {
    importDatabase(body.data);
    return ok(null, { message: "Base de données importée avec succès" });
  } catch {
    return err("Erreur lors de l'import de la base de données");
  }
}

// ─── Handlers GET ─────────────────────────────────────────────────────────────

async function handleVerifySiret(
  params: URLSearchParams,
): Promise<NextResponse> {
  const siretParam = params.get("siret");

  if (siretParam === null || siretParam.trim().length === 0) {
    return err("Paramètre 'siret' requis");
  }

  const extracted = extractSiretOrSiren(siretParam);

  if (extracted === null) {
    return err(
      "Format SIREN/SIRET invalide (doit contenir exactement 9 ou 14 chiffres)",
    );
  }

  const formatted   = formatSiret(extracted);
  const luhnValid   = isValidLuhn(extracted);
  const label       = extracted.length === 14 ? "SIRET" : "SIREN";
  const claimedName = params.get("companyName")?.slice(0, MAX_COMPANY_NAME_LEN) ?? undefined;

  if (!luhnValid) {
    return ok({
      siret: extracted,
      siretFormatted: formatted,
      label,
      luhnValid: false,
      inseeVerified: false,
      exists: false,
      isActive: false,
      companyName: null,
      companyAddress: null,
      creationDate: null,
      nameMatch: null,
      risk: "dangerous",
      message: `❌ ${formatted} : numéro mathématiquement invalide (Luhn échoué). Faux ${label} très probable.`,
      warning: generateWarningMessage(extracted),
    });
  }

  const inseeResult = await verifyWithInsee(extracted, claimedName);
  const { risk, message } = buildInseeVerdict(formatted, label, inseeResult);

  return ok({
    siret: extracted,
    siretFormatted: formatted,
    label,
    luhnValid: true,
    inseeVerified: inseeResult.exists && inseeResult.error === undefined,
    exists: inseeResult.exists,
    isActive: inseeResult.isActive,
    companyName: inseeResult.companyName ?? null,
    companyAddress: inseeResult.companyAddress ?? null,
    creationDate: inseeResult.creationDate ?? null,
    legalForm: inseeResult.legalForm ?? null,
    siren: inseeResult.siren ?? null,
    nameMatch: inseeResult.nameMatch ?? null,
    risk,
    message,
    warning: generateWarningMessage(extracted, inseeResult),
    error: inseeResult.error ?? null,
  });
}

function buildInseeVerdict(
  formatted: string,
  label: string,
  inseeResult: Awaited<ReturnType<typeof verifyWithInsee>>,
): { risk: "safe" | "low" | "suspicious" | "dangerous"; message: string } {
  if (inseeResult.error !== undefined) {
    return {
      risk: "low",
      message:
        `⚠️ ${formatted} : format ${label} valide, mais la vérification auprès du registre a échoué ` +
        `(${inseeResult.error}). Vérifiez manuellement sur annuaire-entreprises.data.gouv.fr.`,
    };
  }

  if (!inseeResult.exists) {
    return {
      risk: "dangerous",
      message:
        `❌ ${formatted} : numéro ${label} valide mathématiquement mais ABSENT du répertoire SIRENE. ` +
        `Il s'agit très probablement d'un faux numéro ou d'une usurpation d'identité.`,
    };
  }

  if (!inseeResult.isActive) {
    const company = inseeResult.companyName ?? formatted;
    return {
      risk: "suspicious",
      message:
        `⚠️ ${formatted} (${company}) : entreprise trouvée dans le registre mais INACTIVE ` +
        `(fermée ou radiée). Un escroc pourrait usurper son identité.`,
    };
  }

  const company = inseeResult.companyName ?? "inconnue";
  return {
    risk: "safe",
    message: `✅ ${formatted} : numéro ${label} valide — entreprise "${company}" active dans le registre SIRENE.`,
  };
}

// ─── Table des handlers GET ───────────────────────────────────────────────────

type GetHandler = (params: URLSearchParams) => NextResponse | Promise<NextResponse>;

const GET_HANDLERS: Readonly<Record<GetAction, GetHandler>> = {
  stats: () =>
    NextResponse.json({
      success: true,
      data: getDatabaseStats(),
      aiConfigured: isAIConfigured(),
    }),

  history: async (p) =>
    ok(await getHistory(Number.parseInt(p.get("limit") ?? "50", 10))),

  reported: (p) =>
    ok(getReportedScams(Number.parseInt(p.get("limit") ?? "50", 10))),

  blacklist: () => ok(getBlacklist()),
  whitelist: () => ok(getWhitelist()),
  export: async () => ok(await exportDatabase()),

  "detect-type": (p) => {
    const value = p.get("value");
    if (value === null || value.trim().length === 0) {
      return err("Paramètre 'value' requis");
    }
    return ok({ type: detectType(value) });
  },

  "verify-siret": (p) => handleVerifySiret(p),
};

// ─── Table des handlers POST ──────────────────────────────────────────────────

type PostHandler = (
  body: PostBody,
  ip: string,
) => NextResponse | Promise<NextResponse>;

function buildPostHandlers(ip: string): Readonly<Record<PostAction, PostHandler>> {
  return {
    analyze:       (body) => handleAnalyze(body),
    report:        (body) => handleReport(body),
    "manage-list": (body) => handleManageList(body, ip),
    import:        (body) => handleImport(body),
  };
}

// ─── Points d'entrée HTTP ─────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    await loadListsFromSupabase();

    const ip = getClientIp(request);
    const rl = await checkRateLimit(`analyze:${ip}`, {
      max: 20,
      windowMs: 60_000,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de requêtes. Veuillez réessayer dans une minute." },
        { status: 429 },
      );
    }

    const body     = (await request.json()) as PostBody;
    const action: PostAction = (body as AnalyzeBody).action ?? "analyze";
    const handlers = buildPostHandlers(ip);
    const handler  = handlers[action];

    if (handler === undefined) {
      return err(`Action non supportée : ${action}`);
    }

    if (ADMIN_POST_ACTIONS.has(action)) {
      if (!(await isAdminRequest())) {
        return err("Non autorisé.", 401);
      }
      const adminRl = await checkRateLimit(`admin:${ip}`, {
        max: 5,
        windowMs: 60_000,
      });
      if (!adminRl.allowed) {
        return NextResponse.json(
          { error: "Trop de requêtes admin." },
          { status: 429 },
        );
      }
    }

    return await handler(body, ip);
  } catch (error: unknown) {
    console.error("Erreur API POST /analyze :", error);
    return err("Erreur interne du serveur", 500);
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    await loadListsFromSupabase();

    const ip = getClientIp(request);
    const rl = await checkRateLimit(`analyze:${ip}`, {
      max: 20,
      windowMs: 60_000,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de requêtes. Veuillez réessayer dans une minute." },
        { status: 429 },
      );
    }

    const params   = new URL(request.url).searchParams;
    const action   = (params.get("action") ?? "stats") as GetAction;
    const handler  = GET_HANDLERS[action];

    if (handler === undefined) {
      return err(`Action non supportée : ${action}`);
    }

    if (ADMIN_GET_ACTIONS.has(action)) {
      if (!(await isAdminRequest())) {
        return err("Non autorisé.", 401);
      }
    }

    return await handler(params);
  } catch (error: unknown) {
    console.error("Erreur API GET /analyze :", error);
    return err("Erreur interne du serveur", 500);
  }
}