import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllPosts, getAuthor, getPostsByAuthor } from '@/lib/blog/loader';
import { PostCard } from '@/components/blog/PostCard';

interface AuthorPageProps {
  params: Promise<{ author: string }>;
}

export async function generateStaticParams(): Promise<{ author: string }[]> {
  const posts = getAllPosts();
  const authorIds = new Set(posts.map((p) => p.frontmatter.author));
  return Array.from(authorIds).map((id) => ({ author: id }));
}

export async function generateMetadata({
  params,
}: AuthorPageProps): Promise<Metadata> {
  const { author } = await params;
  const authorEntity = getAuthor(author);
  const name = authorEntity?.frontmatter.name ?? author;
  return {
    title: `Articles de ${name}`,
    description: `Retrouvez tous les articles écrits par ${name} sur le blog Anti-Pépins.`,
    robots: { index: true, follow: true },
  };
}

export default async function AuthorPage({
  params,
}: AuthorPageProps): Promise<React.ReactElement> {
  const { author } = await params;
  const authorEntity = getAuthor(author);
  if (!authorEntity) {
    notFound();
  }

  const posts = getPostsByAuthor(author);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8 flex items-start gap-4">
        {authorEntity.frontmatter.avatar ? (
          <img
            src={authorEntity.frontmatter.avatar}
            alt=""
            className="h-20 w-20 rounded-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-600 text-2xl font-bold text-white">
            {authorEntity.frontmatter.name.charAt(0).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {authorEntity.frontmatter.name}
          </h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            {authorEntity.frontmatter.bio}
          </p>
        </div>
      </div>

      <h2 className="mb-4 text-xl font-bold text-slate-900">
        Articles ({posts.length})
      </h2>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} author={authorEntity} />
        ))}
      </div>
    </main>
  );
}
