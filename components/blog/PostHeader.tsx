import Link from 'next/link';
import { Calendar, Clock, User } from 'lucide-react';
import type { Post, Author } from '@/lib/blog/types';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function PostHeader({
  post,
  author,
}: {
  post: Post;
  author: Author | null;
}): React.ReactElement {
  const fm = post.frontmatter;

  return (
    <header className="mb-8">
      <div className="flex flex-wrap gap-2">
        {fm.categories.map((cat) => (
          <span
            key={cat}
            className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
          >
            {cat}
          </span>
        ))}
      </div>

      <h1 className="mt-4 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
        {fm.title}
      </h1>

      <p className="mt-4 text-lg text-slate-600 leading-relaxed">
        {fm.excerpt}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-slate-600">
        {author && (
          <div className="flex items-center gap-2">
            <User className="h-4 w-4" aria-hidden="true" />
            <Link
              href={`/blog/auteur/${author.id}`}
              className="font-medium text-slate-900 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
            >
              {author.frontmatter.name}
            </Link>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4" aria-hidden="true" />
          <time dateTime={fm.datePublished}>
            {formatDate(fm.datePublished)}
          </time>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>{post.readingTimeMin} min de lecture</span>
        </div>
      </div>

      {fm.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-500">Tags :</span>
          {fm.tags.map((tag) => (
            <span
              key={tag}
              className="text-sm text-slate-600"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {fm.cover && (
        <figure className="mt-8">
          {/* eslint-disable-next-line @next/next/no-img-element -- cover dimensions are author-controlled, not worth the next/image sizing complexity */}
          <img
            src={fm.cover.src}
            alt={fm.cover.alt}
            className="w-full rounded-xl object-cover"
            loading="eager"
          />
          {fm.cover.credit && (
            <figcaption className="mt-2 text-right text-xs text-slate-500">
              {fm.cover.credit}
            </figcaption>
          )}
        </figure>
      )}
    </header>
  );
}
