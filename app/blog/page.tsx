import type { Metadata } from 'next';
import Link from 'next/link';
import {
  getAllPosts,
  getAllCategories,
  paginatePosts,
  POSTS_PER_PAGE,
} from '@/lib/blog/loader';
import { MainLayout } from '@/components/layout';
import { blogListingOgImageUrl } from '@/lib/blog/og';
import { PostGrid } from '@/components/blog/PostGrid';
import { getCategoryMeta } from '@/lib/blog/category-icons';

// Sous ce seuil, une catégorie est un fourre-tout à un ou deux articles : la
// proposer comme filtre rapide sur l'index créerait un mur de puces peu
// utiles plutôt qu'une vraie navigation (30 catégories pour 29 articles).
const MIN_POSTS_FOR_QUICK_FILTER = 2;

const TITLE = 'Blog Anti-Pépins';
const DESCRIPTION =
  'Conseils, guides et actualités pour repérer, éviter et signaler les arnaques en ligne.';
// Titre distinct pour la balise <title> : `TITLE` sert aux cartes OG et à
// l'image générée, mais la marque y est déjà — le template racine la doublerait.
const SEO_TITLE = 'Blog : guides et actualités anti-arnaque';
const SEO_DESCRIPTION =
  "Phishing, faux SMS, arnaques bancaires ou sentimentales : nos articles décryptent les techniques des escrocs et vous donnent les réflexes pour les déjouer.";

export const metadata: Metadata = {
  title: SEO_TITLE,
  description: SEO_DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: 'website',
    locale: 'fr_FR',
    siteName: 'Anti-Pépins',
    url: '/blog',
    images: [
      {
        url: blogListingOgImageUrl({ title: TITLE, subtitle: DESCRIPTION }),
        width: 1200,
        height: 630,
        alt: TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: [blogListingOgImageUrl({ title: TITLE, subtitle: DESCRIPTION })],
  },
  alternates: {
    canonical: '/blog',
  },
};

export default function BlogIndexPage(): React.ReactElement {
  const allPosts = getAllPosts();
  const [firstPage, ...rest] = paginatePosts(allPosts, POSTS_PER_PAGE);
  const totalPages = 1 + rest.length;
  const categories = getAllCategories();
  const quickFilters = categories.filter(
    (c) => c.count >= MIN_POSTS_FOR_QUICK_FILTER,
  );

  return (
    <MainLayout>
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <header className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">
              Blog Anti-Pépins
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl text-balance">
              Guides pour repérer et signaler les arnaques
            </h1>
            <p className="mt-4 text-lg text-slate-600 leading-relaxed text-pretty">
              Écrits par notre équipe pour vous aider à identifier les
              fraudes, protéger vos comptes et réagir en cas de problème.
            </p>
          </div>

          <dl className="flex shrink-0 gap-6 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-5 sm:gap-10">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Guides
              </dt>
              <dd className="mt-1 text-3xl font-bold tabular-nums text-brand-700">
                {allPosts.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Types d&apos;arnaques
              </dt>
              <dd className="mt-1 text-3xl font-bold tabular-nums text-brand-700">
                {categories.length}
              </dd>
            </div>
          </dl>
        </header>

        {quickFilters.length > 0 && (
          <nav
            aria-label="Catégories fréquentes"
            className="mt-8 flex flex-wrap gap-2 border-t border-slate-100 pt-6"
          >
            {quickFilters.map(({ name, count }) => {
              const { label, icon: Icon } = getCategoryMeta(name);
              return (
                <Link
                  key={name}
                  href={`/blog/categorie/${name}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
                >
                  <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {label}
                  <span className="text-slate-400">({count})</span>
                </Link>
              );
            })}
          </nav>
        )}

        <PostGrid
          posts={firstPage ?? []}
          featureFirst
          pagination={
            totalPages > 1
              ? { basePath: '/blog', currentPage: 1, totalPages }
              : undefined
          }
        />
      </main>
    </MainLayout>
  );
}
