import type { MetadataRoute } from 'next'

// ─── Constantes ───────────────────────────────────────────────────────────────

const SITE_URL = 'https://anti-pepins.biscuits-ia.com'

// ─── Pages statiques ─────────────────────────────────────────────────────────

const staticPages: MetadataRoute.Sitemap = [
  {
    url: SITE_URL,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 1.0,
  },
  {
    url: `${SITE_URL}/signalement`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/a-propos`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/contact`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.4,
  },
  {
    url: `${SITE_URL}/mentions-legales`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.2,
  },
  {
    url: `${SITE_URL}/politique-confidentialite`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.2,
  },
]

// ─── Sitemap principal ────────────────────────────────────────────────────────

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Sanity integration removed - only static pages
  return staticPages
}

// ─── robots.ts (à placer dans app/robots.ts) ──────────────────────────────────
// Exporté ici pour référence — à déplacer dans app/robots.ts

export const robotsTxt = `
User-agent: *
Allow: /

# Bloque les URLs privées ou inutiles pour le SEO
Disallow: /api/
Disallow: /studio/
Disallow: /_next/
Disallow: /admin/

# Fréquence de crawl recommandée
Crawl-delay: 1

Sitemap: https://anti-pepins.biscuits-ia.com/sitemap.xml
`