// Source contrôlée par le dépôt, sans lecture/écriture des soumissions.
const BLOCKED = ["amaz0n.com", "paypai.com", "g00gle.com"] as const;
const KNOWN = [
  "biscuits-ia.com", "google.com", "amazon.com", "paypal.com",
  "impots.gouv.fr", "ameli.fr", "laposte.fr", "service-public.fr",
] as const;

function matchesHost(value: string, domains: readonly string[]): boolean {
  const candidate = value.trim();
  if (!candidate || /\s/.test(candidate)) return false;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

export function isInBlacklist(value: string): boolean {
  return matchesHost(value, BLOCKED);
}

/** Information locale uniquement ; ne doit jamais court-circuiter l’analyse. */
export function isInWhitelist(value: string): boolean {
  return matchesHost(value, KNOWN);
}
