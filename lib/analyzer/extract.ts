/**
 * @file extract.ts
 * Extraction des entités (URL, email, téléphone) contenues dans un texte libre.
 *
 * Un SMS d'hameçonnage est un message ET une URL. Jusqu'ici seule la couche
 * « mots-clés » s'appliquait aux messages : l'URL qu'ils transportaient — le
 * seul élément réellement dangereux — n'était jamais soumise au pipeline
 * d'analyse d'URL (punycode, typosquatting, TLD à risque, blacklist…).
 *
 * On extrait donc les entités du corps du message pour les analyser chacune avec
 * l'analyseur qui leur correspond, et fusionner les verdicts.
 */

import { parse as parseDomain } from "tldts";

/**
 * URL avec schéma explicite, ou domaine nu suivi d'un chemin/TLD plausible.
 *
 * La seconde alternative est nécessaire : les SMS d'arnaque omettent très
 * souvent le `https://` (« rendez-vous sur laposte-colis.top/pay »).
 */
const URL_IN_TEXT_RE =
  /\bhttps?:\/\/[^\s<>"')\]]+|\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?:\/[^\s<>"')\]]*)?/gi;

const EMAIL_IN_TEXT_RE = /\b[^\s@<>()[\]]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+\b/gi;

/**
 * Numéro de téléphone français ou international.
 *
 * Exige au moins 8 chiffres et une ponctuation d'appel plausible, pour éviter de
 * ramasser les montants, les numéros de facture et les dates.
 */
const PHONE_IN_TEXT_RE =
  /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{1,4}\)[\s.-]?)?\d{2,4}(?:[\s.-]\d{2,4}){2,4}|\b0\d{9}\b|\b\+\d{10,14}\b/g;

/**
 * Un domaine nu n'est retenu que si son extension existe RÉELLEMENT dans la
 * Public Suffix List.
 *
 * Une simple règle « au moins deux caractères après le point » prend « .merci »
 * pour un TLD et transforme la ponctuation collée d'une phrase
 * (« Bonjour.Merci de votre réponse ») en URL fantôme. Interroger la vraie liste
 * des suffixes est à la fois plus simple et exact — et se met à jour tout seul
 * quand l'ICANN délègue de nouvelles extensions.
 */
function hasRealPublicSuffix(host: string): boolean {
  const parsed = parseDomain(host);
  return parsed.domain !== null && parsed.isIcann === true;
}

export interface ExtractedEntities {
  readonly urls: readonly string[];
  readonly emails: readonly string[];
  readonly phones: readonly string[];
}

function dedupe(values: readonly string[], limit: number): string[] {
  return Array.from(new Set(values.map((v) => v.trim()))).slice(0, limit);
}

/**
 * Extrait les URLs, emails et numéros d'un texte libre.
 *
 * Le nombre d'entités est plafonné : un message peut en contenir des centaines
 * (liste de contacts collée, spam massif), et chacune déclenche une analyse.
 */
export function extractEntities(text: string, limitPerType = 5): ExtractedEntities {
  const emailMatches = Array.from(text.matchAll(EMAIL_IN_TEXT_RE));
  const emails = dedupe(emailMatches.map((match) => match[0]), limitPerType);

  // Exclure les positions des emails, pas leurs domaines : le même domaine
  // peut apparaître plus loin comme un vrai lien. Inclure aussi les emails
  // au-delà du quota pour ne pas inventer des URLs à partir de leurs domaines.
  const rawUrls = Array.from(text.matchAll(URL_IN_TEXT_RE)).filter((match) => {
    const candidate = match[0];
    const lower = candidate.toLowerCase();

    if (lower.startsWith("http")) return true;

    if (emailMatches.some((email) =>
      match.index >= email.index && match.index < email.index + email[0].length
    )) return false;

    // Domaine nu : on écarte les fragments qui sont en réalité la partie droite
    // d'un email déjà extrait, et la ponctuation collée d'une phrase.
    const host = lower.split(/[/?#]/)[0] ?? "";
    return hasRealPublicSuffix(host);
  }).map((match) => match[0].replace(/[.,;!:]+$/, ""));

  const phones = (text.match(PHONE_IN_TEXT_RE) ?? []).filter(
    (p) => p.replaceAll(/\D/g, "").length >= 8,
  );

  return {
    urls: dedupe(rawUrls, limitPerType),
    emails,
    phones: dedupe(phones, limitPerType),
  };
}
