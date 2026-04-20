// 📁 lib/seo.utils.ts
// Utilitaires SEO réutilisables pour Anti-Pépins
// Aligné sur le schéma Sanity réel :
//   - corps = "content" (pas "body")
//   - date de MAJ = "lastUpdated" (pas "_updatedAt")
//   - SEO = objet "seo" avec metaTitle, metaDescription, noIndex, ogImage, twitterCard

import { toPlainText } from '@portabletext/react'
import type { PortableTextBlock } from '@sanity/types'
import type { Metadata } from 'next'
import { urlFor } from '@/sanity/image'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SeoPost {
  _id: string
  title?: string
  slug?: { current?: string }
  publishedAt?: string
  lastUpdated?: string           // Champ éditorial Sanity (signal fraîcheur)
  mainImage?: Record<string, unknown>
  excerpt?: string
  content?: PortableTextBlock[]  // Portable Text — champ "content" dans le schéma
  author?: { name?: string; slug?: { current?: string } }
  categories?: { title: string; slug?: { current?: string } }[]
  dangerLevel?: 'low' | 'medium' | 'high' | 'critical'
  scamType?: string
  checklistPrevention?: { action: string }[]
  seo?: {
    metaTitle?: string
    metaDescription?: string
    noIndex?: boolean
    canonicalUrl?: string
    focusKeyword?: string
    keywords?: string[]
    ogImage?: Record<string, unknown>
    twitterCard?: 'summary_large_image' | 'summary'
  }
}

export interface HowToStep {
  name: string
  text: string
  image?: Record<string, unknown>
  url?: string
}

