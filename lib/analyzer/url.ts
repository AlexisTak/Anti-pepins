/**
 * @file url.ts
 * Analyse structurelle des URLs pour détecter le phishing et le domain spoofing.
 */

import { parse as parseDomain } from "tldts";

import type { RegexResult, ScamType } from "./types";
import { analyzeWithRegex } from "./regex";
import { TRUSTED_DOMAINS, KNOWN_SCAM_DOMAINS } from "./constants";
import { matchBrand, type BrandMatch } from "./homoglyph";

// ─── Services de raccourcissement connus ──────────────────────────────────────

const SHORTENER_HOSTS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl",
  "ow.ly", "is.gd", "cutt.ly", "rebrand.ly",
  "shorturl.at", "tiny.cc", "rb.gy", "v.gd",
  "clck.ru", "qr.ae", "surl.li", "shortcm.li",
  "lnkd.in", "buff.ly", "adf.ly", "bc.vc",
  "ouo.io", "za.gl", "mcaf.ee", "cli.gs",
]);

export function isKnownShortenerHost(hostname: string): boolean {
  return SHORTENER_HOSTS.has(hostname.toLowerCase().replace(/\.$/, ""));
}

// ─── Sous-domaines qui usurpent des marques connues ───────────────────────────

const BRAND_SUBDOMAIN_KEYWORDS = [
  "paypal", "amazon", "google", "apple", "microsoft",
  "facebook", "netflix", "impots", "ameli", "laposte",
  "caf", "cpam", "colissimo", "chronopost", "dhl",
  "ups", "fedex", "ebay", "instagram", "whatsapp",
  "boursorama", "credit-agricole", "bnp", "societe-generale",
  "banque-populaire", "caisse-epargne", "lcl", "hsbc",
] as const;

/**
 * Ancre chaque mot-clé en début de mot (`\b`) : un simple `includes()`
 * confondait `ups` avec `backups`/`groups`/`pickups`, et `caf` avec `cafe` en
 * fin de sous-domaine (`cafe.example.com`) — de faux positifs sur des
 * sous-domaines parfaitement anodins. L'ancre de fin est volontairement omise :
 * un escroc accole souvent la marque à un suffixe sans séparateur
 * (`paypalverify`, `amazonsupport`), et ce sont ces cas qu'on veut continuer à
 * détecter.
 */
const BRAND_SUBDOMAIN_RE = new RegExp(
  `\\b(?:${BRAND_SUBDOMAIN_KEYWORDS.join("|")})`,
);

// ─── Paramètres de query suspects ─────────────────────────────────────────────

const SUSPICIOUS_PARAMS = new Set([
  "cmd", "exec", "command", "eval", "script",
  "javascript", "onerror", "onload", "redirect", "url", "next", "return",
]);

// ─── Redirecteurs connus (domaines légitimes utilisés pour cacher des URLs) ──

const REDIRECT_HOSTS = new Set([
  "google.com", "google.fr", "bing.com", "yahoo.com",
  "facebook.com", "linkedin.com", "youtube.com",
]);

const REDIRECT_PATHS = new Set([
  "/url", "/redirect", "/link", "/go", "/out", "/click",
  "/redir", "/bounce", "/away", "/leave", "/external",
]);

// ─── TLDs à fort taux d'abus ─────────────────────────────────────────────────

/**
 * TLDs soit confondables avec un TLD légitime (`.corn` pour `.com`), soit
 * gratuits / à très faible coût et massivement utilisés pour l'hameçonnage.
 *
 * Remplace l'ancienne règle « tout TLD hors TRUSTED_TLDS est suspect », qui
 * pénalisait `.io`, `.dev`, `.eu`, `.app`… et générait des faux positifs sur
 * des sites parfaitement légitimes. Un TLD inconnu est désormais neutre : seul
 * un TLD de cette liste vaut un malus.
 */
const HIGH_ABUSE_TLDS = new Set([
  "corn", "cam", "con", "cpm", "om", "cm",
  "cc", "icu", "top", "tk", "ml",
  "ga", "cf", "gq", "buzz", "work", "click",
  "link", "space", "website", "site", "online",
  "store", "shop", "win", "bid", "stream",
  "download", "racing", "review", "party",
  "xyz", "rest", "fit", "loan", "men", "mom",
]);

// ─── Marques protégées ────────────────────────────────────────────────────────

/**
 * Libellés de marque à protéger contre l'homoglyphe et le typosquatting.
 *
 * Construit à partir des domaines de confiance (on garde le libellé sans son
 * suffixe public : `impots.gouv.fr` → `impots`) et de la liste des marques
 * usurpées dans les sous-domaines. `paypa1-securite.com` sera rapproché de
 * `paypal`, `arnazon-livraison.shop` de `amazon`.
 */
