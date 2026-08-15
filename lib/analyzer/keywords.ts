/**
 * @file keywords.ts
 * Recherche de mots-clés respectant les frontières de mots.
 *
 * POURQUOI CE MODULE EXISTE
 * ─────────────────────────
 * Les listes de mots-clés de `message.ts` étaient testées avec
 * `texte.includes(motClé)`, une recherche de sous-chaîne aveugle aux
 * frontières de mots. Sur du français, c'est une fabrique à faux positifs :
 *
 *   « Al*or*s on se voit encore demain pour ter*mine*r le dossier »
 *      → mots-clés "or" et "mine" du groupe romance → message étiqueté
 *        « arnaque sentimentale ».
 *
 * Le score restait bas (l'atténuation « contexte bénin » le rattrapait), donc
 * le corpus de non-régression ne voyait rien — mais `scamTypes` est affiché à
 * l'utilisateur, qui lisait donc « arnaque sentimentale » sur un message
 * parfaitement anodin.
 *
 * LES FRONTIÈRES
 * ──────────────
 * `\b` de JavaScript est ASCII : il considère « é » comme un séparateur, donc
 * `\bcode\b` matcherait « dé|coder ». On utilise donc des lookarounds sur
 * `\p{L}` (toute lettre Unicode), qui traitent correctement les accents.
 *
 * LES FLEXIONS
 * ────────────
 * Une frontière stricte des deux côtés ferait perdre « urgent*e* » et
 * « colis*s* ». On autorise donc un suffixe de flexion court — mais seulement
 * pour les mots-clés d'au moins 4 caractères : sur « or », un suffixe de 3
 * lettres rattraperait « or|dre », ce qui recréerait le bug qu'on corrige.
 */

/** Suffixes de flexion tolérés (pluriel, féminin) sur les mots-clés longs. */
const INFLECTION_SUFFIX = "(?:s|e|es|x)?";

/** En-deçà de cette longueur, aucun suffixe n'est toléré (« or », « rib »…). */
const MIN_LENGTH_FOR_INFLECTION = 4;

const LETTER_BOUNDARY_BEFORE = "(?<![\\p{L}\\p{N}_])";
const LETTER_BOUNDARY_AFTER = "(?![\\p{L}\\p{N}_])";

function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Compile un mot-clé en expression régulière bornée aux frontières de mots.
 * Les expressions sont mises en cache : les listes de mots-clés sont
 * constantes et parcourues à chaque analyse.
 */
const cache = new Map<string, RegExp>();

function compile(keyword: string): RegExp {
  const cached = cache.get(keyword);
  if (cached) return cached;

  const suffix =
    keyword.length >= MIN_LENGTH_FOR_INFLECTION ? INFLECTION_SUFFIX : "";

  const re = new RegExp(
    `${LETTER_BOUNDARY_BEFORE}${escapeRegExp(keyword)}${suffix}${LETTER_BOUNDARY_AFTER}`,
    "iu",
  );
  cache.set(keyword, re);
  return re;
}

/** Vrai si `keyword` apparaît dans `text` comme mot entier (flexions admises). */
export function containsKeyword(text: string, keyword: string): boolean {
  return compile(keyword).test(text);
}

/** Sous-ensemble de `keywords` réellement présents dans `text`. */
export function matchedKeywords(
  text: string,
  keywords: readonly string[],
): string[] {
  return keywords.filter((kw) => containsKeyword(text, kw));
}

/** Vrai dès qu'au moins un mot-clé de la liste est présent. */
export function containsAnyKeyword(
  text: string,
  keywords: readonly string[],
): boolean {
  return keywords.some((kw) => containsKeyword(text, kw));
}
