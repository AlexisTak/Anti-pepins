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
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-transform transition-colors transition-shadow hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md">
      <Link
        href={`/blog/${post.slug}`}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
      >
        <h2 className="text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-brand-700">
          {fm.title}
        </h2>
      </Link>

      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
        {fm.excerpt}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">
          {category}
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <time dateTime={fm.datePublished}>{formatDate(fm.datePublished)}</time>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>{post.readingTimeMin} min</span>
      </div>

      <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-600">
        Par{' '}
        <Link
          href={`/blog/auteur/${author.id}`}
          className="font-medium text-slate-900 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
        >
          {author.frontmatter.name}
        </Link>
      </p>
    </article>
  );
}
