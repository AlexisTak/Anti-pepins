import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { MainLayout } from '@/components/layout';
import { previewClient } from '@/sanity/client';
import { urlFor } from '@/sanity/image';
import { POSTS_QUERY, type Post } from '@/sanity/queries';
import { NewsletterForm } from '@/components/NewsletterForm';
import Script from 'next/script';

export const metadata: Metadata = {
  title: 'Blog Anti-Arnaques | Actualités et Conseils de Protection - Anti-Pépins',
  description:
    'Actualités, conseils et alertes pour vous protéger des arnaques en ligne. Découvrez nos articles sur les dernières escroqueries, les techniques de protection et les témoignages de victimes. Restons vigilants ensemble contre les arnaques.',
  keywords: ['blog arnaque', 'actualités arnaques', 'conseils anti-arnaque', 'protection escroquerie', 'arnaque en ligne', 'arnaque internet', 'arnaque téléphone', 'arnaque email', 'témoignage arnaque'],
  openGraph: {
    title: 'Blog Anti-Arnaques | Actualités et Conseils de Protection',
    description: 'Découvrez nos articles sur les dernières escroqueries et apprenez à vous protéger des arnaques en ligne.',
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/blog',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 1200,
      height: 630,
      alt: 'Blog Anti-Pépins - Actualités contre les arnaques',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blog Anti-Arnaques | Actualités et Conseils de Protection',
    description: 'Découvrez nos articles sur les dernières escroqueries et apprenez à vous protéger des arnaques en ligne.',
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/blog',
  },
};

function isValidPost(post: unknown): post is Post {
  return (
    typeof post === 'object' &&
    post !== null &&
    '_id' in post &&
    typeof (post as Post)._id === 'string'
  );
}

function EmptyState(): React.JSX.Element {
  return (
    <div className="text-center py-32">
      <div className="inline-flex items-center justify-center w-20 h-20 bg-emerald-50 mb-6">
        <span className="text-4xl" aria-hidden="true">📝</span>
      </div>
      <p className="text-xl font-semibold text-slate-700">Aucun article pour le moment</p>
      <p className="text-slate-400 mt-2">Revenez bientôt&nbsp;!</p>
    </div>
  );
}

