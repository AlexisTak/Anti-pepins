import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllCategories, getPostsByCategory, getAuthor } from '@/lib/blog/loader';
import { PostCard } from '@/components/blog/PostCard';
import { MainLayout } from '@/components/layout';
import { blogListingOgImageUrl } from '@/lib/blog/og';
import { getCategoryMeta } from '@/lib/blog/category-icons';

interface CategoryPageProps {
  params: Promise<{ cat: string }>;
}

export async function generateStaticParams(): Promise<{ cat: string }[]> {
  const categories = getAllCategories();
  return categories.map((c) => ({ cat: c.name }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { cat } = await params;
  const { label } = getCategoryMeta(cat);
  const title = `Catégorie ${label} — Blog Anti-Pépins`;
  const description = `Tous nos articles de la catégorie « ${label} » : décryptages, exemples réels et conseils concrets pour repérer et signaler les arnaques en ligne.`;
  const url = `/blog/categorie/${cat}`;
  const ogImage = blogListingOgImageUrl({ title: `Catégorie ${label}`, subtitle: 'Blog Anti-Pépins' });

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
    robots: { index: true, follow: true },
  };
}

export default async function CategoryPage({
  params,
}: CategoryPageProps): Promise<React.ReactElement> {
  const { cat } = await params;
  const categories = getAllCategories();
  if (!categories.some((c) => c.name === cat)) {
    notFound();
  }

  const posts = getPostsByCategory(cat);
  const { label, icon: Icon } = getCategoryMeta(cat);

  return (
    <MainLayout>
      <main className="mx-auto max-w-7xl px-4 py-12">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="text-3xl font-bold text-slate-900">{label}</h1>
        </div>
        <p className="mt-3 text-slate-600">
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
