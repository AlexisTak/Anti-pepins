import type { Metadata } from 'next';
import {
  getAllPosts,
  getAuthor,
  paginatePosts,
  POSTS_PER_PAGE,
} from '@/lib/blog/loader';
import { MainLayout } from '@/components/layout';
import { blogListingOgImageUrl } from '@/lib/blog/og';
import { PostGrid } from '@/components/blog/PostGrid';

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

  return (
    <MainLayout>
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <header className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">
            Blog Anti-Pépins
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl text-balance">
            Guides pour repérer et signaler les arnaques
          </h1>
          <p className="mt-4 text-lg text-slate-600 leading-relaxed text-pretty">
            {allPosts.length} articles écrits par notre équipe pour vous aider à
            identifier les fraudes, protéger vos comptes et réagir en cas de
            problème.
          </p>
        </header>
        <PostGrid
          posts={firstPage ?? []}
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
