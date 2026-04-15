// app/robots.ts
// Fichier robots.txt dynamique — Next.js App Router
// Bloque les URLs inutiles pour le SEO, référence le sitemap

import type { MetadataRoute } from 'next'

const SITE_URL = 'https://anti-pepins.biscuits-ia.com'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/studio/',
          '/_next/',
          '/admin/',
        ],
      },
      // Bloque les bots qui ignorent noindex et spamment les crawl budgets
      {
        userAgent: ['GPTBot', 'CCBot', 'anthropic-ai', 'Google-Extended'],
        disallow: '/',
      },
    ],
    sitemap: [
      `${SITE_URL}/sitemap.xml`,
      `${SITE_URL}/api/sitemap-images`,
    ],
    host: SITE_URL,
  }
}