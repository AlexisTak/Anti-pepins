// 📁 sanity/queries.ts
// Toutes les queries GROQ de l'application + types TypeScript alignés
// sur le schéma Sanity réel (documents/post.ts)
//
// Nomenclature des champs du schéma post :
//   content      → corps Portable Text (pas "body")
//   lastUpdated  → date de mise à jour éditoriale (pas "_updatedAt")
//   seo          → objet SEO réutilisable (metaTitle, metaDescription, noIndex…)
//   scamType, dangerLevel, signesAlerte, checklistPrevention, reportingLinks

import type { PortableTextBlock } from '@sanity/types'

// ─── Types de base ────────────────────────────────────────────────────────────

export type ScamType =
  | 'phishing'
  | 'romance_scam'
  | 'tech_support'
  | 'investment'
  | 'fake_shop'
  | 'identity_theft'
  | 'crypto'
  | 'lottery'
  | 'job_scam'
  | 'social_media'
  | 'fake_authority'
  | 'other'

export type DangerLevel = 'low' | 'medium' | 'high' | 'critical'

export interface SanitySlug {
  current: string
}

export interface SanityImage {
  _type: 'image'
  asset: {
    _ref: string
    _type: 'reference'
  }
  hotspot?: {
    x: number
    y: number
    height: number
    width: number
  }
  alt?: string
  caption?: string
}

export interface Author {
  _id: string
  name: string
  slug?: SanitySlug
  image?: SanityImage
  role?: string
  bio?: string
}

export interface Category {
  _id: string
  title: string
  slug: SanitySlug
  description?: string
}

export interface SeoFields {
  metaTitle?: string
  metaDescription?: string
  focusKeyword?: string
  keywords?: string[]
  canonicalUrl?: string
  noIndex?: boolean
  ogImage?: SanityImage
  twitterCard?: 'summary_large_image' | 'summary'
}

export interface ChecklistItem {
  action: string
}

export interface ReportingLink {
  label: string
  url: string
}

// ─── Type Post complet ────────────────────────────────────────────────────────

export interface Post {
  _id: string
  _type: 'post'
  title?: string
  slug?: SanitySlug
  excerpt?: string
  mainImage?: SanityImage
  publishedAt?: string
  lastUpdated?: string   // Champ éditorial (signal fraîcheur Google)
  author?: Pick<Author, '_id' | 'name' | 'slug' | 'image' | 'role'>
  categories?: Pick<Category, '_id' | 'title' | 'slug'>[]
  scamType?: ScamType
  dangerLevel?: DangerLevel
  targetAudience?: string[]
  signesAlerte?: string[]
  checklistPrevention?: ChecklistItem[]
  reportingLinks?: ReportingLink[]
  content?: PortableTextBlock[]  // Portable Text enrichi
  seo?: SeoFields
}

// ─── Type Post avec champs résolus pour les pages ────────────────────────────

export interface FullPost extends Post {
  content: PortableTextBlock[]
  // Blocs extraits pour les JSON-LD
  howToSteps?: { name: string; text: string; imageUrl?: string; url?: string }[]
  faqItems?: { question: string; reponse: string }[]
}

// ─── Fragments GROQ réutilisables ─────────────────────────────────────────────
// Fragments extraits pour éviter la duplication entre les queries.

const AUTHOR_FRAGMENT = `"author": author->{ 
  _id, name, slug, role,
  "image": image{ ..., "url": asset->url }
}`

const CATEGORIES_FRAGMENT = `"categories": categories[]->{ _id, title, slug }`

const SEO_FRAGMENT = `seo { 
  metaTitle, metaDescription, focusKeyword, keywords,
  canonicalUrl, noIndex, twitterCard,
  "ogImage": ogImage{ ..., "url": asset->url }
}`

// ─── Query : liste des articles (blog listing) ────────────────────────────────
// Champs légers — on ne charge pas le Portable Text complet dans le listing.

export const POSTS_QUERY = `
  *[_type == "post" && defined(slug.current)] 
  | order(coalesce(lastUpdated, publishedAt) desc) {
    _id,
    title,
    slug,
    excerpt,
    publishedAt,
    lastUpdated,
    mainImage { ..., "url": asset->url, alt, caption },
    dangerLevel,
    scamType,
    ${AUTHOR_FRAGMENT},
    ${CATEGORIES_FRAGMENT}
  }
`

// ─── Query : article complet par slug ─────────────────────────────────────────
// Champs complets avec Portable Text résolu et blocs custom expandés.

