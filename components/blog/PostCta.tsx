import Link from 'next/link';
import { ShieldAlert, FileText } from 'lucide-react';

export function PostCta(): React.ReactElement {
  return (
    <aside
      aria-label="Agir"
      className="my-10 rounded-xl border border-brand-200 bg-brand-50 p-6"
    >
      <h2 className="mb-2 text-lg font-bold text-slate-900">
        Vous avez repéré une arnaque ?
      </h2>
      <p className="mb-4 text-sm leading-relaxed text-slate-700">
        Analysez un message, une URL ou un numéro suspect en quelques secondes,
        ou signalez l&apos;incident pour aider la communauté.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/analyze"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          Analyser un message
        </Link>
        <Link
          href="/report"
          className="inline-flex items-center gap-2 rounded-lg border border-brand-300 bg-white px-4 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Signaler une arnaque
        </Link>
      </div>
    </aside>
  );
}
