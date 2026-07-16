/**
 * @file rna.ts
 * Vérification des numéros RNA (Répertoire National des Associations) pour
 * les associations loi 1901.
 *
 * Contrairement au SIRET/SIREN, le RNA (format W + 9 chiffres) n'a pas de clé
 * de contrôle mathématique (pas de Luhn) : seule l'existence dans le registre
 * officiel fait foi. On réutilise l'API gouvernementale déjà intégrée pour le
 * SIRET (`recherche-entreprises.api.gouv.fr`, gratuite, sans clé) — elle
 * indexe aussi les associations et expose leur numéro RNA sous
 * `complements.identifiant_association` (source : base SIRENE).
 */

import type { RegexResult, RegexTrigger } from "./types";
import { SEVERITY_SCORES } from "./constants";
import { compareCompanyNames, type NameMatchResult } from "./siret";

// ─── Constantes ───────────────────────────────────────────────────────────────

const RNA_LENGTH = 9; // chiffres après le "W"

const RECHERCHE_ENTREPRISES_URL =
  "https://recherche-entreprises.api.gouv.fr/search" as const;

const GOV_TIMEOUT_MS = 8_000;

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

interface RawComplements {
  readonly identifiant_association?: string;
  readonly est_association?: boolean;
}

interface RawAssociation extends RawAdresse {
  readonly siren?: string;
  readonly nom_complet?: string;
  readonly nom_raison_sociale?: string;
  readonly etat_administratif?: string;
  readonly date_creation?: string;
  readonly nature_juridique?: string;
  readonly siege?: RawAdresse;
  readonly complements?: RawComplements;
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
    !("total_results" in value) || typeof value["total_results"] === "number";

  return hasValidResults && hasValidTotal;
}

function isRawAssociation(value: unknown): value is RawAssociation {
  if (!isRecord(value)) return false;

  const stringFields = [
    "siren",
    "nom_complet",
    "nom_raison_sociale",
    "etat_administratif",
    "date_creation",
    "nature_juridique",
  ] as const;

  for (const field of stringFields) {
    if (field in value && typeof value[field] !== "string") return false;
  }

  if ("complements" in value && !isRecord(value["complements"])) return false;

  return true;
}

// ─── Interface publique de vérification ────────────────────────────────────────

export interface RnaVerificationResult {
  readonly exists: boolean;
  readonly isActive: boolean;
  readonly associationName?: string;
  readonly associationAddress?: string;
  readonly creationDate?: string;
  readonly legalForm?: string;
  readonly siren?: string;
  readonly rna?: string;
  readonly error?: string;
  readonly nameMatch?: NameMatchResult;
}

// ─── Validation de format ─────────────────────────────────────────────────────

export function isRna(input: string): boolean {
  return /^W\d{9}$/i.test(input.trim().replaceAll(/\s+/g, ""));
}

// Tolère un espace après le "W", comme le formulaire le suggère à l'utilisateur
// (ex. "W 123456789") — sans ça, la moindre saisie naturelle échoue à
// l'extraction et l'analyse retombe silencieusement sur un résultat "safe".
const RNA_RE = /\bW\s?\d{9}\b/i;

export function extractRna(value: string): string | null {
  const match = RNA_RE.exec(value);
  if (match === null) return null;
  const cleaned = match[0].replaceAll(/\s+/g, "").toUpperCase();
  return cleaned.length === RNA_LENGTH + 1 ? cleaned : null;
}

export function containsRna(value: string): boolean {
  return extractRna(value) !== null;
}

export function formatRna(rna: string): string {
  return rna.replaceAll(/\s+/g, "").toUpperCase();
}

// ─── Construction de l'adresse ────────────────────────────────────────────────

function buildAddress(association: RawAssociation): string {
  const source: RawAdresse = association.siege ?? association;

  const parts: string[] = [
    String(source.numero_voie ?? ""),
    source.type_voie ?? "",
    source.libelle_voie ?? source.nom_voie ?? "",
    String(source.code_postal ?? ""),
    source.libelle_commune ?? source.commune ?? "",
  ].filter((part) => part.trim().length > 0);

  return parts.join(" ");
}

