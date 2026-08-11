import type { MetadataRoute } from 'next'
import { execFileSync } from 'node:child_process'
import { GUIDES } from './resources/guides'
import {
  getAllPosts,
  getAllCategories,
  getAllTags,
  getPostsByCategory,
  getPostsByTag,
  POSTS_PER_PAGE,
} from '@/lib/blog/loader'
import type { Post } from '@/lib/blog/types'
import { COCON_PAGES } from '@/lib/seo/cocon'

// ─── Constantes ───────────────────────────────────────────────────────────────

const SITE_URL = 'https://anti-pepins.biscuits-ia.com'

// ─── Dates réelles ───────────────────────────────────────────────────────────
// `lastModified: new Date()` sur chaque entrée fait croire aux moteurs que
// toutes les pages changent à chaque build — on préfère omettre le champ
// (Google traite alors l'absence comme "date inconnue") plutôt que mentir.
// Pour les pages statiques, la vraie date de dernière modification vient de
// l'historique Git du fichier source.

function gitLastModified(relPath: string): Date | undefined {
  try {
    const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', relPath], {
      cwd: process.cwd(),
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
    return iso ? new Date(iso) : undefined
  } catch {
    return undefined
  }
}

// ─── Pages statiques ─────────────────────────────────────────────────────────
// `file` pointe vers le fichier source de la route : sa date de dernier
// commit Git sert de `lastModified` réel plutôt qu'un `new Date()` qui ferait
// croire à Google que la page a changé à chaque build.

const STATIC_PAGES: readonly {
  path: string
  file: string
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']
  priority: number
}[] = [
  { path: '', file: 'app/page.tsx', changeFrequency: 'daily', priority: 1.0 },
  { path: 'analyze', file: 'app/analyze/page.tsx', changeFrequency: 'weekly', priority: 0.9 },
  { path: 'report', file: 'app/report/page.tsx', changeFrequency: 'monthly', priority: 0.8 },
  { path: 'quiz', file: 'app/quiz/page.tsx', changeFrequency: 'weekly', priority: 0.7 },
  { path: 'faq', file: 'app/faq/page.tsx', changeFrequency: 'monthly', priority: 0.7 },
  { path: 'comment-ca-marche', file: 'app/comment-ca-marche/page.tsx', changeFrequency: 'monthly', priority: 0.8 },
  { path: 'apprendre', file: 'app/apprendre/page.tsx', changeFrequency: 'weekly', priority: 0.7 },
  { path: 'partenaires', file: 'app/partenaires/page.tsx', changeFrequency: 'monthly', priority: 0.6 },
  { path: 'devenir-partenaire', file: 'app/devenir-partenaire/page.tsx', changeFrequency: 'monthly', priority: 0.6 },
  { path: 'widget', file: 'app/widget/page.tsx', changeFrequency: 'monthly', priority: 0.5 },
  { path: 'beginners', file: 'app/beginners/page.tsx', changeFrequency: 'monthly', priority: 0.6 },
  { path: 'resources', file: 'app/resources/page.tsx', changeFrequency: 'monthly', priority: 0.6 },
  { path: 'temoignage', file: 'app/temoignage/page.tsx', changeFrequency: 'weekly', priority: 0.6 },
  { path: 'deja-clique', file: 'app/deja-clique/page.tsx', changeFrequency: 'monthly', priority: 0.8 },
  { path: 'transparence', file: 'app/transparence/page.tsx', changeFrequency: 'monthly', priority: 0.5 },
  { path: 'securite', file: 'app/securite/page.tsx', changeFrequency: 'monthly', priority: 0.5 },
  { path: 'docs/sdk', file: 'app/docs/sdk/page.tsx', changeFrequency: 'monthly', priority: 0.4 },
  { path: 'api-sdk/demande', file: 'app/api-sdk/demande/page.tsx', changeFrequency: 'monthly', priority: 0.4 },
  { path: 'about', file: 'app/about/page.tsx', changeFrequency: 'monthly', priority: 0.5 },
  { path: 'support', file: 'app/support/page.tsx', changeFrequency: 'monthly', priority: 0.5 },
  { path: 'contact', file: 'app/contact/page.tsx', changeFrequency: 'yearly', priority: 0.4 },
  { path: 'accessibilite', file: 'app/accessibilite/page.tsx', changeFrequency: 'yearly', priority: 0.3 },
  { path: 'mentions-legales', file: 'app/mentions-legales/page.tsx', changeFrequency: 'yearly', priority: 0.2 },
  { path: 'cgu', file: 'app/cgu/page.tsx', changeFrequency: 'yearly', priority: 0.2 },
  { path: 'politique-cookies', file: 'app/politique-cookies/page.tsx', changeFrequency: 'yearly', priority: 0.2 },
  { path: 'rgpd', file: 'app/rgpd/page.tsx', changeFrequency: 'yearly', priority: 0.2 },
]

