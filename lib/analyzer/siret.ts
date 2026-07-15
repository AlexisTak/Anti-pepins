/**
 * @file src/lib/analyzer/siret.ts
 * Ce module fournit des fonctions pour :
 * - Valider le format d'un SIRET/SIREN (longueur, Luhn)
 * - Extraire un SIRET/SIREN d'un texte
 * - Formater un SIRET/SIREN pour l'affichage
 * - Vérifier l'existence d'un SIRET/SIREN via l'API INSEE
 * - Comparer le nom d'entreprise fourni avec le nom officiel du registre
 * - Analyser un texte pour détecter des numéros SIRET/SIREN et évaluer leur risque
 */

import type { RegexResult, RegexTrigger, TriggerSeverity } from "./types";
import { SEVERITY_SCORES } from "./constants";

// ─── Constantes ───────────────────────────────────────────────────────────────

const SIREN_LENGTH = 9;
const SIRET_LENGTH = 14;

const RECHERCHE_ENTREPRISES_URL =
  "https://recherche-entreprises.api.gouv.fr/search" as const;

const INSEE_TIMEOUT_MS = 8_000;

// ─── Interfaces & types internes ──────────────────────────────────────────────

interface RawAdresse {
  readonly numero_voie?: string | number;
  readonly type_voie?: string;
  readonly libelle_voie?: string;
  readonly nom_voie?: string;
  readonly code_postal?: string | number;
  readonly libelle_commune?: string;
  readonly commune?: string;
}

interface RawEntreprise extends RawAdresse {
  readonly siren?: string;
  readonly siret?: string;
  readonly nom_complet?: string;
  readonly nom_raison_sociale?: string;
  readonly enseigne?: string;
  readonly etat_administratif?: string;
  readonly date_creation?: string;
  readonly nature_juridique?: string;
  readonly siege?: RawAdresse;
}

interface RawApiResponse {
  readonly results?: unknown[];
  readonly total_results?: number;
}

// ─── TypeGuards ───────────────────────────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isRawApiResponse(value: unknown): value is RawApiResponse {
  if (!isRecord(value)) return false;

  const hasValidResults =
    !("results" in value) || Array.isArray(value["results"]);

  const hasValidTotal =
    !("total_results" in value) ||
    typeof value["total_results"] === "number";

  return hasValidResults && hasValidTotal;
}

function isRawEntreprise(value: unknown): value is RawEntreprise {
  if (!isRecord(value)) return false;

  const stringFields = [
    "siren",
    "siret",
    "nom_complet",
    "nom_raison_sociale",
    "enseigne",
    "etat_administratif",
    "date_creation",
    "nature_juridique",
  ] as const;

  for (const field of stringFields) {
    if (field in value && typeof value[field] !== "string") {
      return false;
    }
  }

  return true;
}

// ─── Interface publique de vérification ───────────────────────────────────────

export type NameMatchLevel =
  | "exact"
  | "close"
  | "partial"
  | "mismatch"
  | "unchecked";

export interface NameMatchResult {
  readonly level: NameMatchLevel;
  readonly officialName: string;
  readonly claimedName: string;
  readonly similarity: number;
  readonly message: string;
}

export interface SiretVerificationResult {
  readonly exists: boolean;
  readonly isActive: boolean;
  readonly companyName?: string;
  readonly companyAddress?: string;
  readonly creationDate?: string;
  readonly legalForm?: string;
  readonly siren?: string;
  readonly siret?: string;
  readonly error?: string;
  readonly nameMatch?: NameMatchResult;
}

// ─── Validation de format ─────────────────────────────────────────────────────

export function isSiren(input: string): boolean {
  return input.replaceAll(/\D/g, "").length === SIREN_LENGTH;
}

export function isSiret(input: string): boolean {
  return input.replaceAll(/\D/g, "").length === SIRET_LENGTH;
}

