import Link from 'next/link';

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

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-2">
      {hasPrevious ? (
        <Link
          href={currentPage === 2 ? basePath : `${basePath}/page/${currentPage - 1}`}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          ← Précédent
        </Link>
      ) : (
        <span className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-400 cursor-not-allowed">
          ← Précédent
        </span>
      )}

      <span className="text-sm text-slate-600">
        Page {currentPage} sur {totalPages}
      </span>

      {hasNext ? (
        <Link
          href={`${basePath}/page/${currentPage + 1}`}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          Suivant →
        </Link>
      ) : (
        <span className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-400 cursor-not-allowed">
          Suivant →
        </span>
      )}
    </nav>
  );
}
