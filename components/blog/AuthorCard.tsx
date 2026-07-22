import Link from 'next/link';
import type { Author } from '@/lib/blog/types';

export function AuthorCard({ author }: { author: Author }): React.ReactElement {
  const { frontmatter: fm, id } = author;
  const links = [
    { key: 'x', label: 'X', href: fm.links?.x },
    { key: 'linkedin', label: 'LinkedIn', href: fm.links?.linkedin },
    { key: 'website', label: 'Site', href: fm.links?.website },
  ].filter((l): l is { key: string; label: string; href: string } =>
    Boolean(l.href),
  );

  return (
    <aside
      aria-labelledby="author-card-title"
      className="my-10 rounded-xl border border-slate-200 bg-slate-50/60 p-6"
    >
      <div className="flex items-start gap-4">
        {fm.avatar ? (
          <img
            src={fm.avatar}
            alt=""
            className="h-16 w-16 rounded-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 text-xl font-bold text-white">
            {fm.name.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="flex-1">
          <p id="author-card-title" className="text-sm text-slate-500">
            Écrit par
          </p>
          <Link
            href={`/blog/auteur/${id}`}
            className="text-lg font-bold text-slate-900 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
          >
            {fm.name}
          </Link>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            {fm.bio}
          </p>

          {links.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-3 text-sm">
              {links.map((link) => (
                <li key={link.key}>
                  <a
                    href={link.href}
                    className="text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}