export function detectSiretType(value: string): "siret" | "siren" | null {
  const cleaned = value.replaceAll(/\D/g, "");
  if (cleaned.length === SIRET_LENGTH) return "siret";
  if (cleaned.length === SIREN_LENGTH) return "siren";
  return null;
}

// ─── Algorithme de Luhn ───────────────────────────────────────────────────────

function computeLuhnSum(cleaned: string): number {
  let sum = 0;
  let shouldDouble = false;

  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = Number.parseInt(cleaned.charAt(i), 10);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum;
}

export function isValidLuhn(input: string): boolean {
  const cleaned = input.replaceAll(/\D/g, "");

  if (cleaned.length !== SIREN_LENGTH && cleaned.length !== SIRET_LENGTH) {
    return false;
  }

  if (cleaned.startsWith("356000000")) {
    const digitSum = cleaned
      .split("")
      .reduce((acc, d) => acc + Number.parseInt(d, 10), 0);
    return digitSum % 5 === 0;
  }

  return computeLuhnSum(cleaned) % 10 === 0;
}

// ─── Extraction ───────────────────────────────────────────────────────────────

// Tolère les séparateurs de groupes usuels (espace, point, tiret) qu'un
// utilisateur tape naturellement — ex. "123 456 789 00012" comme suggéré par
// le formulaire. Sans ça, l'extraction échoue silencieusement sur tout SIRET/
// SIREN saisi avec sa mise en forme habituelle et l'analyse retombe toujours
// sur un résultat "safe" par défaut (aucun numéro extrait = aucune vérification).
const SIRET_GROUPED_RE = /\b(\d{3}[.\-\s]?\d{3}[.\-\s]?\d{3}[.\-\s]?\d{5})\b/;
const SIREN_GROUPED_RE = /\b(\d{3}[.\-\s]?\d{3}[.\-\s]?\d{3})\b/;

export function extractSiret(value: string): string | null {
  const match = SIRET_GROUPED_RE.exec(value);
  if (match === null) return null;
  const cleaned = match[1].replaceAll(/\D/g, "");
  return cleaned.length === SIRET_LENGTH ? cleaned : null;
}

export function extractSiren(value: string): string | null {
  const match = SIREN_GROUPED_RE.exec(value);
  if (match === null) return null;
  const cleaned = match[1].replaceAll(/\D/g, "");
  return cleaned.length === SIREN_LENGTH ? cleaned : null;
}

export function extractSiretOrSiren(value: string): string | null {
  return extractSiret(value) ?? extractSiren(value);
}

export function containsSiret(value: string): boolean {
  return extractSiret(value) !== null;
}

export function containsSiren(value: string): boolean {
  return extractSiren(value) !== null;
}

export function containsSiretOrSiren(value: string): boolean {
  return containsSiret(value) || containsSiren(value);
}

// ─── Formatage ────────────────────────────────────────────────────────────────

export function formatSiret(siret: string): string {
  const c = siret.replaceAll(/\D/g, "");

  if (c.length === SIRET_LENGTH) {
    return `${c.slice(0, 3)} ${c.slice(3, 6)} ${c.slice(6, 9)} ${c.slice(9)}`;
  }

  if (c.length === SIREN_LENGTH) {
    return `${c.slice(0, 3)} ${c.slice(3, 6)} ${c.slice(6)}`;
  }

  return siret;
}

// ─── Comparaison de noms d'entreprise ────────────────────────────────────────

function normalizeCompanyName(name: string): string {
  const LEGAL_FORMS =
    /\b(?:sarl|sas|sasu|sa|sca|sci|sc|eurl|ei|ae|snc|scp|sep|gie|association|assoc)\b/gi;

  return name
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll(LEGAL_FORMS, "")
    .replaceAll(/[^a-z0-9\s]/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
}

function diceSimilarity(a: string, b: string): number {
  if (a === b) return 100;
  if (a.length < 2 || b.length < 2) return 0;

  const bigramsA = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) ?? 0) + 1);
  }

  let intersection = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigramsA.get(bg) ?? 0;
    if (count > 0) {
      intersection++;
      bigramsA.set(bg, count - 1);
    }
  }

  const totalBigrams = (a.length - 1) + (b.length - 1);
  return Math.round((2 * intersection) / totalBigrams * 100);
}

