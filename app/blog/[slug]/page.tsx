import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Script from 'next/script'
import { PortableText } from '@portabletext/react'
import type { PortableTextBlock } from '@sanity/types'

import { MainLayout } from '@/components/layout'
import { previewClient, client } from '@/sanity/client'
import { urlFor } from '@/sanity/image'
import { POST_BY_SLUG_QUERY, POST_SLUGS_QUERY, RELATED_POSTS_QUERY, type Post } from '@/sanity/queries'

import {
  buildArticleMetadata,
  buildAllJsonLd,
  buildHeroImageUrl,
  readingTime,
  type SeoPost,
  type HowToStep,
  type FaqItem,
} from '@/lib/seo.utils'

// ─── Types ────────────────────────────────────────────────────────────────────

type FullPost = SeoPost & {
  content: PortableTextBlock[]
  lastUpdated?: string          // champ éditorial Sanity (signal fraîcheur Google)
  signesAlerte?: string[]
  reportingLinks?: { label?: string; url?: string }[]
}

function isValidPost(post: unknown): post is FullPost {
  return (
    typeof post === 'object' &&
    post !== null &&
    '_id' in post &&
    typeof (post as FullPost)._id === 'string'
  )
}

function isPostSummary(post: unknown): post is Post {
  return (
    typeof post === 'object' &&
    post !== null &&
    '_id' in post &&
    typeof (post as Post)._id === 'string'
  )
}

// ─── Composants Portable Text ─────────────────────────────────────────────────

interface AlerteEscroquerieProps {
  value: { titre?: string; contenu?: string; niveau?: 'warning' | 'danger' | 'critical' }
}
function AlerteEscroquerie({ value }: Readonly<AlerteEscroquerieProps>) {
  const colors = {
    warning:  { bg: 'bg-amber-600', body: 'bg-amber-50',  text: 'text-amber-900',  border: 'border-amber-200',  shadow: 'shadow-amber-50',  label: 'Attention' },
    danger:   { bg: 'bg-red-600',   body: 'bg-red-50',    text: 'text-red-900',    border: 'border-red-200',    shadow: 'shadow-red-50',    label: 'Alerte Escroquerie' },
    critical: { bg: 'bg-rose-700',  body: 'bg-rose-50',   text: 'text-rose-900',   border: 'border-rose-300',   shadow: 'shadow-rose-50',   label: 'Danger critique' },
  }
  const c = colors[value.niveau ?? 'danger']
  return (
    <div role="alert" aria-live="assertive" className={`not-prose my-8 overflow-hidden border ${c.border} shadow-lg ${c.shadow}`}>
      <div className={`${c.bg} px-6 py-4 flex items-center gap-3`}>
        <span className="text-2xl" aria-hidden="true">🚨</span>
        <div>
          <p className="text-xs font-bold text-white/70 uppercase tracking-widest">{c.label}</p>
          {value.titre && <p className="text-white font-bold text-lg leading-snug">{value.titre}</p>}
        </div>
      </div>
      <div className={`${c.body} px-6 py-5`}>
        {value.contenu && <p className={`${c.text} text-base leading-relaxed font-medium`}>{value.contenu}</p>}
        <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-red-500 uppercase tracking-wide">
          <span className="w-4 h-px bg-red-300" aria-hidden="true" />
          {' '}Signalez cette Escroquerie sur notre plateforme
        </div>
      </div>
    </div>
  )
}

interface ConseilExpertProps {
  value: { titre?: string; contenu?: string; expert?: string }
}
function ConseilExpert({ value }: Readonly<ConseilExpertProps>) {
  return (
    <div className="not-prose my-8 overflow-hidden border border-amber-200 shadow-lg shadow-amber-50">
      <div className="bg-linear-to-r from-amber-500 to-amber-400 px-6 py-4 flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">💡</span>
        <div>
          <p className="text-xs font-bold text-amber-900/70 uppercase tracking-widest">Conseil d&apos;expert</p>
          {value.titre && <p className="text-amber-950 font-bold text-lg leading-snug">{value.titre}</p>}
        </div>
      </div>
      <div className="bg-amber-50 px-6 py-5">
        {value.contenu && <p className="text-amber-900 text-base leading-relaxed">{value.contenu}</p>}
        {value.expert && <p className="mt-3 text-xs font-semibold text-amber-700 italic">— {value.expert}</p>}
      </div>
    </div>
  )
}

