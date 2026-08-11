import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllTags, getPostsByTag, getAuthor } from '@/lib/blog/loader';
import { PostCard } from '@/components/blog/PostCard';
import { MainLayout } from '@/components/layout';
import { blogListingOgImageUrl } from '@/lib/blog/og';

interface TagPageProps {
  params: Promise<{ tag: string }>;
}

export async function generateStaticParams(): Promise<{ tag: string }[]> {
  const tags = getAllTags();
  return tags.map((t) => ({ tag: t.name }));
}

export async function generateMetadata({
  params,
}: TagPageProps): Promise<Metadata> {
  const { tag } = await params;
  const title = `Tag ${tag} — Blog Anti-Pépins`;
  // Formulation courte à dessein : le tag s'insère dans la phrase et certains
  // slugs font 30+ caractères — au-delà de ~160 Google tronque la description.
  const description = `Tous nos articles tagués « ${tag} » : signaux d'alerte, exemples concrets et bons réflexes pour ne pas tomber dans le piège.`;
  const url = `/blog/tag/${tag}`;
  // Un tag utilisé par un seul article n'apporte rien de plus que l'article
  // lui-même — page fine, exclue de l'index (mais toujours suivie).
  const tagInfo = getAllTags().find((t) => t.name === tag);
  const isThin = (tagInfo?.count ?? 0) <= 1;
  const ogImage = blogListingOgImageUrl({ title: `Tag ${tag}`, subtitle: 'Blog Anti-Pépins' });

  return {
    // `absolute` : la marque est déjà dans `title`, le template racine la
    // doublerait sinon.
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'fr_FR',
      siteName: 'Anti-Pépins',
      url,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
    robots: { index: !isThin, follow: true },
  };
}

export default async function TagPage({
  params,
}: TagPageProps): Promise<React.ReactElement> {
  const { tag } = await params;
  const tags = getAllTags();
  if (!tags.some((t) => t.name === tag)) {
    notFound();
  }

  const posts = getPostsByTag(tag);

  return (
    <MainLayout>
      <main className="mx-auto max-w-7xl px-4 py-12">
        <h1 className="text-3xl font-bold text-slate-900">Tag : {tag}</h1>
        <p className="mt-2 text-slate-600">
          {posts.length} article{posts.length > 1 && 's'}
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