function buildMatchLevel(
  similarity: number,
  officialName: string,
  claimedName: string,
): { level: NameMatchLevel; message: string } {
  if (similarity === 100) {
    return {
      level: "exact",
      message: `✅ Le nom correspond exactement au registre SIRENE : "${officialName}".`,
    };
  }

  if (similarity >= 80) {
    return {
      level: "close",
      message:
        `✅ Le nom est très proche du nom officiel enregistré : "${officialName}". ` +
        `(vous avez saisi : "${claimedName}")`,
    };
  }

  if (similarity >= 50) {
    return {
      level: "partial",
      message:
        `⚠️ Le nom ressemble partiellement au nom officiel : "${officialName}". ` +
        `Vérifiez que vous contactez bien la bonne entreprise. ` +
        `(vous avez saisi : "${claimedName}")`,
    };
  }

  return {
    level: "mismatch",
    message:
      `🚨 Le nom ne correspond PAS au registre SIRENE. ` +
      `Nom officiel : "${officialName}" — Nom fourni : "${claimedName}". ` +
      `Ce numéro SIRET est peut-être utilisé pour usurper l'identité d'une autre entreprise.`,
  };
}

export function compareCompanyNames(
  claimedName: string,
  officialName: string,
): NameMatchResult {
  const normalizedClaimed  = normalizeCompanyName(claimedName);
  const normalizedOfficial = normalizeCompanyName(officialName);

  if (normalizedClaimed.length === 0 || normalizedOfficial.length === 0) {
    return {
      level: "unchecked",
      officialName,
      claimedName,
      similarity: 0,
      message: "Impossible de comparer les noms (données insuffisantes).",
    };
  }

  const scoreAB = diceSimilarity(normalizedClaimed, normalizedOfficial);
  const scoreBA = diceSimilarity(normalizedOfficial, normalizedClaimed);
  const similarity = Math.max(scoreAB, scoreBA);

  const { level, message } = buildMatchLevel(similarity, officialName, claimedName);

  return { level, officialName, claimedName, similarity, message };
}

// ─── Construction de l'adresse ────────────────────────────────────────────────

function buildAddress(entreprise: RawEntreprise): string {
  const source: RawAdresse = entreprise.siege ?? entreprise;

  const parts: string[] = [
    String(source.numero_voie ?? ""),
    source.type_voie ?? "",
    source.libelle_voie ?? source.nom_voie ?? "",
    String(source.code_postal ?? ""),
    source.libelle_commune ?? source.commune ?? "",
  ].filter((part) => part.trim().length > 0);

  return parts.join(" ");
}

function isSirenMatching(
  returned: string | undefined,
  requested: string,
): boolean {
  // Pas de SIREN retourné → on ne peut pas comparer, on laisse passer
  if (returned === undefined) return true;
  return returned === requested.slice(0, SIREN_LENGTH);
}

function buildFoundResult(
  entreprise: RawEntreprise,
  claimedName?: string,
): SiretVerificationResult {
  const officialName =
    entreprise.nom_complet ??
    entreprise.nom_raison_sociale ??
    entreprise.enseigne;

  const nameMatch: NameMatchResult | undefined =
    claimedName !== undefined &&
    claimedName.trim().length > 0 &&
    officialName !== undefined
      ? compareCompanyNames(claimedName.trim(), officialName)
      : undefined;

  return {
    exists: true,
    isActive: entreprise.etat_administratif === "A",
    siren: entreprise.siren,
    siret: entreprise.siret,
    companyName: officialName,
    companyAddress: buildAddress(entreprise),
    creationDate: entreprise.date_creation,
    legalForm: entreprise.nature_juridique,
    nameMatch,
  };
}