function buildFoundResult(
  association: RawAssociation,
  claimedName?: string,
): RnaVerificationResult {
  const officialName = association.nom_complet ?? association.nom_raison_sociale;

  const nameMatch: NameMatchResult | undefined =
    claimedName !== undefined &&
    claimedName.trim().length > 0 &&
    officialName !== undefined
      ? compareCompanyNames(claimedName.trim(), officialName)
      : undefined;

  return {
    exists: true,
    isActive: association.etat_administratif === "A",
    siren: association.siren,
    rna: association.complements?.identifiant_association,
    associationName: officialName,
    associationAddress: buildAddress(association),
    creationDate: association.date_creation,
    legalForm: association.nature_juridique,
    nameMatch,
  };
}

// ─── Parsing de la réponse ─────────────────────────────────────────────────────

async function parseGovResponse(
  response: Response,
  rna: string,
  claimedName?: string,
): Promise<RnaVerificationResult> {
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

  if (!isRawAssociation(firstResult)) {
    return {
      exists: false,
      isActive: false,
      error: "Données d'association inattendues dans la réponse API",
    };
  }

  // La recherche est un texte libre (pas un filtre exact) : on exige que le
  // RNA effectivement retourné corresponde bien au numéro demandé, sinon
  // l'API a simplement renvoyé le résultat le plus proche par pertinence
  // textuelle — pas la même association.
  if (firstResult.complements?.identifiant_association !== rna) {
    return { exists: false, isActive: false };
  }

  return buildFoundResult(firstResult, claimedName);
}

// ─── Vérification officielle (point d'entrée public) ──────────────────────────

export async function verifyRnaWithGov(
  rnaInput: string,
  claimedName?: string,
): Promise<RnaVerificationResult> {
  const rna = formatRna(rnaInput);

  if (!isRna(rna)) {
    return {
      exists: false,
      isActive: false,
      error: "Format invalide : attendu W suivi de 9 chiffres",
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => { controller.abort(); }, GOV_TIMEOUT_MS);

  try {
    const url = new URL(RECHERCHE_ENTREPRISES_URL);
    url.searchParams.set("q", rna);
    url.searchParams.set("page", "1");
    url.searchParams.set("per_page", "1");

    const response = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return await parseGovResponse(response, rna, claimedName);
  } catch (error: unknown) {
    clearTimeout(timeoutId);

    const isAbort = error instanceof DOMException && error.name === "AbortError";

    console.error("[rna] Erreur vérification RNA :", error);

    const timeoutMessage =
      `Délai dépassé (${GOV_TIMEOUT_MS / 1_000}s) — service indisponible`;

    let errorMessage: string;
    if (isAbort) {
      errorMessage = timeoutMessage;
    } else if (error instanceof Error) {
      errorMessage = error.message;
    } else {
      errorMessage = "Erreur inconnue lors de la vérification RNA";
    }

    return { exists: false, isActive: false, error: errorMessage };
  }
}

// ─── Analyse principale ───────────────────────────────────────────────────────

function buildRnaTrigger(extracted: string): RegexTrigger {
  return {
    type: "rna-found",
    pattern: "Numéro RNA détecté",
    match: extracted,
    severity: "low",
    description:
      `Numéro RNA ${extracted} détecté. Ce format n'a pas de clé de contrôle ` +
      `mathématique — seule une vérification auprès du Répertoire National des ` +
      `Associations permet de confirmer son existence réelle.`,
  };
}

export function analyzeRna(value: string): RegexResult {
  const extracted = extractRna(value);

  if (extracted === null) {
    return {
      score: 0,
      triggers: [],
      details: { rnaExtracted: null },
    };
  }

  const trigger = buildRnaTrigger(extracted);

  return {
    score: Math.min(100, SEVERITY_SCORES[trigger.severity]),
    triggers: [trigger],
    details: { rnaExtracted: extracted },
  };
}

// ─── Message d'avertissement ──────────────────────────────────────────────────

export function generateRnaWarningMessage(
  rna: string,
  govResult?: RnaVerificationResult,
): string {
  const formatted = formatRna(rna);

  if (!isRna(formatted)) {
    return `⚠️ Numéro invalide : ${formatted} ne respecte pas le format RNA (W suivi de 9 chiffres).`;
  }

  if (govResult?.error !== undefined) {
    return (
      `⚠️ Vérification impossible pour ${formatted} (${govResult.error}). ` +
      `Consultez manuellement associations.gouv.fr.`
    );
  }

  if (govResult?.exists === false) {
    return (
      `⚠️ ${formatted} est absent du Répertoire National des Associations. ` +
      `Il s'agit probablement d'un faux numéro ou d'une usurpation d'identité.`
    );
  }

  if (govResult?.isActive === false) {
    return `⚠️ ${formatted} correspond à une association dissoute. Méfiez-vous.`;
  }

  return "";
}
