/**
 * @file brand.ts
 * Détection d'usurpation de marque dans le CORPS d'un message.
 *
 * CE QUE CE MODULE AJOUTE
 * ───────────────────────
 * `regex.ts` sait déjà repérer un domaine qui *ressemble* à une marque
 * (typosquatting via distance d'édition). Mais il travaille sur un hôte : il
 * n'a rien à dire d'un message dont le texte invoque une marque.
 *
 * Or c'est exactement la forme dominante de l'hameçonnage : le texte dit
 * « DHL », le lien pointe ailleurs. Avant ce module, ce message ne déclenchait
 * quasiment rien —
 *
 *   « Votre colis DHL est bloqué : https://dhl-suivi-colis.xyz/payer »
 *
 * — parce que « dhl-suivi-colis » est trop loin de tout domaine connu pour la
 * distance d'édition, et que DHL ne figurait dans aucune liste. Seul le TLD
 * `.xyz` était relevé, en sévérité « faible ».
 *
 * TROIS SIGNAUX
 * ─────────────
 *  1. **Discordance marque/lien** — le texte invoque une marque, mais aucun
 *     lien ne pointe vers un domaine légitime de cette marque. C'est le signal
 *     le plus probant : une vraie notification DHL renvoie chez DHL.
 *  2. **Marque + raccourcisseur** — invoquer une marque tout en masquant la
 *     destination est structurellement incompatible avec une communication
 *     officielle.
 *  3. **Marques concurrentes** — deux transporteurs, ou deux banques, cités
 *     dans le même message. La Poste ne parle jamais de Chronopost dans un avis
 *     de livraison ; ce mélange trahit un gabarit d'escroquerie recyclé.
 *
 * PRÉCISION AVANT EXHAUSTIVITÉ
 * ────────────────────────────
 * Les noms ambigus sont volontairement exigeants : « Free » ne compte que dans
 * « Free Mobile » ou « freebox », « Orange » que qualifié d'un mot du domaine
 * télécom. Un nom de marque qui est aussi un mot courant (« la poste » vs « le
 * poste », « orange » le fruit) coûte plus cher en faux positifs qu'il ne
 * rapporte en détection.
 */

import type { RegexTrigger } from "./types";

// ─── Lexique ──────────────────────────────────────────────────────────────────

/**
 * Une catégorie sert au signal « marques concurrentes » : deux marques de la
 * même catégorie dans un seul message est anormal, deux catégories différentes
 * ne l'est pas (« payez votre colis avec PayPal » est plausible).
 */
export type BrandCategory = "carrier" | "bank" | "admin" | "tech" | "telecom";

export interface Brand {
  readonly id: string;
  readonly label: string;
  readonly category: BrandCategory;
  /** Motifs de détection dans le texte. Bornés aux frontières de mots. */
  readonly patterns: readonly RegExp[];
  /** Domaines apex légitimes. Un sous-domaine de ceux-ci est accepté. */
  readonly domains: readonly string[];
  /**
   * Jetons qui, trouvés dans un NOM DE DOMAINE, désignent la marque sans
   * ambiguïté possible — « dhl-suivi-colis.com » ne peut pas être une
   * coïncidence.
   *
   * Absent volontairement pour les marques dont le nom est aussi un mot
   * courant : « caf » rattraperait « cafe-de-paris.fr », « free »
   * « freelance-design.fr », « orange » « orange-mecanique.fr ». Sur ces
   * marques-là, la détection par domaine coûterait plus de faux positifs
   * qu'elle ne rapporterait.
   */
  readonly domainTokens?: readonly string[];
}