// ─── Parsing de la réponse INSEE ──────────────────────────────────────────────

async function parseInseeResponse(
  response: Response,
  cleaned: string,
  claimedName?: string,
): Promise<SiretVerificationResult> {
  if (response.status === 404) {
    return { exists: false, isActive: false };
  }

  if (!response.ok) {
    return {
      exists: false,
      isActive: false,
      error: `Erreur API data.gouv.fr : HTTP ${response.status}`,
    };
  }

  const rawData: unknown = await response.json();

  if (!isRawApiResponse(rawData)) {
    return {
      exists: false,
      isActive: false,
      error: "Réponse inattendue de l'API data.gouv.fr (structure invalide)",
    };
  }

  const { results, total_results } = rawData;

  if (results === undefined || results.length === 0 || total_results === 0) {
    return { exists: false, isActive: false };
  }

  const firstResult = results[0];

  if (!isRawEntreprise(firstResult)) {
    return {
      exists: false,
      isActive: false,
      error: "Données d'entreprise inattendues dans la réponse API",
    };
  }

  if (!isSirenMatching(firstResult.siren, cleaned)) {
    return { exists: false, isActive: false };
  }

  return buildFoundResult(firstResult, claimedName);
}

// ─── Vérification INSEE (point d'entrée public) ───────────────────────────────

