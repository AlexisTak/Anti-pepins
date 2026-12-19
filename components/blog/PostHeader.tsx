import Link from 'next/link';
import { Calendar, Clock, User } from 'lucide-react';
import type { Post, Author } from '@/lib/blog/types';
import { getCategoryMeta } from '@/lib/blog/category-icons';
import { resolveCoverDimensions } from '@/lib/blog/cover-dimensions';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export async function PostHeader({
  post,
  author,
}: {
  post: Post;
  author: Author | null;
}): Promise<React.ReactElement> {
  const fm = post.frontmatter;
  const coverDimensions = fm.cover ? await resolveCoverDimensions(fm.cover) : null;

  return (
    <header className="mb-12 pb-8 border-b border-slate-200">
      <div className="flex flex-wrap gap-2">
        {fm.categories.map((cat) => {
          const { label, icon: Icon } = getCategoryMeta(cat);
          return (
            <Link
              key={cat}
              href={`/blog/categorie/${cat}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200/60 transition-colors hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </div>

      <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl text-balance">
        {fm.title}
      </h1>

      {fm.excerpt && (
        <p className="mt-5 max-w-3xl text-xl text-slate-600 leading-relaxed text-pretty">
          {fm.excerpt}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-600">
        {author && (
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <Link
              href={`/blog/auteur/${author.id}`}
              className="font-medium text-slate-900 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
            >
              {author.frontmatter.name}
            </Link>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <time dateTime={fm.datePublished}>
            {formatDate(fm.datePublished)}
          </time>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>{post.readingTimeMin} min de lecture</span>
        </div>
      </div>

      {fm.tags.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-2">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Tags
          </span>
          {fm.tags.map((tag) => (
            <Link
              key={tag}
              href={`/blog/tag/${tag}`}
              className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200 transition-colors hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              #{tag}
            </Link>
          ))}
        </div>
      )}

      {fm.cover && coverDimensions && (
        <figure className="mt-10">
          {/* eslint-disable-next-line @next/next/no-img-element -- local assets and editor-provided remote dimensions reserve native image space without remote optimizer configuration */}
          <img
            src={fm.cover.src}
            alt={fm.cover.alt}
            width={coverDimensions.width}
            height={coverDimensions.height}
            className="h-auto w-full rounded-2xl object-cover shadow-sm"
            loading="eager"
          />
          {fm.cover.credit && (
            <figcaption className="mt-3 text-right text-xs text-slate-500">
              {fm.cover.credit}
            </figcaption>
          )}
        </figure>
      )}
    </header>
  );
}