const staticPages: MetadataRoute.Sitemap = STATIC_PAGES.map(({ path, file, changeFrequency, priority }) => ({
  url: path ? `${SITE_URL}/${path}` : SITE_URL,
  lastModified: gitLastModified(file),
  changeFrequency,
  priority,
}))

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
// Tous les guides vivent dans le même fichier de données ; sa date de dernier
// commit Git sert de proxy pour la date de modification de chaque guide.

const GUIDES_LAST_MODIFIED = gitLastModified('app/resources/guides.ts')

const guidePages: MetadataRoute.Sitemap = GUIDES.map(({ slug }) => ({
  url: `${SITE_URL}/resources/${slug}`,
  lastModified: GUIDES_LAST_MODIFIED,
  changeFrequency: 'monthly',
  priority: 0.7,
}))

// ─── Blog ─────────────────────────────────────────────────────────────────────
// Le sitemap principal ne référence que du HTML indexable. Les images Open
// Graph (`/api/og/*`), les doublons Markdown (`/blog/[slug]/md`), les flux
// RSS/Atom et `llms.txt` en sont sortis : ce ne sont pas des pages destinées
// au classement dans les résultats de recherche.

function postDate(post: Post): string {
  return post.frontmatter.dateModified ?? post.frontmatter.datePublished
}

function mostRecentDate(items: Post[]): Date | undefined {
  if (items.length === 0) return undefined
  return new Date(items.reduce((max, p) => (postDate(p) > max ? postDate(p) : max), postDate(items[0])))
}

function buildBlogSitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts()
  const categories = getAllCategories()
  // Tags utilisés par un seul article : dilution du sitemap avec des pages
  // faibles (125 tags pour 29 articles, dont 114 à usage unique). On ne
  // référence dans le sitemap que les tags qui regroupent au moins 2 articles
  // — voir aussi le `noindex` correspondant dans blog/tag/[tag]/page.tsx.
  const tags = getAllTags().filter((t) => t.count > 1)

  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE))
  const paginationPages: MetadataRoute.Sitemap = Array.from(
    { length: totalPages - 1 },
    (_, i) => {
      const page = i + 2
      return {
        url: `${SITE_URL}/blog/page/${page}`,
        lastModified: mostRecentDate(posts),
        changeFrequency: 'weekly',
        priority: 0.5,
      }
    },
  )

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
      lastModified: mostRecentDate(posts),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...paginationPages,
  ]

  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: postDate(post),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  const categoryPages: MetadataRoute.Sitemap = categories.map(({ name }) => ({
    url: `${SITE_URL}/blog/categorie/${name}`,
    lastModified: mostRecentDate(getPostsByCategory(name)),
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  const tagPages: MetadataRoute.Sitemap = tags.map(({ name }) => ({
    url: `${SITE_URL}/blog/tag/${name}`,
    lastModified: mostRecentDate(getPostsByTag(name)),
    changeFrequency: 'weekly',
    priority: 0.5,
  }))

  const authorIds = new Set(posts.map((p) => p.frontmatter.author))
  const authorPages: MetadataRoute.Sitemap = Array.from(authorIds).map(
    (id) => ({
      url: `${SITE_URL}/blog/auteur/${id}`,
      lastModified: mostRecentDate(posts.filter((p) => p.frontmatter.author === id)),
      changeFrequency: 'weekly',
      priority: 0.6,
    }),
  )

  return [...blogIndex, ...postPages, ...categoryPages, ...tagPages, ...authorPages]
}

// ─── Sitemap principal ────────────────────────────────────────────────────────

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [...staticPages, ...coconPages, ...guidePages, ...buildBlogSitemap()]
}
