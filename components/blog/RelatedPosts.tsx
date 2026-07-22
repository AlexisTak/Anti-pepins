import Link from 'next/link';
import type { Post, Author } from '@/lib/blog/types';

interface RelatedPostsProps {
  posts: Post[];
  authors: Map<string, Author>;
}

export function RelatedPosts({
  posts,
  authors,
}: RelatedPostsProps): React.ReactElement | null {
  if (posts.length === 0) return null;

  return (
    <aside aria-label="Articles similaires" className="my-12">
      <h2 className="mb-4 text-xl font-bold text-slate-900">
        Articles similaires
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {posts.map((post) => {
          const author = authors.get(post.frontmatter.author);
          return (
            <article
              key={post.slug}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <Link
                href={`/blog/${post.slug}`}
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
              >
                <h3 className="font-semibold text-slate-900 hover:text-brand-700">
                  {post.frontmatter.title}
                </h3>
              </Link>
              <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                {post.frontmatter.excerpt}
              </p>
              {author && (
                <p className="mt-3 text-xs text-slate-500">
                  Par{' '}
                  <Link
                    href={`/blog/auteur/${author.id}`}
                    className="text-brand-700 hover:underline"
                  >
                    {author.frontmatter.name}
                  </Link>
                </p>
              )}
            </article>
          );
        })}
      </div>
    </aside>
  );
}