const BRANDS: readonly Brand[] = [
  // ── Transporteurs — la cible n°1 de l'hameçonnage grand public ──────────────
  {
    id: "laposte",
    label: "La Poste",
    category: "carrier",
    patterns: [/\bla\s+poste\b/iu, /\bcolissimo\b/iu],
    domains: ["laposte.fr", "laposte.net", "colissimo.fr"],
    domainTokens: ["laposte","colissimo","la-poste"],
  },
  {
    id: "chronopost",
    label: "Chronopost",
    category: "carrier",
    patterns: [/\bchronopost\b/iu],
    domains: ["chronopost.fr", "chronopost.com"],
    domainTokens: ["chronopost"],
  },
  {
    id: "dhl",
    label: "DHL",
    category: "carrier",
    patterns: [/\bdhl\b/iu],
    domains: ["dhl.com", "dhl.fr", "dhl.de"],
    domainTokens: ["dhl"],
  },
  {
    id: "ups",
    label: "UPS",
    category: "carrier",
    // « ups » majuscule uniquement : en minuscules le mot est trop ambigu
    // (interjection « oups », abréviations diverses).
    patterns: [/\bUPS\b/u],
    domains: ["ups.com", "ups.fr"],
  },
  {
    id: "fedex",
    label: "FedEx",
    category: "carrier",
    patterns: [/\bfedex\b/iu],
    domains: ["fedex.com", "fedex.fr"],
    domainTokens: ["fedex"],
  },
  {
    id: "mondialrelay",
    label: "Mondial Relay",
    category: "carrier",
    patterns: [/\bmondial\s*relay\b/iu],
    domains: ["mondialrelay.fr", "mondialrelay.com"],
    domainTokens: ["mondialrelay","mondial-relay"],
  },
  {
    id: "dpd",
    label: "DPD",
    category: "carrier",
    patterns: [/\bDPD\b/u],
    domains: ["dpd.fr", "dpd.com"],
  },
  {
    id: "gls",
    label: "GLS",
    category: "carrier",
    patterns: [/\bGLS\b/u],
    domains: ["gls-group.eu", "gls-group.com"],
  },
  {
    id: "tnt",
    label: "TNT",
    category: "carrier",
    patterns: [/\bTNT\s+(?:express|colis|livraison)\b/iu],
    domains: ["tnt.com", "tnt.fr"],
  },

  // ── Banques ────────────────────────────────────────────────────────────────
  {
    id: "credit-agricole",
    label: "Crédit Agricole",
    category: "bank",
    patterns: [/\bcr[ée]dit\s+agricole\b/iu],
    domains: ["credit-agricole.fr", "ca-paris.fr"],
    domainTokens: ["credit-agricole","creditagricole"],
  },
  {
    id: "bnp",
    label: "BNP Paribas",
    category: "bank",
    patterns: [/\bbnp\b/iu, /\bparibas\b/iu],
    domains: ["bnpparibas.fr", "bnpparibas.net", "mabanque.bnpparibas"],
    domainTokens: ["bnpparibas","bnp-paribas","paribas"],
  },
  {
    id: "societe-generale",
    label: "Société Générale",
    category: "bank",
    patterns: [/\bsoci[ée]t[ée]\s+g[ée]n[ée]rale\b/iu],
    domains: ["societegenerale.fr", "particuliers.sg.fr", "sg.fr"],
    domainTokens: ["societegenerale","societe-generale"],
  },
  {
    id: "lcl",
    label: "LCL",
    category: "bank",
    patterns: [/\bLCL\b/u],
    domains: ["lcl.fr"],
  },
  {
    id: "banque-postale",
    label: "La Banque Postale",
    category: "bank",
    patterns: [/\bbanque\s+postale\b/iu],
    domains: ["labanquepostale.fr"],
    domainTokens: ["labanquepostale","banque-postale"],
  },
  {
    id: "credit-mutuel",
    label: "Crédit Mutuel",
    category: "bank",
    patterns: [/\bcr[ée]dit\s+mutuel\b/iu],
    domains: ["creditmutuel.fr"],
    domainTokens: ["creditmutuel","credit-mutuel"],
  },
  {
    id: "caisse-epargne",
    label: "Caisse d'Épargne",
    category: "bank",
    patterns: [/\bcaisse\s+d['’]?\s*[ée]pargne\b/iu],
    domains: ["caisse-epargne.fr"],
    domainTokens: ["caisse-epargne","caissedepargne"],
  },
  {
    id: "banque-populaire",
    label: "Banque Populaire",
    category: "bank",
    patterns: [/\bbanque\s+populaire\b/iu],
    domains: ["banquepopulaire.fr"],
    domainTokens: ["banquepopulaire","banque-populaire"],
  },
  {
    id: "boursorama",
    label: "BoursoBank",
    category: "bank",
    patterns: [/\bboursorama\b/iu, /\bboursobank\b/iu],
    domains: ["boursorama.com", "boursobank.com"],
    domainTokens: ["boursorama","boursobank"],
  },

  // ── Administrations ────────────────────────────────────────────────────────
  {
    id: "ameli",
    label: "Assurance Maladie",
    category: "admin",
    patterns: [/\bameli\b/iu, /\bcpam\b/iu, /\bassurance\s+maladie\b/iu, /\bcarte\s+vitale\b/iu],
    domains: ["ameli.fr", "assurance-maladie.fr"],
    domainTokens: ["ameli","cpam"],
  },
  {
    id: "impots",
    label: "Impôts / DGFiP",
    category: "admin",
    patterns: [/\bimp[oô]ts\.gouv\b/iu, /\bdgfip\b/iu, /\bfinances\s+publiques\b/iu],
    domains: ["impots.gouv.fr", "dgfip.finances.gouv.fr"],
    domainTokens: ["impots","dgfip"],
  },
  {
    id: "caf",
    label: "CAF",
    category: "admin",
    patterns: [/\bCAF\b/u, /\ballocations\s+familiales\b/iu],
    domains: ["caf.fr"],
  },
  {
    id: "france-travail",
    label: "France Travail",
    category: "admin",
    patterns: [/\bfrance\s+travail\b/iu, /\bp[oô]le\s+emploi\b/iu],
    domains: ["francetravail.fr", "pole-emploi.fr"],
    domainTokens: ["francetravail","france-travail","pole-emploi","poleemploi"],
  },
  {
    id: "critair",
    label: "Crit'Air",
    category: "admin",
    patterns: [/\bcrit['’ ]?air\b/iu, /\bcertificat\s+qualit[eé]\s+de\s+l['’]air\b/iu],
    domains: ["certificat-air.gouv.fr"],
    domainTokens: ["critair", "certificat-air"],
  },
  {
    id: "antai",
    label: "ANTAI",
    category: "admin",
    patterns: [/\bANTAI\b/u, /\bamendes\.gouv\b/iu],
    domains: ["antai.gouv.fr", "amendes.gouv.fr"],
    domainTokens: ["antai"],
  },
  {
    id: "urssaf",
    label: "URSSAF",
    category: "admin",
    patterns: [/\burssaf\b/iu],
    domains: ["urssaf.fr"],
    domainTokens: ["urssaf"],
  },

  // ── Tech / marchands ───────────────────────────────────────────────────────
  {
    id: "amazon",
    label: "Amazon",
    category: "tech",
    patterns: [/\bamazon\b/iu],
    domains: ["amazon.fr", "amazon.com", "amazon.co.uk", "amazon.de"],
    domainTokens: ["amazon"],
  },
  {
    id: "paypal",
    label: "PayPal",
    category: "tech",
    patterns: [/\bpaypal\b/iu],
    domains: ["paypal.com", "paypal.fr"],
    domainTokens: ["paypal"],
  },
  {
    id: "microsoft",
    label: "Microsoft",
    category: "tech",
    patterns: [/\bmicrosoft\b/iu, /\boutlook\b/iu],
    domains: ["microsoft.com", "outlook.com", "live.com", "office.com"],
    domainTokens: ["microsoft"],
  },
  {
    id: "apple",
    label: "Apple",
    category: "tech",
    patterns: [/\bapple\b/iu, /\bicloud\b/iu],
    domains: ["apple.com", "icloud.com"],
    domainTokens: ["icloud"],
  },
  {
    id: "google",
    label: "Google",
    category: "tech",
    patterns: [/\bgoogle\b/iu, /\bgmail\b/iu],
    domains: ["google.com", "gmail.com", "google.fr"],
  },
  {
    id: "netflix",
    label: "Netflix",
    category: "tech",
    patterns: [/\bnetflix\b/iu],
    domains: ["netflix.com"],
    domainTokens: ["netflix"],
  },

  // ── Télécoms — noms ambigus, motifs volontairement qualifiés ───────────────
  {
    id: "orange",
    label: "Orange",
    category: "telecom",
    // « orange » seul est un fruit et une couleur : on exige un qualificatif
    // télécom, sinon chaque recette de cuisine deviendrait une usurpation.
    patterns: [
      /\borange\s+(?:mobile|internet|fibre|t[ée]l[ée]com|pro|business)\b/iu,
      /\bsosh\b/iu,
    ],
    domains: ["orange.fr", "sosh.fr"],
  },
  {
    id: "free",
    label: "Free",
    category: "telecom",
    // Même précaution : « free » est un mot anglais courant.
    patterns: [/\bfree\s+mobile\b/iu, /\bfreebox\b/iu],
    domains: ["free.fr", "mobile.free.fr"],
  },
  {
    id: "sfr",
    label: "SFR",
    category: "telecom",
    patterns: [/\bSFR\b/u],
    domains: ["sfr.fr"],
  },
  {
    id: "bouygues",
    label: "Bouygues Telecom",
    category: "telecom",
    patterns: [/\bbouygues\b/iu],
    domains: ["bouyguestelecom.fr"],
    domainTokens: ["bouyguestelecom","bouygues-telecom"],
  },
];

// ─── Détection ────────────────────────────────────────────────────────────────

/** Marques invoquées dans le texte. */
export function detectBrands(text: string): Brand[] {
  return BRANDS.filter((brand) => brand.patterns.some((re) => re.test(text)));
}

/** Hôte d'une URL, sans `www.`, ou null si l'URL est illisible. */
function hostOf(url: string): string | null {
  const candidate = /^[a-z]+:\/\//i.test(url) ? url : `https://${url}`;
  try {
    return new URL(candidate).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Vrai si `host` est un domaine légitime de `brand` (ou l'un de ses sous-domaines). */
export function isLegitimateHostFor(brand: Brand, host: string): boolean {
  return brand.domains.some((d) => host === d || host.endsWith(`.${d}`));
}

const SHORTENER_HOSTS = [
  "bit.ly", "tinyurl.com", "goo.gl", "t.co", "ow.ly",
  "is.gd", "cutt.ly", "rebrand.ly", "buff.ly", "shorturl.at",
];

function isShortener(host: string): boolean {
  return SHORTENER_HOSTS.some((s) => host === s || host.endsWith(`.${s}`));
}

/**
 * Poids AUTONOME de chaque signal, sur l'échelle 0–100 des scores de risque.
 *
 * Ces signaux ne sont pas des indices lexicaux à cumuler : ce sont des constats
 * vérifiables qui tiennent seuls. Ils sont donc évalués indépendamment du score
 * du message plutôt qu'ajoutés à lui — sans quoi l'atténuation « contexte
 * bénin » de `message.ts` (× 0,4 quand le texte n'offre ni lien, ni ordre, ni
 * menace) les écraserait : un avis de livraison mêlant DHL et Chronopost n'a
 * effectivement aucune « prise », et retombait pourtant sous le seuil d'alerte
 * alors que le mélange de marques suffit à le condamner.
 */
const STANDALONE_WEIGHTS: Readonly<Record<string, number>> = {
  // Un lien qui prétend être votre banque sans lui appartenir : « dangereux ».
  "brand-domain-mismatch": 60,
  "brand-shortened-link": 55,
  // Un domaine qui s'approprie le nom d'une marque : le constat le plus net
  // qu'on puisse faire sur une URL seule.
  "brand-in-domain": 70,
  // Plus faible : trahit un gabarit recyclé, mais sans destination à opposer.
  "conflicting-brands": 40,
  "health-sender-link-mismatch": 38,
  "brand-sender-prize-mismatch": 46,
  "health-portal-lookalike": 38,
};

/** Poids autonome d'un déclencheur de marque (0 s'il n'en a pas). */
export function standaloneWeightFor(triggerType: string): number {
  return STANDALONE_WEIGHTS[triggerType] ?? 0;
}

// ─── Marque usurpée dans le nom de domaine ────────────────────────────────────

/**
 * Partie enregistrable d'un hôte : « suivi.dhl-colis.co.uk » → « dhl-colis ».
 *
 * Approximation assumée : on prend l'avant-dernier label, sauf pour les
 * suffixes composés courants (`.co.uk`, `.com.br`…) où l'on remonte d'un cran.
 * Une vraie résolution demanderait la Public Suffix List ; l'écart ne concerne
 * que des TLD marginaux pour un service francophone.
 */
const COMPOUND_SUFFIXES = new Set(["co", "com", "gouv", "org", "net", "ac"]);

function registrableLabel(host: string): string {
  const parts = host.split(".");
  if (parts.length < 2) return host;
  const candidate = parts[parts.length - 2];
  if (parts.length >= 3 && COMPOUND_SUFFIXES.has(candidate)) {
    return parts[parts.length - 3];
  }
  return candidate;
}

/** Retire les diacritiques pour comparer « société » et « societe ». */
function deaccent(value: string): string {
  return value.normalize("NFD").replaceAll(/[̀-ͯ]/g, "");
}

/**
 * Vrai si le jeton de marque apparaît comme COMPOSANT du label, et non comme
 * simple fragment de lettres.
 *
 * C'est toute la différence entre « dhl-suivi-colis » (composant « dhl », donc
 * usurpation) et « methodhlab » (fragment « dhl » au milieu d'un mot, donc
 * coïncidence). Le découpage se fait sur les séparateurs usuels d'un nom de
 * domaine — tiret, souligné, chiffres.
 */
function labelContainsToken(label: string, token: string): boolean {
  const normalized = deaccent(label.toLowerCase());
  const target = deaccent(token.toLowerCase());

  // Jeton composé (« credit-agricole ») : on le cherche tel quel, entouré de
  // séparateurs ou de bornes.
  if (target.includes("-")) {
    return new RegExp(`(^|[^a-z0-9])${target}([^a-z0-9]|$)`).test(normalized);
  }

  return normalized.split(/[^a-z0-9]+|\d+/).filter(Boolean).includes(target);
}

/**
 * Repère un nom de domaine qui s'approprie une marque sans lui appartenir.
 *
 * C'était le plus gros angle mort du moteur. `regex.ts` ne détecte que la
 * ressemblance globale (distance d'édition ≤ 2), ce qui rate tout domaine qui
 * AJOUTE des mots autour de la marque — la forme la plus répandue :
 *
 *   credit-agricole-securite.com  ->   0/100  « aucun signe d'arnaque »
 *   dhl-suivi-colis.com           ->  10/100
 *
 * Les scores non nuls observés sur ces domaines ne venaient que de leur TLD
 * (`.xyz`, `.top`) : sur un `.com` neutre, l'usurpation passait inaperçue.
 */
export function detectBrandInHost(url: string): RegexTrigger | null {
  const host = hostOf(url);
  if (host === null) return null;

  const label = registrableLabel(host);
  // A near-copy of the named public health portal is a clue even when the mail
  // body or sender is missing. Restrict it to this service name, not generic health vocabulary.
  if (!isOfficialHealthHost(host) && /^monespaces{1,2}antes?$/.test(label.replaceAll("-", ""))) {
    return {
      type: "health-portal-lookalike",
      pattern: "public-health-portal-outside-official-domain",
      match: "",
      severity: "medium",
      description: "Le domaine ressemble à Mon espace santé, mais ne correspond pas au domaine officiel monespacesante.fr.",
    };
  }

  for (const brand of BRANDS) {
    if (!brand.domainTokens) continue;
    if (isLegitimateHostFor(brand, host)) return null;

    for (const token of brand.domainTokens) {
      if (!labelContainsToken(label, token)) continue;

      return {
        type: "brand-in-domain",
        pattern: "brand-token-in-registrable-label",
        match: host.substring(0, 100),
        severity: "critical",
        description:
          `Le domaine « ${host} » s'approprie le nom « ${brand.label} » sans ` +
          `lui appartenir — les domaines authentiques sont ${brand.domains.join(", ")}`,
      };
    }
  }

  return null;
}

const HEALTH_IDENTITY_DOMAINS = ["ameli.fr", "assurance-maladie.fr", "monespacesante.fr"];

function isOfficialHealthHost(host: string): boolean {
  return HEALTH_IDENTITY_DOMAINS.some(domain => host === domain || host.endsWith("." + domain));
}

/** Cross-check an explicit sender identity, not incidental brand mentions in the body. */
export function detectHealthSenderMismatch(
  context: Readonly<{ senderName?: string; senderEmail?: string }>,
  emailText: string,
  urls: readonly string[],
): RegexTrigger | null {
  const name = deaccent((context.senderName ?? "").normalize("NFKC"))
    .toLowerCase().replace(/[\p{P}\p{Z}\p{Cf}]/gu, "");
  const healthClaim = /^(?:(?:[il]nfos?)?ame[il][il]|cpam|assurancemaladie|monespacesante)$/.test(name);
  if (!healthClaim) return null;

  const senderDomain = /^[^@\s<>]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i
    .exec(context.senderEmail?.trim() ?? "")?.[1]?.toLowerCase();
  if (!senderDomain || isOfficialHealthHost(senderDomain)) return null;

  const normalizedText = deaccent(emailText.toLowerCase());
  if (!/\b(?:espace\s+assure|espace\s+sante|rembours(?:ement|er)|soins|carte\s+vitale)\b/.test(normalizedText)) return null;

  const hasOutsideDestination = urls.map(hostOf).some(host => host !== null && !isOfficialHealthHost(host));
  if (!hasOutsideDestination) return null;

  // This is a reason for caution, not proof that the email or link is fraudulent.
  return {
    type: "health-sender-link-mismatch",
    pattern: "declared-health-identity-vs-sender-and-destination",
    match: "",
    severity: "medium",
    description: "Le nom de l’expéditeur évoque l’Assurance Maladie, mais son adresse et un lien du message sont hors des domaines officiels.",
  };
}

// An explicit sender claim is not the same thing as mentioning the service in a message.
// Doctolib documents addresses on both these domains (patient and marketing messages).
const PRIZE_SENDER_IDENTITIES = [
  { name: "doctolib", label: "Doctolib", domains: ["doctolib.fr", "doctolib.com"] },
] as const;

export function detectBrandSenderPrizeMismatch(
  context: Readonly<{ senderName?: string; senderEmail?: string }>,
  emailText: string,
  urls: readonly string[],
): RegexTrigger | null {
  const name = (context.senderName ?? "").normalize("NFKC").trim().toLowerCase();
  const identity = PRIZE_SENDER_IDENTITIES.find((entry) => entry.name === name);
  if (!identity) return null;

  const matchesDomain = (host: string) => identity.domains.some(domain =>
    host === domain || host.endsWith("." + domain));
  const senderDomain = /^[^@\s<>]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/i
    .exec(context.senderEmail?.trim() ?? "")?.[1]?.toLowerCase();
  if (!senderDomain || matchesDomain(senderDomain)) return null;

  const text = deaccent(emailText.toLowerCase());
  const selection = /\b(?:selectionne(?:e|s|es)?|tirage\s+au\s+sort|gagnants?|gagnantes?|vous\s+avez\s+gagne)\b/;
  const reward = /\b(?:cadeaux?|recompenses?|lots?|prix\s+a\s+reclamer|(?:offrons|offrir)\s+un(?:e)?\s+kit)\b/;
  if (!selection.test(text) || !reward.test(text)) return null;
  if (!urls.map(hostOf).some(host => host !== null && !matchesDomain(host))) return null;

  return {
    type: "brand-sender-prize-mismatch",
    pattern: "claimed-brand-vs-sender-destination-and-prize",
    match: "",
    severity: "high",
    description: "Le nom de l’expéditeur indique " + identity.label +
      ", mais son adresse et un lien du message sont hors des domaines reconnus, et le message annonce un lot.",
  };
}

export interface BrandAnalysis {
  readonly brands: readonly Brand[];
  readonly triggers: readonly RegexTrigger[];
}

/**
 * Confronte les marques citées dans le texte aux liens qu'il transporte.
 *
 * @param text Corps du message.
 * @param urls URLs extraites du message (voir `extract.ts`).
 */
export function analyzeBrandUsage(
  text: string,
  urls: readonly string[],
): BrandAnalysis {
  const brands = detectBrands(text);
  if (brands.length === 0) return { brands: [], triggers: [] };

  const triggers: RegexTrigger[] = [];
  const hosts = urls.map(hostOf).filter((h): h is string => h !== null);

  // ── 1. Discordance marque / lien ───────────────────────────────────────────
  if (hosts.length > 0) {
    const consistent = hosts.some((host) =>
      brands.some((brand) => isLegitimateHostFor(brand, host)),
    );

    if (!consistent) {
      const shortened = hosts.filter(isShortener);
      const names = brands.map((b) => b.label).join(", ");

      if (shortened.length > 0) {
        triggers.push({
          type: "brand-shortened-link",
          pattern: "brand-vs-shortener",
          match: shortened[0].substring(0, 100),
          severity: "critical",
          description:
            `Le message se réclame de « ${names} » mais masque sa destination ` +
            `derrière un raccourcisseur (${shortened[0]}) — une communication ` +
            `officielle ne cache jamais son adresse`,
        });
      } else {
        triggers.push({
          type: "brand-domain-mismatch",
          pattern: "brand-vs-link-host",
          match: hosts[0].substring(0, 100),
          severity: "critical",
          description:
            `Le message se réclame de « ${names} » mais le lien mène à ` +
            `« ${hosts[0]} », qui ne lui appartient pas`,
        });
      }
    }
  }

  // ── 2. Marques concurrentes de même catégorie ──────────────────────────────
  const byCategory = new Map<BrandCategory, Brand[]>();
  for (const brand of brands) {
    const list = byCategory.get(brand.category) ?? [];
    list.push(brand);
    byCategory.set(brand.category, list);
  }

  for (const [category, list] of byCategory) {
    if (list.length < 2) continue;
    // Les catégories « tech » regroupent des acteurs qui coexistent
    // légitimement (« payez votre commande Amazon avec PayPal ») : seules les
    // catégories où deux marques s'excluent réellement sont retenues.
    if (category !== "carrier" && category !== "bank") continue;

    triggers.push({
      type: "conflicting-brands",
      pattern: "same-category-brands",
      match: list.map((b) => b.label).join(" + ").substring(0, 100),
      severity: "high",
      description:
        `Le message mêle ${list.length} ${category === "carrier" ? "transporteurs" : "banques"} ` +
        `concurrents (${list.map((b) => b.label).join(", ")}) — incohérent pour ` +
        `une communication authentique`,
    });
  }

  return { brands, triggers };
}
