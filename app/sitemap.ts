import type { MetadataRoute } from 'next'
import { client } from '@/sanity/client'

// ─── Types Sanity ─────────────────────────────────────────────────────────────

type SitemapPost = {
  slug: { current: string }
  publishedAt: string
  _updatedAt: string
  dangerLevel?: 'low' | 'medium' | 'high' | 'critical'
}

type SitemapCategory = {
  slug: { current: string }
  _updatedAt: string
}

// ─── Queries ──────────────────────────────────────────────────────────────────

const SITEMAP_POSTS_QUERY = `
  *[_type == "post" && defined(slug.current) && !seo.noIndex] | order(publishedAt desc) {
    "slug": slug.current,
    publishedAt,
    _updatedAt,
    dangerLevel
  }
`

const SITEMAP_CATEGORIES_QUERY = `
  *[_type == "category" && defined(slug.current)] {
    "slug": slug.current,
    _updatedAt
  }
`

// ─── Constantes ───────────────────────────────────────────────────────────────

const SITE_URL = 'https://anti-pepins.biscuits-ia.com'

// Les articles critiques méritent une priorité maximale — contenu urgent
const DANGER_PRIORITY: Record<string, number> = {
  critical: 0.95,
  high: 0.9,
  medium: 0.85,
  low: 0.8,
}

// ─── Pages statiques ─────────────────────────────────────────────────────────

const staticPages: MetadataRoute.Sitemap = [
  {
    url: SITE_URL,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 1.0,
  },
  {
    url: `${SITE_URL}/blog`,
    lastModified: new Date(),
    changeFrequency: 'daily',   // Nouvelle publication fréquente
    priority: 0.9,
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
  try {
    // Fetch parallèle pour ne pas bloquer
    const [posts, categories] = await Promise.all([
      client.fetch<SitemapPost[]>(SITEMAP_POSTS_QUERY),
      client.fetch<SitemapCategory[]>(SITEMAP_CATEGORIES_QUERY),
    ])

    // ── Articles ────────────────────────────────────────────────────────────
    const postUrls: MetadataRoute.Sitemap = posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      // lastModified = _updatedAt Sanity → reflète les mises à jour éditoriales
      lastModified: post._updatedAt
        ? new Date(post._updatedAt)
        : new Date(post.publishedAt),
      // Les Escroqueries critiques sont mises à jour souvent (nouvelles variantes)
      changeFrequency:
        post.dangerLevel === 'critical' || post.dangerLevel === 'high'
          ? 'weekly'
          : 'monthly',
      priority: DANGER_PRIORITY[post.dangerLevel ?? 'low'] ?? 0.8,
    }))

    // ── Catégories ──────────────────────────────────────────────────────────
    const categoryUrls: MetadataRoute.Sitemap = categories.map((cat) => ({
      url: `${SITE_URL}/blog/categorie/${cat.slug}`,
      lastModified: new Date(cat._updatedAt),
      changeFrequency: 'weekly',
      priority: 0.7,
    }))

    return [
      ...staticPages,
      ...postUrls,
      ...categoryUrls,
    ]
  } catch (error) {
    console.error('Erreur génération sitemap:', error)
    // Fallback : ne retourner que les pages statiques en cas d'erreur Sanity
    return staticPages
  }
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