export const POST_BY_SLUG_QUERY = `
  *[_type == "post" && slug.current == $slug][0] {
    _id,
    title,
    slug,
    excerpt,
    publishedAt,
    lastUpdated,
    mainImage { ..., "url": asset->url, alt, caption },
    dangerLevel,
    scamType,
    targetAudience,
    signesAlerte,
    "checklistPrevention": checklistPrevention[]{ action },
    "reportingLinks": reportingLinks[]{ label, url },
    ${AUTHOR_FRAGMENT},
    ${CATEGORIES_FRAGMENT},
    ${SEO_FRAGMENT},
    content[] {
      ...,
      _type == "image" => { ..., "url": asset->url },
      _type == "howToStep" => {
        ...,
        "imageUrl": image.asset->url
      }
    }
  }
`

// ─── Query : slugs statiques (generateStaticParams) ──────────────────────────

export const POST_SLUGS_QUERY = `
  *[_type == "post" && defined(slug.current) && !seo.noIndex] {
    "slug": slug.current
  }
`

// ─── Query : sitemap (tous les articles indexables) ───────────────────────────

export const SITEMAP_POSTS_QUERY = `
  *[_type == "post" && defined(slug.current) && !seo.noIndex]
  | order(coalesce(lastUpdated, publishedAt) desc) {
    "slug": slug.current,
    publishedAt,
    lastUpdated,
    dangerLevel
  }
`

// ─── Query : sitemap catégories ───────────────────────────────────────────────

export const SITEMAP_CATEGORIES_QUERY = `
  *[_type == "category" && defined(slug.current)] {
    "slug": slug.current,
    _updatedAt
  }
`

// ─── Query : articles par catégorie ──────────────────────────────────────────

export const POSTS_BY_CATEGORY_QUERY = `
  *[_type == "post" && defined(slug.current) && $slug in categories[]->slug.current]
  | order(coalesce(lastUpdated, publishedAt) desc) {
    _id,
    title,
    slug,
    excerpt,
    publishedAt,
    lastUpdated,
    mainImage { ..., "url": asset->url, alt, caption },
    dangerLevel,
    scamType,
    ${AUTHOR_FRAGMENT},
    ${CATEGORIES_FRAGMENT}
  }
`

// ─── Query : articles par type d'Escroquerie ─────────────────────────────────────

export const POSTS_BY_SCAM_TYPE_QUERY = `
  *[_type == "post" && scamType == $scamType && defined(slug.current)]
  | order(coalesce(lastUpdated, publishedAt) desc) {
    _id,
    title,
    slug,
    excerpt,
    publishedAt,
    lastUpdated,
    mainImage { ..., "url": asset->url, alt, caption },
    dangerLevel,
    scamType,
    ${AUTHOR_FRAGMENT},
    ${CATEGORIES_FRAGMENT}
  }
`

// ─── Query : articles critiques récents (widget sidebar / homepage) ───────────

export const CRITICAL_POSTS_QUERY = `
  *[_type == "post" && dangerLevel in ["critical", "high"] && defined(slug.current)]
  | order(coalesce(lastUpdated, publishedAt) desc)[0...5] {
    _id,
    title,
    slug,
    dangerLevel,
    scamType,
    publishedAt,
    mainImage { ..., "url": asset->url, alt }
  }
`

// ─── Query : détail d'une catégorie ──────────────────────────────────────────

export const CATEGORY_BY_SLUG_QUERY = `
  *[_type == "category" && slug.current == $slug][0] {
    _id,
    title,
    slug,
    description,
    ${SEO_FRAGMENT}
  }
`

// ─── Query : liste des catégories ─────────────────────────────────────────────

export const CATEGORIES_QUERY = `
  *[_type == "category" && defined(slug.current)] | order(title asc) {
    _id,
    title,
    slug,
    description
  }
`

// ─── Query : auteur par slug ───────────────────────────────────────────────────

export const AUTHOR_BY_SLUG_QUERY = `
  *[_type == "author" && slug.current == $slug][0] {
    _id,
    name,
    slug,
    role,
    bio,
    "image": image{ ..., "url": asset->url },
    ${SEO_FRAGMENT}
  }
`

// ─── Query : articles liés (même type d'Escroquerie, exclu l'article courant) ─────

export const RELATED_POSTS_QUERY = `
  *[
    _type == "post" &&
    _id != $currentId &&
    scamType == $scamType &&
    defined(slug.current)
  ] | order(coalesce(lastUpdated, publishedAt) desc)[0...3] {
    _id,
    title,
    slug,
    dangerLevel,
    publishedAt,
    mainImage { ..., "url": asset->url, alt }
  }
`