interface CommentSeProtegerProps {
  value: { titre?: string; contenu?: string; etapes?: string[] }
}
function CommentSeProteger({ value }: Readonly<CommentSeProtegerProps>) {
  return (
    <div className="not-prose my-8 overflow-hidden border border-emerald-200 shadow-lg shadow-emerald-50">
      <div className="bg-linear-to-r from-emerald-700 to-emerald-600 px-6 py-4 flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">🛡️</span>
        <div>
          <p className="text-xs font-bold text-emerald-100 uppercase tracking-widest">Comment se protéger</p>
          {value.titre && <p className="text-white font-bold text-lg leading-snug">{value.titre}</p>}
        </div>
      </div>
      <div className="bg-emerald-50 px-6 py-5 space-y-3">
        {value.contenu && <p className="text-emerald-900 text-base leading-relaxed">{value.contenu}</p>}
        {value.etapes && value.etapes.length > 0 && (
          <ol className="space-y-2 mt-3">
            {value.etapes.map((etape, i) => (
              <li key={`etape-${i}-${etape.slice(0, 15)}`} className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 bg-emerald-600 text-white text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                <span className="text-emerald-900 text-sm leading-relaxed">{etape}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

interface StatistiqueProps {
  value: { chiffre?: string; legende?: string; source?: string }
}
function Statistique({ value }: Readonly<StatistiqueProps>) {
  return (
    <div className="not-prose my-8 bg-slate-900 px-8 py-6 text-center border-l-4 border-emerald-400">
      <p className="text-4xl font-extrabold text-emerald-400 mb-1">{value.chiffre}</p>
      <p className="text-white font-semibold text-lg">{value.legende}</p>
      {value.source && <p className="text-slate-400 text-xs mt-2">Source : {value.source}</p>}
    </div>
  )
}

interface HowToStepBlockProps {
  value: { name?: string; text?: string; imageUrl?: string }
}
function HowToStepBlock({ value }: Readonly<HowToStepBlockProps>) {
  return (
    <div className="not-prose my-6 border border-slate-200 overflow-hidden" itemScope itemType="https://schema.org/HowToStep">
      <div className="bg-slate-800 px-5 py-3 flex items-center gap-3">
        <span className="shrink-0 w-7 h-7 bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">✓</span>
        {value.name && <p className="text-white font-bold text-base" itemProp="name">{value.name}</p>}
      </div>
      {value.text && (
        <div className="bg-slate-50 px-5 py-4">
          <p className="text-slate-700 text-sm leading-relaxed" itemProp="text">{value.text}</p>
        </div>
      )}
      {value.imageUrl && (
        <div className="relative h-48 w-full">
          <Image src={value.imageUrl} alt={value.name ?? ''} fill className="object-cover" />
        </div>
      )}
    </div>
  )
}

interface FaqItemBlockProps {
  value: { question?: string; reponse?: string }
}
function FaqItemBlock({ value }: Readonly<FaqItemBlockProps>) {
  return (
    <details className="not-prose my-4 border border-slate-200 group" itemScope itemType="https://schema.org/Question">
      <summary className="flex items-center justify-between px-5 py-4 cursor-pointer bg-white hover:bg-slate-50 transition-colors list-none">
        <span className="font-semibold text-slate-800 pr-4" itemProp="name">{value.question}</span>
        <span className="shrink-0 text-emerald-600 text-xl transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="px-5 py-4 bg-slate-50 border-t border-slate-200" itemScope itemType="https://schema.org/Answer" itemProp="acceptedAnswer">
        <p className="text-slate-600 leading-relaxed text-sm" itemProp="text">{value.reponse}</p>
      </div>
    </details>
  )
}

function ArticleImage({ value }: Readonly<{ value: { asset?: unknown; alt?: string; caption?: string } }>) {
  if (!value.asset) return null
  return (
    <figure className="not-prose my-8 overflow-hidden shadow-md">
      <Image
        src={urlFor(value as Parameters<typeof urlFor>[0]).width(800).height(500).format('webp').quality(85).url()}
        alt={value.alt ?? ''}
        width={800}
        height={500}
        className="w-full object-cover"
        loading="lazy"
      />
      {value.caption && (
        <figcaption className="text-center text-xs text-slate-500 mt-2 italic px-4">
          {value.caption}
        </figcaption>
      )}
    </figure>
  )
}

// ─── Map Portable Text complet ────────────────────────────────────────────────

const portableTextComponents = {
  types: {
    alerteEscroquerie:    AlerteEscroquerie,
    conseilExpert:    ConseilExpert,
    commentSeProteger: CommentSeProteger,
    howToStep:        HowToStepBlock,
    faqItem:          FaqItemBlock,
    statistique:      Statistique,
    image:            ArticleImage,
  },
  block: {
    h2: ({ children }: { children?: React.ReactNode }) => (
      <h2 className="text-2xl font-extrabold text-slate-900 mt-10 mb-4 leading-tight">{children}</h2>
    ),
    h3: ({ children }: { children?: React.ReactNode }) => (
      <h3 className="text-xl font-bold text-slate-800 mt-8 mb-3 leading-snug">{children}</h3>
    ),
    h4: ({ children }: { children?: React.ReactNode }) => (
      <h4 className="text-lg font-semibold text-slate-800 mt-6 mb-2">{children}</h4>
    ),
    blockquote: ({ children }: { children?: React.ReactNode }) => (
      <blockquote className="not-prose my-6 border-l-4 border-emerald-400 pl-5 py-1 bg-emerald-50">
        <p className="text-emerald-900 italic text-lg leading-relaxed">{children}</p>
      </blockquote>
    ),
    normal: ({ children }: { children?: React.ReactNode }) => (
      <p className="text-slate-700 text-base leading-relaxed mb-5">{children}</p>
    ),
  },
  list: {
    bullet: ({ children }: { children?: React.ReactNode }) => (
      <ul className="my-5 space-y-2 list-none pl-0">{children}</ul>
    ),
    number: ({ children }: { children?: React.ReactNode }) => (
      <ol className="my-5 space-y-2 list-decimal pl-6 marker:text-emerald-500 marker:font-bold">{children}</ol>
    ),
  },
  listItem: {
    bullet: ({ children }: { children?: React.ReactNode }) => (
      <li className="flex items-start gap-2 text-slate-700 text-base">
        <span className="mt-1 shrink-0 w-1.5 h-1.5 bg-emerald-500" aria-hidden="true" />
        <span>{children}</span>
      </li>
    ),
    number: ({ children }: { children?: React.ReactNode }) => (
      <li className="text-slate-700 text-base leading-relaxed">{children}</li>
    ),
  },
  marks: {
    strong: ({ children }: { children?: React.ReactNode }) => (
      <strong className="font-bold text-slate-900">{children}</strong>
    ),
    em: ({ children }: { children?: React.ReactNode }) => (
      <em className="italic text-slate-600">{children}</em>
    ),
    code: ({ children }: { children?: React.ReactNode }) => (
      <code className="bg-slate-100 text-emerald-700 font-mono text-sm px-1.5 py-0.5">{children}</code>
    ),
    link: ({ value, children }: { value?: { href?: string; blank?: boolean; nofollow?: boolean }; children?: React.ReactNode }) => (
      <a
        href={value?.href}
        target={value?.blank ? '_blank' : undefined}
        rel={[
          value?.blank    ? 'noopener noreferrer' : '',
          value?.nofollow ? 'nofollow' : '',
        ].filter(Boolean).join(' ') || undefined}
        className="text-emerald-600 underline underline-offset-2 hover:text-emerald-800 font-medium transition-colors"
      >
        {children}
      </a>
    ),
  },
}

// ─── Static params ────────────────────────────────────────────────────────────

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const rows = await client.fetch<{ slug: string }[]>(POST_SLUGS_QUERY)
    return rows.filter((r) => Boolean(r.slug))
  } catch (err) {
    console.error('generateStaticParams error:', err)
    return []
  }
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  try {
    const raw = await previewClient.fetch(POST_BY_SLUG_QUERY, { slug })
    if (!isValidPost(raw)) {
      return {
        title: 'Article introuvable | Anti-Pépins',
        description: "L'article que vous cherchez n'existe pas ou a été supprimé.",
        robots: { index: false, follow: false },
      }
    }
    return buildArticleMetadata(raw)
  } catch (err) {
    console.error('generateMetadata error:', err)
    return { title: 'Erreur | Anti-Pépins' }
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function BlogPostPage({ params }: Readonly<PageProps>) {
  const { slug } = await params

  const raw = await previewClient.fetch(POST_BY_SLUG_QUERY, { slug })
  const post: FullPost | null = isValidPost(raw) ? raw : null

  if (!post) notFound()

  const relatedRaw: unknown = post.scamType
    ? await previewClient.fetch(RELATED_POSTS_QUERY, { currentId: post._id, scamType: post.scamType })
    : []
  const relatedPosts: Post[] = Array.isArray(relatedRaw) ? relatedRaw.filter(isPostSummary) : []

  // Extraction des blocs HOW-TO et FAQ du Portable Text pour les JSON-LD
  const howToSteps: HowToStep[] = (post.content ?? [])
    .filter((b) => (b as { _type?: string })._type === 'howToStep')
    .map((b) => {
      const block = b as { name?: string; text?: string; imageUrl?: string; url?: string }
      return {
        name:  block.name ?? '',
        text:  block.text ?? '',
        image: block.imageUrl ? { asset: { url: block.imageUrl } } : undefined,
        url:   block.url,
      }
    })

  const faqs: FaqItem[] = (post.content ?? [])
    .filter((b) => (b as { _type?: string })._type === 'faqItem')
    .map((b) => {
      const block = b as { question?: string; reponse?: string }
      return { question: block.question ?? '', reponse: block.reponse ?? '' }
    })

  const jsonLdSchemas = buildAllJsonLd(post, { howToSteps, faqs })
  const minutes = readingTime(post.content)
  const heroImageUrl = buildHeroImageUrl(post, 1200, 630)

  const publishedDate = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : null

  // lastUpdated = champ éditorial Sanity (signal fraîcheur Google)
  const updatedDate = post.lastUpdated
    ? new Date(post.lastUpdated).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : null

  const dangerBadge: Record<string, { label: string; color: string }> = {
    low:      { label: '🟢 Faible',   color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    medium:   { label: '🟡 Modéré',   color: 'bg-amber-100 text-amber-800 border-amber-200' },
    high:     { label: '🔴 Élevé',    color: 'bg-red-100 text-red-800 border-red-200' },
    critical: { label: '🚨 Critique', color: 'bg-rose-100 text-rose-800 border-rose-200' },
  }
  const danger = post.dangerLevel ? dangerBadge[post.dangerLevel] : null

  return (
    <>
      {/* ── JSON-LD multi-schéma ─────────────────────────────────────────── */}
      {jsonLdSchemas.map(({ id, data }) => (
        <Script
          key={id}
          id={id}
          type="application/ld+json"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}

      <MainLayout>
        {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative bg-emerald-600 pt-12 pb-32 overflow-hidden" aria-labelledby="post-heading">
        <div className="absolute inset-0 opacity-5 pointer-events-none" aria-hidden="true"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />

        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {post.categories?.map((cat) => (
              <Link
                key={cat.slug?.current ?? cat.title}
                href={`/blog/categorie/${cat.slug?.current ?? ''}`}
                className="text-xs font-bold bg-emerald-500/20 border border-emerald-500/40 text-emerald-50 px-3 py-1.5 tracking-wide uppercase hover:bg-emerald-500/30 transition-colors"
                rel="tag"
              >
                {cat.title}
              </Link>
            ))}
            {danger && (
              <span className={`text-xs font-bold border px-3 py-1.5 tracking-wide uppercase ${danger.color}`}>
                {danger.label}
              </span>
            )}
          </div>

          <h1 id="post-heading" className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-6 leading-tight">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-emerald-100 text-lg leading-relaxed max-w-2xl mx-auto mb-8">
              {post.excerpt}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-emerald-200">
            {publishedDate && (
              <span className="bg-emerald-900/50 px-3 py-1 rounded-sm">
                Publié le <time dateTime={post.publishedAt ?? undefined}>{publishedDate}</time>
              </span>
            )}
            {updatedDate && updatedDate !== publishedDate && (
              <span className="bg-emerald-900/50 px-3 py-1 rounded-sm">
                Mis à jour le <time dateTime={post.lastUpdated ?? undefined}>{updatedDate}</time>
              </span>
            )}
            <span>⏱ {minutes} min de lecture</span>
          </div>
        </div>
      </section>

      {/* ── Image hero (LCP) ────────────────────────────────────────────── */}
      {post.mainImage && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-20 relative z-10">
          <div className="relative h-72 sm:h-96 w-full overflow-hidden shadow-2xl ring-1 ring-white/10">
            <Image
              src={heroImageUrl}
              alt={post.title ?? "Image de l'article"}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1000px"
              className="object-cover"
              priority
              fetchPriority="high"
            />
          </div>
        </div>
      )}

      {/* ── Corps ───────────────────────────────────────────────────────── */}
      <section className="py-12 sm:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">

          {/* Signes d'alerte */}
          {post.signesAlerte && post.signesAlerte.length > 0 && (
            <aside aria-label="Signes d'alerte à repérer" className="not-prose mb-10 p-6 border border-red-200 bg-red-50">
              <p className="text-xs font-bold text-red-500 uppercase tracking-widest mb-3">
                🔍 Signes d&apos;alerte à repérer
              </p>
              <ul className="space-y-2">
                {post.signesAlerte.map((signe, i) => (
                  <li key={`signe-${i}-${signe.slice(0, 15)}`} className="flex items-start gap-2 text-red-800 text-sm">
                    <span className="shrink-0 mt-0.5 text-red-500">⚠️</span>
                    {signe}
                  </li>
                ))}
              </ul>
            </aside>
          )}

          {/* Article (microdata + JSON-LD = double couverture SEO) */}
          <article itemScope itemType="https://schema.org/Article" lang="fr">
            <meta itemProp="headline"      content={post.title ?? ''} />
            <meta itemProp="datePublished" content={post.publishedAt ?? ''} />
            <meta itemProp="dateModified"  content={post.lastUpdated ?? post.publishedAt ?? ''} />
            {post.author?.name && <meta itemProp="author" content={post.author.name} />}

            <PortableText value={post.content} components={portableTextComponents} />
          </article>

          {/* Check-list de prévention */}
          {post.checklistPrevention && post.checklistPrevention.length > 0 && (
            <aside className="mt-10 p-6 border border-emerald-200 bg-emerald-50" aria-label="Check-list de prévention">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-4">✅ Check-list de prévention</p>
              <ul className="space-y-3">
                {post.checklistPrevention.map((item, i) => (
                  <li key={item.action} className="flex items-center gap-3">
                    <input type="checkbox" id={`check-${i}`} className="w-4 h-4 accent-emerald-600 shrink-0" />
                    <label htmlFor={`check-${i}`} className="text-emerald-900 text-sm cursor-pointer">
                      {item.action}
                    </label>
                  </li>
                ))}
              </ul>
            </aside>
          )}

          {/* Liens de signalement */}
          {post.reportingLinks && post.reportingLinks.length > 0 && (
            <aside className="mt-8 p-6 border border-slate-200 bg-slate-50" aria-label="Signalement officiel">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">🏛️ Plateformes de signalement officielles</p>
              <ul className="space-y-2">
                {post.reportingLinks.map((link) => (
                  <li key={link.url ?? link.label}>
                    <a href={link.url} target="_blank" rel="noopener noreferrer nofollow"
                      className="text-emerald-600 hover:text-emerald-800 font-medium text-sm underline underline-offset-2">
                      → {link.label ?? link.url}
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}

          {/* Footer article */}
          <div className="mt-16 pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="text-center sm:text-left">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Écrit par</p>
              <p className="font-semibold text-slate-800">{post.author?.name ?? 'Équipe Anti-Pépins'}</p>
              {updatedDate && (
                <p className="text-xs text-slate-400 mt-0.5">
                  Mis à jour le <time dateTime={post.lastUpdated ?? undefined}>{updatedDate}</time>
                </p>
              )}
            </div>
            <Link href="/blog" className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-semibold text-sm transition-all">
              ← Tous les articles
            </Link>
          </div>

          {relatedPosts.length > 0 && (
            <aside className="mt-12" aria-labelledby="related-posts-heading">
              <div className="flex items-end justify-between gap-4 mb-5">
                <div>
                  <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-2">Maillage interne</p>
                  <h2 id="related-posts-heading" className="text-2xl font-extrabold text-slate-900">Articles lies a consulter ensuite</h2>
                </div>
                <Link href="/blog" className="hidden sm:inline-flex text-sm font-semibold text-emerald-700 hover:text-emerald-900">
                  Voir tout le blog →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {relatedPosts.map((relatedPost) => {
                  const relatedSlug = relatedPost.slug?.current
                  const relatedDate = relatedPost.publishedAt
                    ? new Date(relatedPost.publishedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
                    : null
                  const relatedDanger = relatedPost.dangerLevel ? dangerBadge[relatedPost.dangerLevel] : null

                  return (
                    <article key={relatedPost._id} className="border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
                      <div className="flex items-center justify-between gap-3 mb-3">
                        {relatedPost.scamType && (
                          <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1">
                            {relatedPost.scamType.replaceAll('_', ' ')}
                          </span>
                        )}
                        {relatedDanger && (
                          <span className={`text-[11px] font-bold border px-2 py-1 ${relatedDanger.color}`}>
                            {relatedDanger.label}
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug mb-3">
                        {relatedSlug ? (
                          <Link href={`/blog/${relatedSlug}`} className="hover:text-emerald-700 transition-colors">
                            {relatedPost.title}
                          </Link>
                        ) : (
                          relatedPost.title
                        )}
                      </h3>

                      <div className="flex items-center justify-between gap-3 text-xs text-slate-500 pt-3 border-t border-slate-100">
                        <span>{relatedPost.author?.name ?? 'Equipe Anti-Pepins'}</span>
                        {relatedDate && <time dateTime={relatedPost.publishedAt ?? undefined}>{relatedDate}</time>}
                      </div>
                    </article>
                  )
                })}
              </div>
            </aside>
          )}

          {/* CTA signalement */}
          <div className="mt-10 bg-linear-to-br from-slate-900 to-slate-800 p-8 text-center">
            <span className="text-3xl" aria-hidden="true">🚨</span>
            <h2 className="text-xl font-bold text-white mt-3 mb-2">Vous avez été victime d&apos;une Escroquerie&nbsp;?</h2>
            <p className="text-slate-400 text-sm mb-5">Signalez-la sur notre plateforme pour alerter la communauté.</p>
            <Link href="/signalement" className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm transition-colors shadow-lg shadow-emerald-900/30">
              Signaler une Escroquerie →
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
    </>
  )
}