export type FaqItem = {
  question: string
  reponse: string
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const SITE_URL  = 'https://anti-pepins.biscuits-ia.com'
const SITE_NAME = 'Anti-Pépins'
const SITE_LOGO = `${SITE_URL}/logo.webp`
const DEFAULT_IMAGE = `${SITE_URL}/og-default.webp`

// ─── 1. Helpers texte ─────────────────────────────────────────────────────────

/**
 * Meta description finale (150-160 chars).
 * Priorité : seo.metaDescription → excerpt → plain text du content
 */
export function buildMetaDescription(post: SeoPost): string {
  const raw =
    post.seo?.metaDescription ??
    post.excerpt ??
    (post.content ? toPlainText(post.content) : '')

  if (!raw) return 'Découvrez nos conseils pour vous protéger des Escroqueries en ligne.'

  const trimmed = raw.replaceAll(/\s+/g, ' ').trim()
  return trimmed.length <= 160
    ? trimmed
    : `${trimmed.slice(0, 157).trimEnd()}…`
}

/**
 * Meta title final (≤ 60 chars + suffixe site).
 * Priorité : seo.metaTitle → title
 */
export function buildMetaTitle(post: SeoPost): string {
  const base   = post.seo?.metaTitle ?? post.title ?? 'Article'
  const suffix = ` | ${SITE_NAME}`
  const full   = `${base}${suffix}`
  return full.length <= 70
    ? full
    : `${base.slice(0, 60 - suffix.length).trimEnd()}…${suffix}`
}

/**
 * Compte les mots dans le Portable Text.
 */
export function countWords(content?: PortableTextBlock[]): number {
  if (!content) return 0
  try {
    return toPlainText(content).split(/\s+/).filter(Boolean).length
  } catch {
    return 0
  }
}

/**
 * Temps de lecture estimé en minutes (200 mots/min).
 */
export function readingTime(content?: PortableTextBlock[]): number {
  return Math.max(1, Math.round(countWords(content) / 200))
}

/**
 * Mots-clés dynamiques depuis les données Sanity.
 */
export function buildKeywords(post: SeoPost): string[] {
  const base   = ['Escroquerie', 'escroquerie', 'protection', 'signalement', 'anti-Escroquerie']
  const cats   = post.categories?.map((c) => c.title.toLowerCase()) ?? []
  const manual = post.seo?.keywords ?? []
  const scam   = post.scamType ? [post.scamType.replaceAll('_', ' ')] : []
  return Array.from(new Set([...manual, ...cats, ...scam, ...base]))
}

// ─── 2. Images Sanity → WebP ──────────────────────────────────────────────────

/**
 * URL image Open Graph (1200×630, WebP).
 * Priorité : seo.ogImage → mainImage → image par défaut
 */
export function buildOgImageUrl(post: SeoPost): string {
  const source = post.seo?.ogImage ?? post.mainImage
  if (!source) return DEFAULT_IMAGE
  try {
    return urlFor(source as Parameters<typeof urlFor>[0])
      .width(1200)
      .height(630)
      .format('webp')
      .quality(85)
      .fit('crop')
      .auto('format')
      .url()
  } catch {
    return DEFAULT_IMAGE
  }
}

/**
 * URL image Twitter (1200×675).
 */
export function buildTwitterImageUrl(post: SeoPost): string {
  const source = post.seo?.ogImage ?? post.mainImage
  if (!source) return DEFAULT_IMAGE
  try {
    return urlFor(source as Parameters<typeof urlFor>[0])
      .width(1200)
      .height(675)
      .format('webp')
      .quality(85)
      .fit('crop')
      .url()
  } catch {
    return DEFAULT_IMAGE
  }
}

/**
 * URL image hero (LCP, qualité maximale).
 */
export function buildHeroImageUrl(post: SeoPost, width = 1200, height = 630): string {
  if (!post.mainImage) return DEFAULT_IMAGE
  try {
    return urlFor(post.mainImage as Parameters<typeof urlFor>[0])
      .width(width)
      .height(height)
      .format('webp')
      .quality(90)
      .fit('crop')
      .auto('format')
      .url()
  } catch {
    return DEFAULT_IMAGE
  }
}

// ─── 3. Metadata Next.js ──────────────────────────────────────────────────────

/**
 * Génère l'objet Metadata Next.js complet pour une page article.
 */
export function buildArticleMetadata(post: SeoPost): Metadata {
  const slug         = post.slug?.current ?? ''
  const canonicalUrl = post.seo?.canonicalUrl ?? `${SITE_URL}/blog/${slug}`
  const title        = buildMetaTitle(post)
  const description  = buildMetaDescription(post)
  const socialImage  = slug ? `${SITE_URL}/blog/${slug}/opengraph-image` : buildOgImageUrl(post)
  const keywords     = buildKeywords(post)

  // lastUpdated → dateModified ; sinon publishedAt
  const dateModified = post.lastUpdated ?? post.publishedAt ?? new Date().toISOString()

  return {
    title,
    description,
    keywords: keywords.join(', '),

    robots: post.seo?.noIndex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },

    alternates: { 
      canonical: canonicalUrl,
      languages: { 'fr-FR': canonicalUrl, 'fr': canonicalUrl },
    },

    openGraph: {
      type: 'article',
      url: canonicalUrl,
      title,
      description,
      siteName: SITE_NAME,
      locale: 'fr_FR',
      publishedTime: post.publishedAt,
      modifiedTime: dateModified,
      authors: post.author?.name ? [post.author.name] : [SITE_NAME],
      section: post.categories?.[0]?.title,
      tags: keywords,
      images: [{
        url: socialImage,
        width: 1200,
        height: 630,
        alt: post.title ?? SITE_NAME,
        type: 'image/png',
      }],
    },

    twitter: {
      card: post.seo?.twitterCard ?? 'summary_large_image',
      title,
      description,
      images: [{ url: socialImage, alt: post.title ?? SITE_NAME }],
    },
  }
}

// ─── 4. JSON-LD Structured Data ───────────────────────────────────────────────