const PROTECTED_BRANDS: ReadonlySet<string> = new Set([
  ...BRAND_SUBDOMAIN_KEYWORDS,
  ...Array.from(TRUSTED_DOMAINS, (domain) => {
    const { domainWithoutSuffix } = parseDomain(domain);
    return domainWithoutSuffix ?? "";
  }).filter((label) => label.length > 0),
]);

// ─── Types ────────────────────────────────────────────────────────────────────

export interface URLAnalysisDetails {
  readonly domain: string;
  readonly subdomain: string;
  readonly tld: string;
  readonly isTrustedDomain: boolean;
  readonly isKnownScam: boolean;
  readonly hasSuspiciousTLD: boolean;
  readonly hasSuspiciousSubdomain: boolean;
  readonly isShortened: boolean;
  readonly isIP: boolean;
  readonly hasCredentials: boolean;
  readonly hasSuspiciousParams: boolean;
  readonly protocol: string;
  readonly scamTypes: readonly ScamType[];
  readonly isPunycode: boolean;
  readonly isDataUri: boolean;
  readonly isRedirectUrl: boolean;
  readonly hasSuspiciousPath: boolean;
  readonly hasLookalikeTLD: boolean;
  readonly hasExcessiveSubdomains: boolean;
  /** Marque usurpée par homoglyphe ou faute de frappe, si détectée. */
  readonly brandMatch: BrandMatch | null;
}

// ─── Analyse principale ───────────────────────────────────────────────────────

export function analyzeURL(url: string): {
  regex: RegexResult;
  details: URLAnalysisDetails;
  score: number;
  scamTypes: ScamType[];
} {
  const regexResult = analyzeWithRegex(url, "url");
  const details = parseURL(url);

  let delta = 0;
  const scamTypes = new Set<ScamType>(details.scamTypes);

  if (details.isTrustedDomain)        delta -= 30;
  if (details.isKnownScam)          { delta += 50; scamTypes.add("phishing"); }
  if (details.hasSuspiciousTLD)       delta += 15;
  if (details.hasSuspiciousSubdomain){ delta += 20; scamTypes.add("phishing"); }
  // Un raccourcisseur masque totalement la destination : on ne peut rien
  // affirmer sur ce qu'il y a derrière, ce qui est en soi un signal.
  if (details.isShortened)          { delta += 25; scamTypes.add("phishing"); }
  if (details.isIP)                 { delta += 25; scamTypes.add("phishing"); }
  if (details.hasCredentials)       { delta += 20; scamTypes.add("phishing"); }
  if (details.hasSuspiciousParams)    delta += 15;
  if (details.protocol === "http:" && !details.isTrustedDomain) delta += 5;
  if (details.isPunycode)           { delta += 30; scamTypes.add("phishing"); }
  if (details.isDataUri)            { delta += 40; scamTypes.add("phishing"); }
  if (details.isRedirectUrl)        { delta += 15; scamTypes.add("phishing"); }
  if (details.hasSuspiciousPath)      delta += 10;
  if (details.hasLookalikeTLD)      { delta += 20; scamTypes.add("fake-website"); }
  if (details.hasExcessiveSubdomains){ delta += 15; scamTypes.add("phishing"); }

  // Usurpation de marque : un domaine qui imite une marque connue sans être le
  // domaine officiel est le cœur du phishing. Le squelette identique
  // (`paypa1` → `paypal`) ne laisse aucun doute ; une distance de 1–2 est un
  // typosquat très probable.
  if (details.brandMatch !== null) {
    delta += details.brandMatch.kind === "exact" ? 40 : 25;
    scamTypes.add("phishing");
    scamTypes.add("fake-website");
  }

  const finalScore = Math.max(0, Math.min(100, regexResult.score + delta));

  // Type par défaut si aucun détecté
  if (scamTypes.size === 0) {
    if (finalScore > 50)      scamTypes.add("phishing");
    else if (finalScore > 25) scamTypes.add("fake-website");
  }

  return {
    regex: regexResult,
    details,
    score: finalScore,
    scamTypes: Array.from(scamTypes),
  };
}

// ─── Parsing ──────────────────────────────────────────────────────────────────

