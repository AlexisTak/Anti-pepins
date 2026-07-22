import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllCategories, getPostsByCategory } from '@/lib/blog/loader';
import { getAuthor } from '@/lib/blog/loader';
import { PostCard } from '@/components/blog/PostCard';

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
  return {
    title: `Catégorie ${cat}`,
    description: `Articles dans la catégorie ${cat} sur le blog Anti-Pépins.`,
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

  return (
    <main className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-900">
        Catégorie : {cat}
      </h1>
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
  );
}
