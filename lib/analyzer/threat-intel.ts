/**
 * @file threat-intel.ts
 * Vérifications factuelles auprès de sources externes.
 *
 * Les regex et les mots-clés ne savent que *deviner*. Ces trois sources
 * *constatent* :
 *
 *  - **Google Safe Browsing** — le domaine est-il déjà répertorié comme
 *    hameçonnage ou malware ? Couvre des millions d'URLs, gratuit.
 *  - **Âge du domaine (RDAP)** — un domaine enregistré il y a trois jours qui se
 *    fait passer pour une banque centenaire est un mensonge factuel. La majorité
 *    des domaines de phishing vivent moins d'une semaine. Gratuit, sans clé.
 *  - **Résolution des raccourcisseurs** — `bit.ly/xyz` ne dit rien ; sa
 *    destination dit tout.
 *
 * PRINCIPE DE FONCTIONNEMENT DÉGRADÉ
 * ──────────────────────────────────
 * Toutes ces fonctions échouent « en silence utile » : en cas de panne, de
 * timeout ou de clé absente, elles renvoient un signal neutre. Un service tiers
 * indisponible ne doit jamais empêcher une analyse d'aboutir, ni — pire —
 * blanchir un contenu dangereux par défaut.
 */

import { extractDomain, isKnownShortenerHost } from "./url";

/** Budget réseau par vérification. Un utilisateur attend devant sa page. */
const LOOKUP_TIMEOUT_MS = 3_000;

/** Un domaine plus jeune que ce seuil est un signal fort. */
const YOUNG_DOMAIN_DAYS = 30;
const VERY_YOUNG_DOMAIN_DAYS = 7;

export interface ThreatIntelResult {
  /** Points à ajouter au score (0 si rien à signaler). */
  readonly scoreDelta: number;
  /** Descriptions lisibles des faits constatés. */
  readonly findings: readonly string[];
  /** Destination réelle d'une URL raccourcie, si elle a pu être résolue. */
  readonly resolvedUrl: string | null;
}

const NEUTRAL: ThreatIntelResult = { scoreDelta: 0, findings: [], resolvedUrl: null };

/**
 * Désactivé sous test : ces fonctions font des appels réseau réels. Une suite de
 * tests qui dépend d'un service tiers n'est ni reproductible ni hermétique.
 */
export function isThreatIntelEnabled(): boolean {
  return process.env.NODE_ENV !== "test" && process.env.DISABLE_THREAT_INTEL !== "1";
}

// ─── Cache mémoire ────────────────────────────────────────────────────────────

interface CacheEntry<T> {
  readonly value: T;
  readonly expiresAt: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1_000; // 6 h — l'âge d'un domaine bouge peu.
const cache = new Map<string, CacheEntry<unknown>>();

async function cached<T>(key: string, compute: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() < hit.expiresAt) return hit.value as T;

  const value = await compute();
  if (cache.size >= 1_000) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  return value;
}

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// ─── Google Safe Browsing ─────────────────────────────────────────────────────

interface SafeBrowsingMatch {
  readonly threatType?: string;
}

/**
 * Interroge Google Safe Browsing. Sans `GOOGLE_SAFE_BROWSING_API_KEY`, renvoie
 * `null` (signal absent) — et surtout pas « sain ».
 */
export async function checkSafeBrowsing(url: string): Promise<readonly string[] | null> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!apiKey) return null;

  return cached(`sb:${url}`, async () => {
    try {
      const response = await fetchWithTimeout(
        `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            client: { clientId: "anti-pepins", clientVersion: "1.0.0" },
            threatInfo: {
              threatTypes: [
                "MALWARE",
                "SOCIAL_ENGINEERING",
                "UNWANTED_SOFTWARE",
                "POTENTIALLY_HARMFUL_APPLICATION",
              ],
              platformTypes: ["ANY_PLATFORM"],
              threatEntryTypes: ["URL"],
              threatEntries: [{ url }],
            },
          }),
        },
      );

      if (!response.ok) {
        console.error(`[threat-intel] Safe Browsing HTTP ${response.status}`);
        return null;
      }

      const data = (await response.json()) as { matches?: SafeBrowsingMatch[] };
      return (data.matches ?? [])
        .map((m) => m.threatType ?? "THREAT")
        .filter((t): t is string => typeof t === "string");
    } catch (err) {
      console.error("[threat-intel] Safe Browsing indisponible :", err);
      return null;
    }
  });
}

// ─── Âge du domaine (RDAP) ────────────────────────────────────────────────────

interface RdapEvent {
  readonly eventAction?: string;
  readonly eventDate?: string;
}

/**
 * Âge du domaine en jours, via RDAP (successeur structuré de WHOIS).
 * `null` si le registre ne répond pas ou ne publie pas la date.
 */
export async function getDomainAgeDays(domain: string): Promise<number | null> {
  return cached(`age:${domain}`, async () => {
    try {
      const response = await fetchWithTimeout(`https://rdap.org/domain/${domain}`, {
        headers: { Accept: "application/rdap+json" },
      });

      // 404 = domaine inconnu du registre. Ce n'est pas une preuve de fraude
      // (certains TLD ne servent pas de RDAP public), donc signal neutre.
      if (!response.ok) return null;

      const data = (await response.json()) as { events?: RdapEvent[] };
      const registration = (data.events ?? []).find(
        (e) => e.eventAction === "registration",
      );
      if (!registration?.eventDate) return null;

      const registeredAt = new Date(registration.eventDate).getTime();
      if (!Number.isFinite(registeredAt)) return null;

      return Math.floor((Date.now() - registeredAt) / 86_400_000);
    } catch (err) {
      console.error(`[threat-intel] RDAP indisponible pour ${domain} :`, err);
      return null;
    }
  });
}