function parseURL(rawUrl: string): URLAnalysisDetails {
  const lower = rawUrl.toLowerCase().trim();

  // Détection data: et javascript: URIs
  if (lower.startsWith("data:") || lower.startsWith("javascript:")) {
    return {
      domain: rawUrl,
      subdomain: "",
      tld: "",
      isTrustedDomain: false,
      isKnownScam: false,
      hasSuspiciousTLD: true,
      hasSuspiciousSubdomain: false,
      isShortened: false,
      isIP: false,
      hasCredentials: false,
      hasSuspiciousParams: false,
      protocol: lower.startsWith("data:") ? "data:" : "javascript:",
      scamTypes: ["phishing"],
      isPunycode: false,
      isDataUri: lower.startsWith("data:"),
      isRedirectUrl: false,
      hasSuspiciousPath: false,
      hasLookalikeTLD: false,
      hasExcessiveSubdomains: false,
      brandMatch: null,
    };
  }

  let parsed: URL;

  try {
    const withScheme = rawUrl.startsWith("http://") || rawUrl.startsWith("https://")
      ? rawUrl
      : `https://${rawUrl}`;
    parsed = new URL(withScheme);
  } catch {
    return {
      domain: rawUrl,
      subdomain: "",
      tld: "",
      isTrustedDomain: false,
      isKnownScam: false,
      hasSuspiciousTLD: true,
      hasSuspiciousSubdomain: false,
      isShortened: false,
      isIP: false,
      hasCredentials: false,
      hasSuspiciousParams: false,
      protocol: "invalid",
      scamTypes: ["fake-website"],
      isPunycode: false,
      isDataUri: false,
      isRedirectUrl: false,
      hasSuspiciousPath: false,
      hasLookalikeTLD: false,
      hasExcessiveSubdomains: false,
      brandMatch: null,
    };
  }

  const hostname = parsed.hostname.toLowerCase();

  // Extraction via la Public Suffix List. Indispensable pour les suffixes
  // composés : un découpage naïf sur les points donne « gouv.fr » comme apex de
  // « impots.gouv.fr », ce qui faisait échouer la comparaison à la whitelist et
  // rendait tout site en .gouv.fr indétectable comme légitime.
  const parsedDomain = parseDomain(hostname);

  const tld       = parsedDomain.publicSuffix ?? "";
  const apex      = parsedDomain.domain ?? hostname;
  const subdomain = parsedDomain.subdomain ?? "";
  const label     = parsedDomain.domainWithoutSuffix ?? "";

  const isTrusted     = TRUSTED_DOMAINS.has(hostname) || TRUSTED_DOMAINS.has(apex);
  const isKnownScam   = KNOWN_SCAM_DOMAINS.has(hostname) || KNOWN_SCAM_DOMAINS.has(apex);
  const isIP          = parsedDomain.isIp === true;
  const isShortened   = SHORTENER_HOSTS.has(apex);
  const hasCredentials = parsed.username.length > 0 || parsed.password.length > 0;

  const hasSuspiciousSubdomain = subdomain.length > 0 &&
    BRAND_SUBDOMAIN_RE.test(subdomain);

  const hasSuspiciousParams = Array.from(parsed.searchParams.keys()).some(
    (k) => SUSPICIOUS_PARAMS.has(k.toLowerCase()),
  );

  // Punycode / IDN : `xn--` signale un domaine internationalisé. On le décode
  // pour comparer sa forme *affichée* aux marques — c'est cette forme que la
  // victime voit dans sa barre d'adresse, pas la forme ASCII.
  const isPunycode = hostname.includes("xn--");
  const displayLabel = isPunycode ? decodePunycodeHost(hostname) : label;

  // Usurpation de marque, uniquement pour les domaines non fiables : inutile de
  // rapprocher `google.com` de la marque « google », c'est le vrai site.
  const brandMatch = isTrusted
    ? null
    : matchBrand(displayLabel, PROTECTED_BRANDS);

  // Redirect URL detection (e.g., google.com/url?q=...)
  const isRedirectUrl = !isTrusted &&
    REDIRECT_HOSTS.has(apex) &&
    REDIRECT_PATHS.has(parsed.pathname.toLowerCase().replace(/\/$/, ""));

  // Suspicious path patterns
  const path = parsed.pathname;
  const hasSuspiciousPath =
    // Very deep path (5+ segments)
    (path.split("/").filter(Boolean).length >= 5) ||
    // Long random hex/base64 strings in path
    /\/[a-zA-Z0-9]{32,}/.test(path) ||
    // Double file extensions (.pdf.html, .doc.exe)
    /\.[a-z]{2,4}\.[a-z]{2,4}$/.test(path) ||
    // Login/signin/verify in path (phishing indicator)
    /\/(?:log[- ]?in|sign[- ]?in|verify|confirm|secure|update|account|banking)/i.test(path);

  const hasLookalikeTLD = !isTrusted && HIGH_ABUSE_TLDS.has(tld);

  // Empilement de sous-domaines : `secure.login.paypal.com.attaquant.tk`.
  // On compte les niveaux du seul sous-domaine, indépendamment du suffixe
  // public (un `.co.uk` ne doit pas gonfler artificiellement le compte).
  const subdomainDepth = subdomain.length > 0 ? subdomain.split(".").length : 0;
  const hasExcessiveSubdomains = subdomainDepth >= 3;

  return {
    domain: apex,
    subdomain,
    tld,
    isTrustedDomain:       isTrusted,
    isKnownScam,
    // Un TLD inconnu n'est plus suspect en soi : seuls les TLD à fort taux
    // d'abus le sont (voir HIGH_ABUSE_TLDS).
    hasSuspiciousTLD:      hasLookalikeTLD,
    hasSuspiciousSubdomain,
    isShortened,
    isIP,
    hasCredentials,
    hasSuspiciousParams,
    protocol:              parsed.protocol,
    scamTypes: [],
    isPunycode,
    isDataUri: false,
    isRedirectUrl,
    hasSuspiciousPath,
    hasLookalikeTLD,
    hasExcessiveSubdomains,
    brandMatch,
  };
}

