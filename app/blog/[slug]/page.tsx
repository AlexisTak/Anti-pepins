import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MainLayout } from '@/components/layout';
import { client, previewClient } from '@/sanity/client';
import { urlFor } from '@/sanity/image';
import { PortableText } from '@portabletext/react';
import type { Post } from '@/sanity/queries';
import { POSTS_QUERY } from '@/sanity/queries';
import { PortableTextBlock } from '@sanity/types';
import Script from 'next/script';

// ─── Query ────────────────────────────────────────────────────────────────────

const POST_QUERY = `
  *[_type == "post" && slug.current == $slug][0] {
    _id,
    title,
    slug,
    publishedAt,
    mainImage,
    "author": author->{ name },
    "categories": categories[]->{ title, slug },
    body
  }
`;

// ─── Types ────────────────────────────────────────────────────────────────────

type FullPost = Post & {
  body: PortableTextBlock[];
};

function isValidPost(post: unknown): post is FullPost {
  return (
    typeof post === 'object' &&
    post !== null &&
    '_id' in post &&
    typeof (post as FullPost)._id === 'string'
  );
}

// ─── Custom Portable Text components ──────────────────────────────────────────

interface AlerteArnaqueProps {
  value: { titre?: string; contenu?: string };
}

function AlerteArnaque({ value }: Readonly<AlerteArnaqueProps>): React.JSX.Element {
  return (
    <div
      role="alert"
      className="not-prose my-8 overflow-hidden border border-red-200 shadow-lg shadow-red-50"
    >
      {/* Header strip */}
      <div className="bg-gradient-to-r from-red-600 to-red-500 px-6 py-4 flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">🚨</span>
        <div>
          <p className="text-xs font-bold text-red-100 uppercase tracking-widest">Alerte arnaque</p>
          {value.titre != null && (
            <p className="text-white font-bold text-lg leading-snug">{value.titre}</p>
          )}
        </div>
      </div>
      {/* Body */}
      <div className="bg-red-50 px-6 py-5">
        {value.contenu != null && (
          <p className="text-red-900 text-base leading-relaxed font-medium">{value.contenu}</p>
        )}
        <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-red-500 uppercase tracking-wide">
          <span className="w-4 h-px bg-red-300" aria-hidden="true" />
          Signalez cette arnaque sur notre plateforme
        </div>
      </div>
    </div>
  );
}

interface CommentSeProtegerProps {
  value: { titre?: string; contenu?: string; etapes?: string[] };
}

