import Link from 'next/link';
import type { Post, Author } from '@/lib/blog/types';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function PostCard({
  post,
  author,
}: {
  post: Post;
  author: Author;
}): React.ReactElement {
  const fm = post.frontmatter;
  const category = fm.categories[0];

  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <Link
        href={`/blog/${post.slug}`}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
      >
        <h2 className="text-lg font-bold text-slate-900 hover:text-brand-700">
          {fm.title}
        </h2>
      </Link>

      <p className="mt-2 line-clamp-3 text-sm text-slate-600 leading-relaxed">
        {fm.excerpt}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="rounded-full bg-brand-50 px-2 py-1 font-medium text-brand-700">
          {category}
        </span>
        <span aria-hidden="true">·</span>
        <time dateTime={fm.datePublished}>{formatDate(fm.datePublished)}</time>
        <span aria-hidden="true">·</span>
        <span>{post.readingTimeMin} min de lecture</span>
      </div>

      <p className="mt-3 text-sm font-medium text-slate-700">
        Par{' '}
        <Link
          href={`/blog/auteur/${author.id}`}
          className="text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
        >
          {author.frontmatter.name}
        </Link>
      </p>
    </article>
  );
}
