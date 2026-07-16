/**
 * @file sanitize.ts
 * Sanitisation et validation stricte de toutes les entrées utilisateur.
 *
 * Toutes les valeurs passent par ce module AVANT toute analyse,
 * ce qui protège contre les injections, les attaques ReDoS et les
 * données malformées.
 */

import type { AnalyzableType, SanitizedString } from "./types";

// ─── Limites de taille ────────────────────────────────────────────────────────

const MAX_LENGTHS: Readonly<Record<AnalyzableType, number>> = {
  url:     2_048,
  email:     320,
  phone:      30,
  message: 10_000,
  text:    10_000,
  siret:      30,
  rna:        30,
  image:  8_000_000, // 8 Mo - corresponds to MAX_IMAGE_SIZE_BYTES in client code
};

// ─── Erreurs métier ───────────────────────────────────────────────────────────

export class SanitizationError extends Error {
  constructor(message: string, public readonly field: string) {
    super(message);
    this.name = "SanitizationError";
  }
}

// ─── API publique ─────────────────────────────────────────────────────────────

/**
 * Sanitise une entrée selon son type et retourne une SanitizedString.
 * Lance une SanitizationError si la valeur est invalide.
 */
/**
 * Caractères de largeur nulle et espaces exotiques.
 *
 * Technique d'évasion classique : l'escroc insère un caractère invisible au
 * milieu d'un mot déclencheur — `ur​gent`, `bit‍.ly` — qui s'affiche
 * exactement comme le mot d'origine chez la victime, mais ne correspond plus à
 * aucun de nos mots-clés ni de nos regex.
 *
 * Couvre : ZWSP, ZWNJ, ZWJ, LRM/RLM, marques directionnelles, BOM, joiners
 * mongols, et l'espace insécable étroit.
 */
const INVISIBLE_CHARS = /[​-‏‪-‮⁠-⁤⁪-⁯﻿᠎]/g;

/** Entités HTML les plus employées pour masquer un mot-clé (`&#117;rgent`). */
const HTML_ENTITY = /&(#x?[0-9a-f]+|[a-z]+);/gi;

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  sol: "/",
  colon: ":",
  period: ".",
};

function decodeHtmlEntities(value: string): string {
  return value.replaceAll(HTML_ENTITY, (match, body: string) => {
    const lower = body.toLowerCase();

    if (lower.startsWith("#x")) {
      const code = Number.parseInt(lower.slice(2), 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    if (lower.startsWith("#")) {
      const code = Number.parseInt(lower.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    return NAMED_ENTITIES[lower] ?? match;
  });
}

/**
 * Ramène une chaîne à la forme que la VICTIME voit réellement, avant toute
 * analyse.
 *
 * Sans cette étape, les regex et les mots-clés opèrent sur la forme *encodée*
 * du message, que l'escroc contrôle entièrement, au lieu de la forme *affichée*,
 * qui est la seule qui compte. Trois évasions triviales sont neutralisées ici :
 *
 *   - entités HTML       : `&#117;rgent`   → `urgent`
 *   - caractères invisibles : `ur​gent`  → `urgent`
 *   - variantes Unicode  : `ｕｒｇｅｎｔ` (pleine chasse) → `urgent`  (via NFKC)
 *
 * NFKC replie aussi les ligatures, exposants et lettres cerclées sur leur forme
 * canonique. Les homoglyphes d'autres alphabets (cyrillique, grec) ne sont pas
 * concernés — NFKC les préserve à dessein — et sont traités séparément par le
 * squelette de `homoglyph.ts`, qui a besoin de les voir intacts.
 */
function normalizeForAnalysis(value: string): string {
  return decodeHtmlEntities(value)
    .replaceAll(INVISIBLE_CHARS, "")
    .normalize("NFKC")
    // Caractères de contrôle (U+0000–U+001F sauf \t\n\r) : injection de null bytes.
    .replaceAll(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

export function sanitize(raw: string, type: AnalyzableType): SanitizedString {
  if (typeof raw !== "string") {
    throw new SanitizationError("La valeur doit être une chaîne de caractères.", "value");
  }

  const trimmed = raw.trim();

  if (trimmed.length === 0) {
    throw new SanitizationError("La valeur ne peut pas être vide.", "value");
  }

  const maxLen = MAX_LENGTHS[type];
  if (trimmed.length > maxLen) {
    throw new SanitizationError(
      `Valeur trop longue (max ${maxLen} caractères pour le type ${type}).`,
      "value",
    );
  }

  const sanitized = normalizeForAnalysis(trimmed);

  if (sanitized.length === 0) {
    throw new SanitizationError("La valeur ne contient aucun caractère exploitable.", "value");
  }

  return sanitized as SanitizedString;
}

/**
 * Sanitise un contexte optionnel (limité à 2 000 chars, moins critique).
 */
export function sanitizeContext(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  return normalizeForAnalysis(raw.trim().substring(0, 2_000));
}

/**
 * Vérifie si une chaîne dépasse la limite de temps d'exécution regex
 * en détectant les patterns qui pourraient provoquer un ReDoS.
 *
 * Règle simple : on refuse les chaînes contenant des répétitions
 * imbriquées pathologiques (> 200 répétitions d'un même caractère consécutif).
 */
export function isReDoSSafe(value: string): boolean {
  return !/(.)\1{200,}/.test(value);
}