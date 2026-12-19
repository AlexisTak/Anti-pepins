export const DEFAULT_SITE_URL = "https://anti-pepins.vercel.app";

/** Public canonical origin, configured at build time for Next.js public code. */
export function resolveSiteUrl(value: string | undefined): string {
  const configured = value?.trim();
  if (!configured || !/^https:\/\/[^/\\?#\s]+\/?$/i.test(configured)) return DEFAULT_SITE_URL;

  try {
    const url = new URL(configured);
    const dnsLabel = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
    const dnsName = new RegExp(`^(?:${dnsLabel}\\.)+${dnsLabel}$`, "i");
    if (url.protocol === "https:" && !url.username && !url.password &&
        url.pathname === "/" && !url.search && !url.hash &&
        dnsName.test(url.hostname) && !/^\d+(?:\.\d+){3}$/.test(url.hostname) &&
        !/\.(?:localhost|local)$/i.test(url.hostname)) {
      return url.origin;
    }
  } catch {
    // Invalid configuration must not leak into metadata or break a build.
  }
  return DEFAULT_SITE_URL;
}

export const SITE_URL = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