export function buildBreadcrumbJsonLd(post: SeoPost): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Blog',    item: `${SITE_URL}/blog` },
      ...(post.categories?.[0]
        ? [{
            '@type': 'ListItem',
            position: 3,
            name: post.categories[0].title,
            item: `${SITE_URL}/blog/categorie/${post.categories[0].slug?.current ?? ''}`,
          }]
        : []),
      {
        '@type': 'ListItem',
        position: post.categories?.[0] ? 4 : 3,
        name: post.title,
        item: `${SITE_URL}/blog/${post.slug?.current ?? ''}`,
      },
    ],
  }
}

export function buildArticleJsonLd(post: SeoPost): Record<string, unknown> {
  const wordCount = countWords(post.content)
  const minutes   = readingTime(post.content)
  const dateModified = post.lastUpdated ?? post.publishedAt ?? new Date().toISOString()

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: buildMetaDescription(post),
    image: { '@type': 'ImageObject', url: buildOgImageUrl(post), width: 1200, height: 630 },
    author: {
      '@type': 'Person',
      name: post.author?.name ?? `Équipe ${SITE_NAME}`,
      ...(post.author?.slug?.current
        ? { url: `${SITE_URL}/auteurs/${post.author.slug.current}` }
        : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: SITE_LOGO, width: 512, height: 512 },
    },
    datePublished: post.publishedAt ?? new Date().toISOString(),
    dateModified,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}/blog/${post.slug?.current ?? ''}` },
    inLanguage: 'fr-FR',
    ...(wordCount > 0 && { wordCount }),
    ...(wordCount > 0 && { timeRequired: `PT${minutes}M` }),
    ...(post.categories?.[0] && { articleSection: post.categories[0].title }),
    keywords: buildKeywords(post).join(', '),
  }
}

export function buildHowToJsonLd(
  post: SeoPost,
  steps?: HowToStep[],
): Record<string, unknown> | null {
  const howToSteps =
    steps?.map((s) => ({
      name: s.name,
      text: s.text,
      ...(s.image
        ? { image: urlFor(s.image as Parameters<typeof urlFor>[0]).width(800).format('webp').quality(85).url() }
        : {}),
      ...(s.url ? { url: s.url } : {}),
    })) ??
    post.checklistPrevention?.map((item, i) => ({
      name: `Étape ${i + 1}`,
      text: item.action,
    })) ??
    []

  if (howToSteps.length === 0) return null

  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: `Comment se protéger : ${post.title ?? 'Escroquerie en ligne'}`,
    description: buildMetaDescription(post),
    inLanguage: 'fr-FR',
    image: { '@type': 'ImageObject', url: buildOgImageUrl(post), width: 1200, height: 630 },
    step: howToSteps.map((step: HowToStep, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
      ...(step.image ? { image: { '@type': 'ImageObject', url: step.image } } : {}),
      ...(step.url  ? { url: step.url } : {}),
    })),
    tool: [
      { '@type': 'HowToTool', name: 'Navigateur web sécurisé' },
      { '@type': 'HowToTool', name: 'Antivirus à jour' },
    ],
    totalTime: `PT${Math.max(5, howToSteps.length * 3)}M`,
  }
}

export function buildFaqJsonLd(faqs: FaqItem[]): Record<string, unknown> | null {
  if (!faqs.length) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.reponse },
    })),
  }
}

/**
 * Assemble tous les JSON-LD pertinents pour un article.
 */
export function buildAllJsonLd(
  post: SeoPost,
  options?: { howToSteps?: HowToStep[]; faqs?: FaqItem[] },
): { id: string; data: Record<string, unknown> }[] {
  const schemas: { id: string; data: Record<string, unknown> }[] = [
    { id: 'breadcrumb-schema', data: buildBreadcrumbJsonLd(post) },
    { id: 'article-schema',   data: buildArticleJsonLd(post) },
  ]

  const howTo = buildHowToJsonLd(post, options?.howToSteps)
  if (howTo) schemas.push({ id: 'howto-schema', data: howTo })

  const faq = buildFaqJsonLd(options?.faqs ?? [])
  if (faq) schemas.push({ id: 'faq-schema', data: faq })

  return schemas
}