function PostCardFeatured({ post }: Readonly<{ post: Post }>): React.JSX.Element {
  const publishedDate =
    post.publishedAt == null
      ? null
      : new Date(post.publishedAt).toLocaleDateString('fr-FR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
  const slug = post.slug?.current;

  return (
    <article className="group relative grid md:grid-cols-2 gap-0 bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300">
      {/* Image */}
      <div className="relative h-64 md:h-full min-h-[280px] bg-gradient-to-br from-emerald-50 to-slate-100 overflow-hidden">
        {post.mainImage == null ? (
          <div className="flex items-center justify-center h-full text-6xl" aria-hidden="true">
            📰
          </div>
        ) : (
          <Image
            src={urlFor(post.mainImage).width(800).height(600).url()}
            alt={post.title ?? "Image de l'article"}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        )}
        {/* Badge featured */}
        <div className="absolute top-4 left-4 bg-emerald-500 text-white text-xs font-bold px-3 py-1.5  tracking-wide uppercase shadow">
          À la une
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col justify-center p-8 md:p-10">
        {post.categories != null && post.categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {post.categories.map((cat) => (
              <span
                key={cat.slug?.current ?? cat.title}
                className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1"
              >
                {cat.title}
              </span>
            ))}
          </div>
        )}

        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4 leading-tight group-hover:text-emerald-700 transition-colors">
          {slug == null ? (
            post.title
          ) : (
            <Link href={`/blog/${slug}`}>{post.title}</Link>
          )}
        </h2>

        <div className="flex items-center gap-4 text-sm text-slate-400 mb-6">
          {post.author?.name != null && (
            <span className="flex items-center gap-1.5">
              <span className="w-6 h-6  bg-emerald-100 flex items-center justify-center text-xs" aria-hidden="true">✍️</span>
              {post.author.name}
            </span>
          )}
          {publishedDate != null && (
            <time dateTime={post.publishedAt ?? undefined} className="text-slate-400">
              {publishedDate}
            </time>
          )}
        </div>

        {slug != null && (
          <Link
            href={`/blog/${slug}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-600 hover:text-emerald-800 transition-colors group/btn"
          >
            Lire l&apos;article
            <span className="group-hover/btn:translate-x-1 transition-transform">→</span>
          </Link>
        )}
      </div>
    </article>
  );
}

function PostCard({ post }: Readonly<{ post: Post }>): React.JSX.Element {
  const publishedDate =
    post.publishedAt == null
      ? null
      : new Date(post.publishedAt).toLocaleDateString('fr-FR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
  const slug = post.slug?.current;

  return (
    <article className="group flex flex-col bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
      {/* Image */}
      <div className="relative h-48 bg-gradient-to-br from-slate-100 to-emerald-50 overflow-hidden shrink-0">
        {post.mainImage == null ? (
          <div className="flex items-center justify-center h-full text-5xl" aria-hidden="true">
            📰
          </div>
        ) : (
          <Image
            src={urlFor(post.mainImage).width(600).height(400).url()}
            alt={post.title ?? "Image de l'article"}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-6">
        {post.categories != null && post.categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {post.categories.map((cat) => (
              <span
                key={cat.slug?.current ?? cat.title}
                className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5"
              >
                {cat.title}
              </span>
            ))}
          </div>
        )}

        <h2 className="text-lg font-bold text-slate-900 mb-3 line-clamp-2 leading-snug group-hover:text-emerald-700 transition-colors">
          {slug == null ? (
            post.title
          ) : (
            <Link href={`/blog/${slug}`}>{post.title}</Link>
          )}
        </h2>

        <div className="flex items-center justify-between text-xs text-slate-400 mt-auto pt-4 border-t border-slate-100">
          {post.author?.name != null && (
            <span className="flex items-center gap-1">
              <span aria-hidden="true">✍️</span>
              {post.author.name}
            </span>
          )}
          {publishedDate != null && (
            <time dateTime={post.publishedAt ?? undefined}>{publishedDate}</time>
          )}
        </div>

        {slug != null && (
          <Link
            href={`/blog/${slug}`}
            className="mt-4 inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 hover:border-emerald-300 transition-all duration-200"
          >
            Lire l&apos;article
          </Link>
        )}
      </div>
    </article>
  );
}

export default async function BlogPage(): Promise<React.JSX.Element> {
  const rawPosts: unknown = await previewClient.fetch(POSTS_QUERY);
  const posts: Post[] = Array.isArray(rawPosts) ? rawPosts.filter(isValidPost) : [];

  const [featuredPost, ...restPosts] = posts;

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "name": "Blog Anti-Arnaques - Anti-Pépins",
    "description": "Actualités, conseils et alertes pour vous protéger des arnaques en ligne. Découvrez nos articles sur les dernières escroqueries, les techniques de protection et les témoignages de victimes.",
    "url": "https://anti-pepins.biscuits-ia.com/blog",
    "publisher": {
      "@type": "Organization",
      "name": "Anti-Pépins",
      "url": "https://anti-pepins.biscuits-ia.com",
      "logo": "https://anti-pepins.biscuits-ia.com/logo.webp"
    }
  };

  return (
    <MainLayout>
      <Script
        id="blog-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
      />
      {/* Hero */}
      <section className="relative bg-emerald-600 0 from-slate-900 via-slate-800 to-emerald-900 py-20 overflow-hidden" aria-labelledby="blog-heading">
        {/* Decorative background */}

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center"> 
          <h1 id="blog-heading" className="text-4xl md:text-5xl font-extrabold text-white mb-5 leading-tight">
            Protégez-vous des arnaques
          </h1>
          <p className="text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Actualités, alertes et conseils pratiques pour reconnaître les escroqueries
            et agir en toute sécurité.
          </p>

          {/* Stats strip */}
          <div className="flex items-center justify-center gap-8 mt-10 pt-8 border-t border-white/10">
            {[
              { value: posts.length, label: 'Articles' },
              { value: '100%', label: 'Gratuit' },
              { value: '🇫🇷', label: 'En français' },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-2xl font-extrabold text-emerald-100">{value}</div>
                <div className="text-lg text-slate-200 uppercase tracking-wide mt-0.5">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Articles */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {posts.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-12">
              {/* Featured post */}
              {featuredPost != null && (
                <div>
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                    Dernier article
                  </h2>
                  <PostCardFeatured post={featuredPost} />
                </div>
              )}

              {/* Grid */}
              {restPosts.length > 0 && (
                <div>
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                    Tous les articles
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {restPosts.map((post) => (
                      <PostCard key={post._id} post={post} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* CTA newsletter */}
      <section className="py-16 bg-white border-t border-slate-100">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-emerald-100 mb-5">
            <span className="text-2xl" aria-hidden="true">🔔</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3">
            Restez alerté des nouvelles arnaques
          </h2>
          <p className="text-slate-500 mb-6">
            Rejoignez notre collectif et recevez nos alertes et conseils directement dans votre boîte mail.
          </p>
          <div className="max-w-md mx-auto">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </MainLayout>
  );
}