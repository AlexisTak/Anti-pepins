import Link from 'next/link';
import { Clock } from 'lucide-react';
import type { Post, Author } from '@/lib/blog/types';
import { getCategoryMeta } from '@/lib/blog/category-icons';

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
  featured = false,
}: {
  post: Post;
  author: Author;
  /** Mise en avant du dernier article sur l'index du blog : plus grand,
   * horizontal dès `lg`, extrait non tronqué. Un seul par page. */
  featured?: boolean;
}): React.ReactElement {
  const fm = post.frontmatter;
  const { label, icon: Icon } = getCategoryMeta(fm.categories[0]);

  return (
    <article
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
    >
      {/* Trait de garde qui se déploie au survol — même geste que le
          soulignement épais des liens d'article (.post-prose a), décliné en
          repère de carte plutôt que de texte. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-brand-500 transition-transform duration-300 ease-out group-hover:scale-x-100"
      />

      <div
        className={[
          'flex flex-1 flex-col p-6',
          featured ? 'lg:p-8' : '',
        ].join(' ')}
      >
        <div className="flex items-center gap-2.5">
          <span
            className={[
              'inline-flex shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 transition-colors duration-200 group-hover:bg-brand-600 group-hover:text-white',
              featured ? 'h-11 w-11' : 'h-9 w-9',
            ].join(' ')}
          >
            <Icon className={featured ? 'h-5 w-5' : 'h-4 w-4'} aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </span>
        </div>

        <Link
          href={`/blog/${post.slug}`}
          className="mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
        >
          {featured && (
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-700">
              Dernier article
            </span>
          )}
          <h2
            className={[
              'font-bold leading-snug text-slate-900 transition-colors group-hover:text-brand-700',
              featured ? 'text-2xl' : 'text-lg',
            ].join(' ')}
          >
            {fm.title}
          </h2>
        </Link>

        <p
          className={[
            'mt-3 text-sm leading-relaxed text-slate-600',
            featured ? 'lg:text-base' : 'line-clamp-3',
          ].join(' ')}
        >
          {fm.excerpt}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <time dateTime={fm.datePublished}>{formatDate(fm.datePublished)}</time>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {post.readingTimeMin} min
          </span>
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
      </div>
    </article>
  );
}