function CommentSeProteger({ value }: Readonly<CommentSeProtegerProps>): React.JSX.Element {
  return (
    <div className="not-prose my-8 overflow-hidden border border-emerald-200 shadow-lg shadow-emerald-50">
      {/* Header strip */}
      <div className="bg-gradient-to-r from-emerald-700 to-emerald-600 px-6 py-4 flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">🛡️</span>
        <div>
          <p className="text-xs font-bold text-emerald-100 uppercase tracking-widest">Comment se protéger</p>
          {value.titre != null && (
            <p className="text-white font-bold text-lg leading-snug">{value.titre}</p>
          )}
        </div>
      </div>
      {/* Body */}
      <div className="bg-emerald-50 px-6 py-5 space-y-3">
        {value.contenu != null && (
          <p className="text-emerald-900 text-base leading-relaxed">{value.contenu}</p>
        )}
        {value.etapes != null && value.etapes.length > 0 && (
          <ol className="space-y-2 mt-3">
            {value.etapes.map((etape, i) => (
              <li key={i} className="flex items-start gap-3">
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
  );
}

interface ConseilProps {
  value: { titre?: string; contenu?: string };
}

function Conseil({ value }: ConseilProps): React.JSX.Element {
  return (
    <div className="not-prose my-8 overflow-hidden border border-amber-200 shadow-lg shadow-amber-50">
      {/* Header strip */}
      <div className="bg-gradient-to-r from-amber-500 to-amber-400 px-6 py-4 flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">💡</span>
        <div>
          <p className="text-xs font-bold text-amber-900/70 uppercase tracking-widest">Conseil pratique</p>
          {value.titre != null && (
            <p className="text-amber-950 font-bold text-lg leading-snug">{value.titre}</p>
          )}
        </div>
      </div>
      {/* Body */}
      <div className="bg-amber-50 px-6 py-5">
        {value.contenu != null && (
          <p className="text-amber-900 text-base leading-relaxed">{value.contenu}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Full Portable Text component map.
 * Covers both standard marks/blocks AND your custom Anti-Pépins block types.
 */
const portableTextComponents = {
  // ── Custom block types (from Sanity schema) ──────────────────────────────
  types: {
    alerteArnaque: AlerteArnaque,
    commentSeProteger: CommentSeProteger,
    conseil: Conseil,
    // Standard image block inside body
    image: ({ value }: { value: { asset?: unknown; alt?: string } }) =>
      value.asset == null ? null : (
        <div className="not-prose my-8 overflow-hidden shadow-md">
          <Image
            src={urlFor(value).width(800).height(500).url()}
            alt={value.alt ?? ''}
            width={800}
            height={500}
            className="w-full object-cover"
          />
        </div>
      ),
  },

  // ── Block styles ──────────────────────────────────────────────────────────
  block: {
    h2: ({ children }: { children?: React.ReactNode }) => (
      <h2 className="text-2xl font-extrabold text-slate-900 mt-10 mb-4 leading-tight">
        {children}
      </h2>
    ),
    h3: ({ children }: { children?: React.ReactNode }) => (
      <h3 className="text-xl font-bold text-slate-800 mt-8 mb-3 leading-snug">
        {children}
      </h3>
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

  // ── Lists ─────────────────────────────────────────────────────────────────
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

  // ── Marks ─────────────────────────────────────────────────────────────────
  marks: {
    strong: ({ children }: { children?: React.ReactNode }) => (
      <strong className="font-bold text-slate-900">{children}</strong>
    ),
    em: ({ children }: { children?: React.ReactNode }) => (
      <em className="italic text-slate-600">{children}</em>
    ),
    code: ({ children }: { children?: React.ReactNode }) => (
      <code className="bg-slate-100 text-emerald-700 font-mono text-sm px-1.5 py-0.5">
        {children}
      </code>
    ),
    link: ({ value, children }: { value?: { href?: string }; children?: React.ReactNode }) => (
      <a
        href={value?.href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-emerald-600 underline underline-offset-2 hover:text-emerald-800 font-medium transition-colors"
      >
        {children}
      </a>
    ),
  },
};

// ─── Static params ────────────────────────────────────────────────────────────

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const posts: Post[] = await client.fetch(POSTS_QUERY);
    return posts
      .filter((post) => post.slug?.current != null)
      .map((post) => ({ slug: post.slug!.current }));
  } catch (error) {
    console.error('Erreur lors de la génération des paramètres statiques :', error);
    return [];
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function EmptyState(): React.JSX.Element {
  return (
    <div className="text-center py-32">
      <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-100 mb-6">
        <span className="text-4xl" aria-hidden="true">📝</span>
      </div>
      <p className="text-xl font-semibold text-slate-700">Article introuvable</p>
      <p className="text-slate-400 mt-2">L&apos;article que vous cherchez n&apos;existe pas ou a été supprimé.</p>
      <Link
        href="/blog"
        className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-emerald-600 hover:text-emerald-800 transition-colors"
      >
        ← Retour au blog
      </Link>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export default async function BlogPostPage({ params }: Readonly<BlogPostPageProps>): Promise<React.JSX.Element> {
  const { slug } = await params;

  try {
    const rawPost: unknown = await previewClient.fetch(POST_QUERY, { slug });
    const post: FullPost | null = isValidPost(rawPost) ? rawPost : null;

    if (post == null) {
      notFound();
    }

    const publishedDate =
      post.publishedAt == null
        ? null
        : new Date(post.publishedAt).toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });

    // Generate Article Schema.org structured data
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": post.title,
      "description": post.title, // Using title as description for now
      "image": post.mainImage ? urlFor(post.mainImage).width(1200).height(630).url() : 'https://anti-pepins.biscuits-ia.com/logo.webp',
      "author": {
        "@type": "Person",
        "name": post.author?.name ?? 'Équipe Anti Pépins'
      },
      "publisher": {
        "@type": "Organization",
        "name": "Anti-Pépins",
        "logo": {
          "@type": "ImageObject",
          "url": "https://anti-pepins.biscuits-ia.com/logo.webp"
        }
      },
      "datePublished": post.publishedAt ?? new Date().toISOString(),
      "dateModified": post.publishedAt ?? new Date().toISOString(),
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": `https://anti-pepins.biscuits-ia.com/blog/${slug}`
      }
    };

    return (
      <MainLayout>
        {/* Article Schema.org structured data */}
        <Script
          id="article-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(articleSchema)
          }}
        />
        {/* Hero article */}
        <section
          className="relative bg-emerald-600 from-slate-500 via-slate-800 pt-16 pb-32 overflow-hidden"
          aria-labelledby="post-heading"
        >
          {/* Decorative dot grid */}
          <div
            className="absolute inset-0 opacity-5 pointer-events-none"
            aria-hidden="true"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
              backgroundSize: '32px 32px',
            }}
          />
          <div className="absolute -bottom-32 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-emerald-600/10 blur-3xl pointer-events-none" aria-hidden="true" />

          <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
            {/* Back link */}
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-emerald-200 hover:text-emerald-300 text-sm font-medium mb-8 transition-colors"
            >
              ← Retour au blog
            </Link>

            {/* Categories */}
            {post.categories != null && post.categories.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
                {post.categories.map((cat) => (
                  <span
                    key={cat.slug?.current ?? cat.title}
                    className="text-xs font-bold bg-emerald-500/20 border border-emerald-500/40 text-emerald-50 px-3 py-1.5 tracking-wide uppercase"
                  >
                    {cat.title}
                  </span>
                ))}
              </div>
            )}

            <h1
              id="post-heading"
              className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-6 leading-tight"
            >
              {post.title}
            </h1>
          </div>

            <div className="flex items-center justify-center gap-5 text-sm text-slate-50">
              {publishedDate != null && (
                <span className="text-gray-100 text-[16px] bg-emerald-900 p-1" aria-hidden="true">Publié le <time dateTime={post.publishedAt ?? undefined}>{publishedDate}</time>
                  </span>
              )}
            </div>

        </section>

        {/* Main image — overlapping hero */}
        {post.mainImage != null && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-20 relative z-10 mb-0">
            <div className="relative h-72 sm:h-96 w-full overflow-hidden shadow-2xl ring-1 ring-white/10">
              <Image
                src={urlFor(post.mainImage).width(1200).height(600).url()}
                alt={post.title ?? "Image de l'article"}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 90vw, 1000px"
                className="object-cover"
                priority
              />
            </div>
          </div>
        )}

        {/* Article body */}
        <section className="py-12 sm:py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <article>
              <PortableText
                value={post.body}
                components={portableTextComponents}
              />
            </article>

            {/* Footer article */}
            <div className="mt-16 pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="text-center sm:text-left">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Écrit par</p>
                <p className="font-semibold text-slate-800">{post.author?.name ?? 'Équipe Anti Pépins'}</p>
              </div>

              <Link
                href="/blog"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-semibold text-sm transition-all"
              >
                ← Tous les articles
              </Link>
            </div>

        {/* Share / report CTA */}
        <div className="mt-10 bg-gradient-to-br from-slate-900 to-slate-800 p-8 text-center">
          <span className="text-3xl" aria-hidden="true">🚨</span>
          <h2 className="text-xl font-bold text-white mt-3 mb-2">
            Vous avez été victime d&#39;une arnaque&nbsp;?
          </h2>
          <p className="text-slate-400 text-sm mb-5">
            Signalez-la sur notre plateforme pour alerter la communauté et aider d&#39;autres personnes.
          </p>
          <Link
            href="/signalement"
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm transition-colors shadow-lg shadow-emerald-900/30"
          >
            Signaler une arnaque →
          </Link>
        </div>
      </div>
    </section>
  </MainLayout>
);
  } catch (error) {
    console.error("Erreur lors du chargement de l'article :", error);
    return <EmptyState />;
  }
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const rawPost: unknown = await previewClient.fetch(POST_QUERY, { slug });
    const post: FullPost | null = isValidPost(rawPost) ? rawPost : null;

    if (post == null) {
      return {
        title: 'Article introuvable - Anti Pépins',
        description: "L'article que vous cherchez n'existe pas ou a été supprimé.",
      };
    }

    const title = post.title ?? 'Article - Anti Pépins';
    const description = post.title ?? 'Lisez notre article sur les arnaques et protégez-vous.';
    const imageUrl = post.mainImage ? urlFor(post.mainImage).width(1200).height(630).url() : 'https://anti-pepins.biscuits-ia.com/logo.webp';

    return {
      title: `${title} | Anti-Pépins`,
      description: description,
      keywords: ['article arnaque', 'conseils anti-arnaque', 'protection escroquerie', 'arnaque en ligne', 'arnaque internet'],
      openGraph: {
        title: `${title} | Anti-Pépins`,
        description: description,
        type: 'article',
        url: `https://anti-pepins.biscuits-ia.com/blog/${slug}`,
        images: [{
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        }],
      },
      twitter: {
        card: 'summary_large_image',
        title: `${title} | Anti-Pépins`,
        description: description,
        images: [imageUrl],
      },
      alternates: {
        canonical: `https://anti-pepins.biscuits-ia.com/blog/${slug}`,
      },
    };
  } catch (error) {
    console.error('Erreur lors de la génération des métadonnées :', error);
    return {
      title: 'Article introuvable - Anti Pépins',
      description: "L'article que vous cherchez n'existe pas ou a été supprimé.",
    };
  }
}