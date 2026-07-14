/**
 * @file homoglyph.ts
 * Normalisation des caractères confusables et distance d'édition.
 *
 * Deux techniques d'usurpation de marque coexistent :
 *
 *  1. **Homoglyphes** — l'escroc remplace un caractère par un sosie visuel :
 *     `paypa1.com` (chiffre un), `аmazon.com` (« а » cyrillique U+0430),
 *     `micros0ft.com`. À l'œil nu le domaine est indiscernable de l'original.
 *     On les neutralise en réduisant chaque caractère à son « squelette » :
 *     tous les sosies d'une même lettre s'effondrent sur le même symbole, et la
 *     comparaison avec la marque devient une simple égalité.
 *
 *  2. **Typosquatting** — l'escroc altère légèrement l'orthographe :
 *     `arnazon.com`, `gogle.com`, `amazon-livraison.shop`. Le squelette ne suffit
 *     plus : on mesure une distance d'édition (Levenshtein) contre la marque.
 *
 * Les deux signaux sont complémentaires : le squelette attrape les substitutions
 * invisibles, la distance attrape les fautes de frappe volontaires.
 */

/**
 * Table de repli des caractères confusables vers leur forme canonique.
 * Couvre les chiffres-sosies, les majuscules ambiguës et les alphabets
 * cyrillique/grec les plus employés dans les attaques IDN.
 */
const CONFUSABLES: Readonly<Record<string, string>> = {
  // Chiffres imitant des lettres
  "0": "o",
  "1": "l",
  "3": "e",
  "4": "a",
  "5": "s",
  "6": "g",
  "7": "t",
  "8": "b",
  "9": "g",
  // Latin ambigu
  "|": "l",
  "!": "i",
  "$": "s",
  "@": "a",
  // Cyrillique
  а: "a",
  в: "b",
  е: "e",
  к: "k",
  м: "m",
  н: "h",
  о: "o",
  р: "p",
  с: "c",
  т: "t",
  у: "y",
  х: "x",
  і: "i",
  ѕ: "s",
  ј: "j",
  // Grec
  α: "a",
  β: "b",
  ε: "e",
  ι: "i",
  κ: "k",
  ο: "o",
  ρ: "p",
  σ: "o",
  τ: "t",
  υ: "u",
  χ: "x",
  ν: "v",
};

/**
 * Réduit une chaîne à son squelette : minuscules, accents retirés, caractères
 * confusables repliés sur leur forme canonique.
 *
 * `skeleton("paypa1")` et `skeleton("pаypal")` (avec « а » cyrillique) donnent
 * tous deux `"paypal"` — la comparaison avec la marque devient triviale.
 */
export function skeleton(value: string): string {
  const decomposed = value
    .toLowerCase()
    .normalize("NFKD")
    // Retire les diacritiques laissés par la décomposition NFKD
    .replaceAll(/[̀-ͯ]/g, "");

  let out = "";
  for (const char of decomposed) {
    out += CONFUSABLES[char] ?? char;
  }
  return out;
}

/**
 * Distance de Levenshtein, avec sortie anticipée dès que le coût minimal
 * possible dépasse `maxDistance` (on ne cherche jamais la valeur exacte au-delà
 * du seuil qui nous intéresse).
 *
 * Implémentation à deux lignes de matrice : O(n) en mémoire.
 */
export function levenshtein(a: string, b: string, maxDistance = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > maxDistance) return maxDistance + 1;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  let current = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    let rowMin = current[0];

    for (let j = 1; j <= b.length; j++) {
      const substitutionCost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1, // insertion
        previous[j] + 1, // suppression
        previous[j - 1] + substitutionCost, // substitution
      );
      if (current[j] < rowMin) rowMin = current[j];
    }

    // Toute la ligne dépasse déjà le seuil : la distance finale aussi.
    if (rowMin > maxDistance) return maxDistance + 1;

    [previous, current] = [current, previous];
  }

  return previous[b.length];
}

/** Résultat d'une comparaison à une marque protégée. */
export interface BrandMatch {
  readonly brand: string;
  /** `exact` : squelettes identiques (homoglyphe pur). `near` : distance 1–2. */
  readonly kind: "exact" | "near";
  readonly distance: number;
}

/**
 * Longueur minimale d'un libellé pour être comparé à une marque.
 *
 * En dessous, la distance d'édition n'a plus de valeur discriminante : sur des
 * libellés de 3–4 caractères, deux mots sans rapport (`lcl` / `lidl`, `free` /
 * `fnac`) sont mécaniquement « proches », ce qui génère des faux positifs.
 */
const MIN_LABEL_LENGTH = 5;

/**
 * Compare un libellé de domaine (ex. `paypa1-securite`) à une liste de marques
 * protégées et renvoie la correspondance la plus forte, ou `null`.
 *
 * Le libellé est aussi découpé sur les séparateurs (`-`, `_`, `.`) : les escrocs
 * noient très souvent la marque dans un domaine composé
 * (`paypal-verification.icu`, `amazon-livraison.shop`).
 */
export function matchBrand(
  label: string,
  brands: Iterable<string>,
): BrandMatch | null {
  const tokens = [label, ...label.split(/[-_.]/)].filter(
    (t) => t.length >= MIN_LABEL_LENGTH,
  );
  if (tokens.length === 0) return null;

  const skeletons = tokens.map(skeleton);
  let best: BrandMatch | null = null;

  for (const brand of brands) {
    if (brand.length < MIN_LABEL_LENGTH) continue;
    const brandSkeleton = skeleton(brand);

    for (const token of skeletons) {
      // Squelettes identiques : homoglyphe pur, signal le plus fort.
      if (token === brandSkeleton) {
        return { brand, kind: "exact", distance: 0 };
      }

      const distance = levenshtein(token, brandSkeleton, 2);
      if (distance >= 1 && distance <= 2) {
        if (best === null || distance < best.distance) {
          best = { brand, kind: "near", distance };
        }
      }
    }
  }

  return best;
}
