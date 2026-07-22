import React from 'react';
import { Lightbulb, ListChecks, HelpCircle } from 'lucide-react';
import { buildFaqQuestionJsonLd, type JsonLdNode } from '@/lib/blog/jsonld';
import type { PostFrontmatter } from '@/lib/blog/schema';

export function AISummary({
  summary,
  push,
}: {
  summary: PostFrontmatter['aiSummary'];
  push?: (node: JsonLdNode) => void;
}): React.ReactElement | null {
  if (!summary) return null;

  if (push) {
    for (const faq of summary.faq) {
      push(buildFaqQuestionJsonLd(faq.q, faq.a));
    }
  }

  return (
    <aside
      aria-label="Résumé"
      className="my-8 rounded-xl border border-amber-200 bg-amber-50/60 p-5"
    >
      <div className="flex items-start gap-3">
        <Lightbulb
          className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
          aria-hidden="true"
        />
        <div className="flex-1">
          <p className="text-sm font-medium leading-relaxed text-amber-900">
            {summary.tldr}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ListChecks className="h-4 w-4" aria-hidden="true" />
          Points clés
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          {summary.bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          Questions fréquentes
        </div>
        {summary.faq.map((faq, index) => (
          <details
            key={index}
            className="my-2 rounded-lg border border-amber-200 bg-white group-open:shadow-sm"
          >
            <summary className="cursor-pointer rounded-lg p-3 text-sm font-semibold text-slate-900 hover:bg-amber-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-600 motion-safe:transition-colors">
              {faq.q}
            </summary>
            <div className="px-3 pb-3 text-sm leading-relaxed text-slate-700">
              {faq.a}
            </div>
          </details>
        ))}
      </div>
    </aside>
  );
}
