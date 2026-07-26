import { notFound } from 'next/navigation';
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

interface PageProps {
  params: Promise<{ page: string }>;
}

const TITLE = 'Blog Anti-Pépins';
const DESCRIPTION =
  'Conseils, guides et actualités pour repérer, éviter et signaler les arnaques en ligne.';
// Description SEO plus longue que `DESCRIPTION` (réservée au sous-titre de
// l'image OG, où le texte doit rester court).
const SEO_DESCRIPTION =
  "Phishing, faux SMS, arnaques bancaires ou sentimentales : nos articles décryptent les techniques des escrocs et vous donnent les réflexes pour les déjouer.";

/**
 * Pré-rendu SSG de toutes les pages sauf la première (déjà servie par
 * `/blog`). Le contenu est statique : pas de re-fetch côté client, pas de
 * rafraîchissement à la navigation. Les liens du composant `Pagination`
 * pointent vers `/blog/page/N` qui sont des pages HTML distinctes.
 */
export async function generateStaticParams(): Promise<{ page: string }[]> {
  const allPosts = getAllPosts();
  const totalPages = paginatePosts(allPosts, POSTS_PER_PAGE).length;
  return Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => ({
    page: String(i + 2),
  }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { page } = await params;
  const currentPage = Number(page);
  if (!Number.isFinite(currentPage) || currentPage < 2) return {};

  const url = `/blog/page/${page}`;
  const title = `${TITLE} — page ${currentPage}`;
  const ogImage = blogListingOgImageUrl({
    title,
    subtitle: DESCRIPTION,
  });

  return {
    title: { absolute: title },
    description: `${SEO_DESCRIPTION} Page ${currentPage}.`,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: DESCRIPTION,
      type: 'website',
      locale: 'fr_FR',
      siteName: 'Anti-Pépins',
      url,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: DESCRIPTION,
      images: [ogImage],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        'max-snippet': -1,
        'max-image-preview': 'large',
        'max-video-preview': -1,
      },
    },
  };
}

export default async function BlogPagedPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { page } = await params;
  const currentPage = Number(page);
  if (!Number.isFinite(currentPage) || currentPage < 2) {
    notFound();
  }

  const pages = paginatePosts(getAllPosts(), POSTS_PER_PAGE);
  const totalPages = pages.length;
  if (currentPage > totalPages) {
    notFound();
  }

  const posts = pages[currentPage - 1] ?? [];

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
            Tous nos articles pour apprendre à identifier les fraudes, protéger
            vos comptes et réagir en cas de problème.
          </p>
        </header>
        <PostGrid
          posts={posts}
          pagination={{
            basePath: '/blog',
            currentPage,
            totalPages,
          }}
        />
      </main>
    </MainLayout>
  );
}