// ─── Résolution des raccourcisseurs ───────────────────────────────────────────

const MAX_REDIRECTS = 3;

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
]);

function parseExternalHttpUrl(value: string): URL | null {
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password || parsed.port) return null;
    if (!hostname.includes(".") || BLOCKED_HOSTNAMES.has(hostname)) return null;
    if (hostname.endsWith(".localhost") || hostname.endsWith(".local")) return null;
    if (isBlockedIpLiteral(hostname)) return null;

    return parsed;
  } catch {
    return null;
  }
}

function isBlockedIpLiteral(hostname: string): boolean {
  const unwrapped = hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (unwrapped.includes(":")) {
    return unwrapped === "::" ||
      unwrapped === "::1" ||
      unwrapped.startsWith("fe8") ||
      unwrapped.startsWith("fe9") ||
      unwrapped.startsWith("fea") ||
      unwrapped.startsWith("feb") ||
      unwrapped.startsWith("fc") ||
      unwrapped.startsWith("fd") ||
      unwrapped.startsWith("::ffff:");
  }

  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(unwrapped)) return false;

  const octets = unwrapped.split(".").map(Number);
  if (octets.some((octet) => octet > 255)) return true;

  const [a, b] = octets;
  return a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224;
}

/**
 * Suit les redirections d'une URL raccourcie pour révéler sa destination réelle.
 *
 * On ne suit jamais plus de 3 sauts : au-delà, c'est soit une boucle, soit une
 * chaîne d'obfuscation délibérée — et dans les deux cas on ne veut pas y passer
 * le budget réseau de l'utilisateur.
 */
export async function resolveRedirects(url: string): Promise<string | null> {
  return cached(`redir:${url}`, async () => {
    const initial = parseExternalHttpUrl(url);
    if (!initial || !isKnownShortenerHost(initial.hostname)) return null;

    let current = initial.toString();

    try {
      for (let hop = 0; hop < MAX_REDIRECTS; hop++) {
        const response = await fetchWithTimeout(current, {
          method: "HEAD",
          redirect: "manual",
        });

        const location = response.headers.get("location");
        if (!location) break;

        const next = parseExternalHttpUrl(new URL(location, current).toString());
        if (!next) return null;

        current = next.toString();

        // La destination finale est révélée, mais jamais contactée par notre
        // serveur. Seuls les raccourcisseurs connus peuvent recevoir un HEAD.
        if (!isKnownShortenerHost(next.hostname)) return current;
      }

      return current === initial.toString() ? null : current;
    } catch (err) {
      console.error(`[threat-intel] Résolution impossible pour ${url} :`, err);
      return null;
    }
  });
}

// ─── Enrichissement d'une URL ─────────────────────────────────────────────────

/**
 * Confronte une URL aux sources externes et produit un delta de score assorti
 * des faits constatés.
 *
 * Les trois vérifications sont lancées en parallèle : elles sont indépendantes,
 * et les enchaîner tripleraient l'attente de l'utilisateur.
 */
export async function enrichURL(url: string): Promise<ThreatIntelResult> {
  if (!isThreatIntelEnabled()) return NEUTRAL;

  const domain = extractDomain(url);

  const [threats, ageDays, resolved] = await Promise.all([
    checkSafeBrowsing(url),
    getDomainAgeDays(domain),
    resolveRedirects(url),
  ]);

  let scoreDelta = 0;
  const findings: string[] = [];

  // Un signalement Safe Browsing n'est pas un indice : c'est un constat.
  if (threats !== null && threats.length > 0) {
    scoreDelta += 60;
    findings.push(
      `Répertorié par Google Safe Browsing comme dangereux (${threats.join(", ")})`,
    );
  }

  if (ageDays !== null) {
    if (ageDays <= VERY_YOUNG_DOMAIN_DAYS) {
      scoreDelta += 35;
      findings.push(
        `Domaine créé il y a ${ageDays} jour(s) — la quasi-totalité des sites d'hameçonnage sont récents`,
      );
    } else if (ageDays <= YOUNG_DOMAIN_DAYS) {
      scoreDelta += 20;
      findings.push(`Domaine créé il y a moins d'un mois (${ageDays} jours)`);
    }
  }

  return { scoreDelta, findings, resolvedUrl: resolved };
}