/**
 * Décode un hôte punycode vers sa forme Unicode affichée, et renvoie le libellé
 * (sans le suffixe public). `xn--paypl-vsa.com` → `paypàl`, que le squelette
 * réduira ensuite à `paypal`.
 *
 * En cas d'échec de décodage, on retombe sur la forme ASCII : le domaine reste
 * marqué `isPunycode`, donc déjà pénalisé.
 */
function decodePunycodeHost(hostname: string): string {
  try {
    // `URL` décode l'IDN à la construction ; `hostname` reste en ASCII, mais
    // `toUnicode` n'existe pas côté navigateur. On décode label par label.
    const decoded = hostname
      .split(".")
      .map((part) =>
        part.startsWith("xn--") ? punycodeDecode(part.slice(4)) : part,
      )
      .join(".");

    return parseDomain(decoded).domainWithoutSuffix ?? decoded;
  } catch {
    return parseDomain(hostname).domainWithoutSuffix ?? hostname;
  }
}

/**
 * Décodeur punycode (RFC 3492) minimal, limité à ce dont on a besoin :
 * transformer un libellé `xn--` en sa chaîne Unicode.
 *
 * Implémenté ici plutôt qu'importé : le module `punycode` de Node est déprécié
 * et absent des runtimes edge, et tirer une dépendance pour ~30 lignes de
 * décodage d'entiers serait disproportionné.
 */
function punycodeDecode(input: string): string {
  const BASE = 36;
  const TMIN = 1;
  const TMAX = 26;
  const SKEW = 38;
  const DAMP = 700;
  const INITIAL_BIAS = 72;
  const INITIAL_N = 128;

  const adapt = (delta: number, numPoints: number, firstTime: boolean): number => {
    let d = firstTime ? Math.floor(delta / DAMP) : delta >> 1;
    d += Math.floor(d / numPoints);
    let k = 0;
    while (d > ((BASE - TMIN) * TMAX) >> 1) {
      d = Math.floor(d / (BASE - TMIN));
      k += BASE;
    }
    return k + Math.floor(((BASE - TMIN + 1) * d) / (d + SKEW));
  };

  const delimiterIndex = input.lastIndexOf("-");
  const basic = delimiterIndex > 0 ? input.slice(0, delimiterIndex) : "";
  const encoded = delimiterIndex > 0 ? input.slice(delimiterIndex + 1) : input;

  const output = [...basic];
  let n = INITIAL_N;
  let bias = INITIAL_BIAS;
  let i = 0;

  for (let pos = 0; pos < encoded.length; ) {
    const oldi = i;

    for (let w = 1, k = BASE; ; k += BASE) {
      if (pos >= encoded.length) throw new Error("punycode: entrée tronquée");

      const code = encoded.charCodeAt(pos++);
      let digit: number;
      if (code >= 0x30 && code <= 0x39) digit = code - 0x30 + 26; // 0-9
      else if (code >= 0x61 && code <= 0x7a) digit = code - 0x61; // a-z
      else if (code >= 0x41 && code <= 0x5a) digit = code - 0x41; // A-Z
      else throw new Error("punycode: caractère invalide");

      i += digit * w;
      const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias;
      if (digit < t) break;
      w *= BASE - t;
    }

    bias = adapt(i - oldi, output.length + 1, oldi === 0);
    n += Math.floor(i / (output.length + 1));
    i %= output.length + 1;

    output.splice(i, 0, String.fromCodePoint(n));
    i++;
  }

  return output.join("");
}

// ─── Utilitaires exportés ─────────────────────────────────────────────────────

export function isTrustedDomain(domain: string): boolean {
  return TRUSTED_DOMAINS.has(domain.toLowerCase());
}

export function isKnownScamDomain(domain: string): boolean {
  return KNOWN_SCAM_DOMAINS.has(domain.toLowerCase());
}

export function extractDomain(url: string): string {
  try {
    const withScheme = url.startsWith("http://") || url.startsWith("https://")
      ? url
      : `https://${url}`;
    return new URL(withScheme).hostname.toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}
