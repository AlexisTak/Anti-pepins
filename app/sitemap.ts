import type { MetadataRoute } from 'next'
import { GUIDES } from './resources/guides'
import { getAllPosts, getAllCategories, getAllTags, POSTS_PER_PAGE } from '@/lib/blog/loader'
import { COCON_PAGES } from '@/lib/seo/cocon'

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
    url: `${SITE_URL}/analyze`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    url: `${SITE_URL}/report`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/quiz`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/faq`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/comment-ca-marche`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/apprendre`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  },
  {
    url: `${SITE_URL}/partenaires`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  },
  {
    url: `${SITE_URL}/devenir-partenaire`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  },
  {
    url: `${SITE_URL}/widget`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/beginners`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  },
  {
    url: `${SITE_URL}/resources`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.6,
  },
  {
    url: `${SITE_URL}/temoignage`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.6,
  },
  {
    url: `${SITE_URL}/deja-clique`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    url: `${SITE_URL}/transparence`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/securite`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/docs/sdk`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.4,
  },
  {
    url: `${SITE_URL}/api-sdk/demande`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.4,
  },
  {
    url: `${SITE_URL}/about`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.5,
  },
  {
    url: `${SITE_URL}/support`,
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
    url: `${SITE_URL}/accessibilite`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.3,
  },
  {
    url: `${SITE_URL}/mentions-legales`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.2,
  },
  {
    url: `${SITE_URL}/cgu`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.2,
  },
  {
    url: `${SITE_URL}/politique-cookies`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.2,
  },
  {
    url: `${SITE_URL}/rgpd`,
    lastModified: new Date(),
    changeFrequency: 'yearly',
    priority: 0.2,
  },
]

// ─── Pages piliers du cocon sémantique ───────────────────────────────────────
// Priorité 0.85 : sous l'accueil (1.0) et /analyze (0.9), au-dessus des
// articles (0.8). Ce sont les pages d'entrée organiques visées.

const coconPages: MetadataRoute.Sitemap = COCON_PAGES.map((page) => ({
  url: `${SITE_URL}/${page.slug}`,
  lastModified: new Date(page.updated),
  changeFrequency: 'monthly',
  priority: 0.85,
}))

// ─── Pages guides (/resources/[slug]) ────────────────────────────────────────

const guidePages: MetadataRoute.Sitemap = GUIDES.map(({ slug }) => ({
  url: `${SITE_URL}/resources/${slug}`,
  lastModified: new Date(),
  changeFrequency: 'monthly',
  priority: 0.7,
}))

// ─── Blog ─────────────────────────────────────────────────────────────────────

function buildBlogSitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts()
  const categories = getAllCategories()
  const tags = getAllTags()

  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE))
  const paginationPages: MetadataRoute.Sitemap = Array.from(
    { length: totalPages - 1 },
    (_, i) => {
      const page = i + 2
      return {
        url: `${SITE_URL}/blog/page/${page}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.5,
      }
    },
  )

  const blogIndex: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/blog`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...paginationPages,
    {
      url: `${SITE_URL}/blog/rss.xml`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/blog/atom.xml`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/llms.txt`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.4,
    },
  ]

  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: post.frontmatter.dateModified ?? post.frontmatter.datePublished,
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  const rawMdPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}/md`,
    lastModified: post.frontmatter.dateModified ?? post.frontmatter.datePublished,
    changeFrequency: 'weekly',
    priority: 0.4,
  }))

  const ogPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/api/og/${post.slug}`,
    lastModified: post.frontmatter.dateModified ?? post.frontmatter.datePublished,
    changeFrequency: 'weekly',
    priority: 0.3,
  }))

  const categoryPages: MetadataRoute.Sitemap = categories.map(({ name }) => ({
    url: `${SITE_URL}/blog/categorie/${name}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  const tagPages: MetadataRoute.Sitemap = tags.map(({ name }) => ({
    url: `${SITE_URL}/blog/tag/${name}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.5,
  }))

  const authorIds = new Set(posts.map((p) => p.frontmatter.author))
  const authorPages: MetadataRoute.Sitemap = Array.from(authorIds).map(
    (id) => ({
      url: `${SITE_URL}/blog/auteur/${id}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.6,
    }),
  )

  return [
    ...blogIndex,
    ...postPages,
    ...rawMdPages,
    ...ogPages,
    ...categoryPages,
    ...tagPages,
    ...authorPages,
  ]
}

// ─── Sitemap principal ────────────────────────────────────────────────────────

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [...staticPages, ...coconPages, ...guidePages, ...buildBlogSitemap()]
}
