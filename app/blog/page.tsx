import type { Metadata } from 'next';
import { getAllPosts, getAuthor } from '@/lib/blog/loader';
import { PostCard } from '@/components/blog/PostCard';
import { MainLayout } from '@/components/layout';
import { blogListingOgImageUrl } from '@/lib/blog/og';

const TITLE = 'Blog Anti-Pépins';
const DESCRIPTION =
  'Conseils, guides et actualités pour repérer, éviter et signaler les arnaques en ligne.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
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
  const posts = getAllPosts();

  return (
    <MainLayout>
      <main className="mx-auto max-w-7xl px-4 py-12">
        <h1 className="text-3xl font-bold text-slate-900">Blog</h1>
        <p className="mt-2 text-slate-600">
          Guides pratiques pour repérer et signaler les arnaques.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => {
            const author = getAuthor(post.frontmatter.author);
            if (!author) return null;
            return <PostCard key={post.slug} post={post} author={author} />;
          })}
        </div>
      </main>
    </MainLayout>
  );
}
