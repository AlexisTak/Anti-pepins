import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  basePath: string;
  currentPage: number;
  totalPages: number;
}

export function Pagination({
  basePath,
  currentPage,
  totalPages,
}: PaginationProps): React.ReactElement | null {
  if (totalPages <= 1) return null;

  const hasPrevious = currentPage > 1;
  const hasNext = currentPage < totalPages;

  // Génère la liste des pages à afficher : 1, …, current-1, current, current+1, …, last
  const pageNumbers: (number | 'ellipsis')[] = [];
  const window = 1;
  for (let i = 1; i <= totalPages; i += 1) {
    if (
      i === 1 ||
      i === totalPages ||
      (i >= currentPage - window && i <= currentPage + window)
    ) {
      pageNumbers.push(i);
    } else if (
      pageNumbers[pageNumbers.length - 1] !== 'ellipsis'
    ) {
      pageNumbers.push('ellipsis');
    }
  }

  const linkFor = (page: number): string =>
    page === 1 ? basePath : `${basePath}/page/${page}`;

  return (
    <nav
      aria-label="Pagination"
      className="mt-16 flex flex-col items-center gap-4 sm:flex-row sm:justify-between"
    >
      <p className="text-sm text-slate-600">
        Page <span className="font-semibold text-slate-900">{currentPage}</span>{' '}
        sur <span className="font-semibold text-slate-900">{totalPages}</span>
      </p>

      <div className="flex items-center gap-1">
        {hasPrevious ? (
          <Link
            href={linkFor(currentPage - 1)}
            aria-label="Page précédente"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Précédent</span>
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-400 cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Précédent</span>
          </span>
        )}

        <ol className="flex items-center gap-1">
          {pageNumbers.map((p, idx) =>
            p === 'ellipsis' ? (
              <li
                key={`e-${idx}`}
                className="px-2 text-slate-400"
                aria-hidden="true"
              >
                …
              </li>
            ) : p === currentPage ? (
              <li key={p}>
                <span
                  aria-current="page"
                  className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg bg-brand-600 px-3 text-sm font-semibold text-white"
                >
                  {p}
                </span>
              </li>
            ) : (
              <li key={p}>
                <Link
                  href={linkFor(p)}
                  aria-label={`Page ${p}`}
                  className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
                >
                  {p}
                </Link>
              </li>
            ),
          )}
        </ol>

        {hasNext ? (
          <Link
            href={linkFor(currentPage + 1)}
            aria-label="Page suivante"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
          >
            <span className="hidden sm:inline">Suivant</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-400 cursor-not-allowed"
          >
            <span className="hidden sm:inline">Suivant</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