export async function verifyWithInsee(
  siretOrSiren: string,
  claimedName?: string,
  // Paramètre conservé pour rétro-compatibilité — API 100 % publique, clé inutilisée
  _apiKey?: string,
): Promise<SiretVerificationResult> {
  const cleaned = siretOrSiren.replaceAll(/\D/g, "");

  if (cleaned.length !== SIREN_LENGTH && cleaned.length !== SIRET_LENGTH) {
    return {
      exists: false,
      isActive: false,
      error: "Format invalide : 9 chiffres pour SIREN ou 14 pour SIRET",
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => { controller.abort(); }, INSEE_TIMEOUT_MS);

  try {
    const url = new URL(RECHERCHE_ENTREPRISES_URL);
    url.searchParams.set("q", cleaned);
    url.searchParams.set("page", "1");
    url.searchParams.set("per_page", "1");

    const response = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return await parseInseeResponse(response, cleaned, claimedName);
  } catch (error: unknown) {
    clearTimeout(timeoutId);

    const isAbort =
      error instanceof DOMException && error.name === "AbortError";

    console.error("[siret] Erreur vérification INSEE :", error);

    const timeoutMessage =
      `Délai dépassé (${INSEE_TIMEOUT_MS / 1_000}s) — service INSEE temporairement indisponible`;

    let errorMessage: string;
    if (isAbort) {
      errorMessage = timeoutMessage;
    } else if (error instanceof Error) {
      errorMessage = error.message;
    } else {
      errorMessage = "Erreur inconnue lors de la vérification INSEE";
    }

    return {
      exists: false,
      isActive: false,
      error: errorMessage,
    };
  }
}

// ─── Patterns regex contextuels ───────────────────────────────────────────────

interface SiretPattern {
  readonly re: RegExp;
  readonly severity: TriggerSeverity;
  readonly description: string;
  readonly type: string;
}

const SIRET_PATTERNS: ReadonlyArray<SiretPattern> = [
  {
    re: /\b(?:siren|siret|r[ée]f[\s.-]?num[\s.-]?)[:\s.-]?\s*\d{9,14}\b/i,
    severity: "medium",
    description: "SIREN/SIRET présenté comme preuve de légitimité",
    type: "siret-legitimacy-claim",
  },
  {
    re: /\b(?:entreprise\s+s[eé]rieuse|soci[eé]t[eé]\s+fiable|commerce\s+agr[eé]é)[^.]*\d{9,14}\b/i,
    severity: "medium",
    description: "SIREN/SIRET associé à une affirmation de confiance",
    type: "siret-trust-manipulation",
  },
  {
    re: /\b(?:vente|achat|paiement|commande|livraison)[^.]*\b\d{14}\b/i,
    severity: "low",
    description: "Numéro type SIRET dans contexte commercial (vérification INSEE conseillée)",
    type: "siret-commercial-context",
  },
];

// ─── Analyse principale ───────────────────────────────────────────────────────

function buildSiretTrigger(extracted: string, luhnOk: boolean): RegexTrigger {
  const label = extracted.length === SIRET_LENGTH ? "SIRET" : "SIREN";

  if (luhnOk) {
    return {
      type: "siret-found",
      pattern: `Numéro ${label} détecté`,
      match: extracted,
      severity: "low",
      description:
        `Numéro ${label} ${extracted} : format mathématique valide (Luhn ✓). ` +
        `Une vérification auprès du registre SIRENE est nécessaire pour confirmer l'existence réelle.`,
    };
  }

  return {
    type: "invalid-siret-luhn",
    pattern: "Échec de la vérification mathématique (Luhn)",
    match: extracted,
    severity: "high",
    description:
      `Numéro ${label} invalide (${extracted}) : ne passe pas la vérification de Luhn. ` +
      `Il s'agit très probablement d'un faux numéro inventé de toutes pièces.`,
  };
}

export function analyzeSiret(value: string): RegexResult {
  const triggers: RegexTrigger[] = [];
  let totalScore = 0;

  const extracted = extractSiret(value) ?? extractSiren(value);

  if (extracted !== null) {
    const luhnOk = isValidLuhn(extracted);
    const trigger = buildSiretTrigger(extracted, luhnOk);
    triggers.push(trigger);
    totalScore += SEVERITY_SCORES[trigger.severity];
  }

  for (const { re, severity, description, type } of SIRET_PATTERNS) {
    const match = re.exec(value);
    if (match !== null) {
      triggers.push({
        type,
        pattern: re.source.slice(0, 60),
        match: match[0].slice(0, 120),
        severity,
        description,
      });
      totalScore += SEVERITY_SCORES[severity];
    }
  }

  const luhnValid = extracted !== null ? isValidLuhn(extracted) : null;

  return {
    score: Math.min(100, totalScore),
    triggers,
    details: {
      siretExtracted: extracted,
      formatValid:
        extracted !== null
          ? extracted.length === SIRET_LENGTH || extracted.length === SIREN_LENGTH
          : null,
      luhnValid,
      patternsTested: SIRET_PATTERNS.length,
    },
  };
}

// ─── Message d'avertissement ──────────────────────────────────────────────────

export function generateWarningMessage(
  siret: string,
  inseeResult?: SiretVerificationResult,
): string {
  const formatted = formatSiret(siret);
  const cleaned = siret.replaceAll(/\D/g, "");

  if (cleaned.length !== SIREN_LENGTH && cleaned.length !== SIRET_LENGTH) {
    return (
      `⚠️ Numéro invalide : ${formatted} n'a pas le bon nombre de chiffres ` +
      `(attendu 9 pour SIREN ou 14 pour SIRET).`
    );
  }

  if (!isValidLuhn(cleaned)) {
    return (
      `⚠️ Numéro mathématiquement invalide : ${formatted} ne passe pas la ` +
      `vérification de Luhn. Il s'agit très probablement d'un faux numéro.`
    );
  }

  if (inseeResult?.error !== undefined) {
    return (
      `⚠️ Vérification impossible pour ${formatted} (${inseeResult.error}). ` +
      `Consultez manuellement annuaire-entreprises.data.gouv.fr.`
    );
  }

  if (inseeResult?.exists === false) {
    return (
      `⚠️ ${formatted} est absent du répertoire SIRENE. ` +
      `Il s'agit probablement d'un faux numéro ou d'une usurpation d'identité.`
    );
  }

  if (inseeResult?.isActive === false) {
    return (
      `⚠️ ${formatted} correspond à une entreprise fermée ou radiée du registre. ` +
      `Méfiez-vous.`
    );
  }

  return "";
}