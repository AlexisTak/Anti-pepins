'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui';

interface Testimonial {
  readonly id: number;
  readonly name: string;
  readonly age: number;
  readonly city: string;
  readonly scamType: string;
  readonly date: string;
  readonly content: string;
  readonly outcome: string;
}

interface TestimonialsListProps {
  readonly testimonials: readonly Testimonial[];
}

const SCAM_TYPE_COLORS: Record<string, string> = {
  Phishing:                'bg-blue-100 text-blue-800 border-blue-200',
  'Arnaque sentimentale': 'bg-pink-100 text-pink-800 border-pink-200',
  'Faux site e-commerce':  'bg-cyan-100 text-cyan-800 border-cyan-200',
  Investissement:          'bg-amber-100 text-amber-800 border-amber-200',
  'Faux support technique':'bg-red-100 text-red-800 border-red-200',
  'SMS de livraison':      'bg-orange-100 text-orange-800 border-orange-200',
  Loterie:                 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Emploi:                  'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Usurpation identite':   'bg-indigo-100 text-indigo-800 border-indigo-200',
};

const AVATAR_COLORS = [
  'bg-brand-100 text-brand-700',
  'bg-cyan-100 text-cyan-700',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
];

const PAGE_SIZE = 4;

function avatarColor(seed: number): string {
  return AVATAR_COLORS[seed % AVATAR_COLORS.length] ?? AVATAR_COLORS[0]!;
}

function TestimonialCard({ testimonial }: Readonly<{ testimonial: Testimonial }>) {
  const formattedDate = new Date(testimonial.date).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const initials = testimonial.name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <article className="rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="p-6 sm:p-8">
        <div className="mb-4 flex items-start gap-4">
          <span
            aria-hidden="true"
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold ${avatarColor(testimonial.id)}`}
          >
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-slate-900">
                {testimonial.name}, {testimonial.age} ans
              </h3>
              <span className="text-slate-300" aria-hidden="true">•</span>
              <span className="text-sm text-slate-500">{testimonial.city}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  SCAM_TYPE_COLORS[testimonial.scamType] ?? 'border-slate-200 bg-slate-100 text-slate-800'
                }`}
              >
                {testimonial.scamType}
              </span>
              <span className="text-slate-300" aria-hidden="true">•</span>
              <time dateTime={testimonial.date} className="text-slate-500">
                {formattedDate}
              </time>
            </div>
          </div>
        </div>

        <blockquote className="mb-4 leading-relaxed text-slate-700">
          {testimonial.content}
        </blockquote>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Issue
          </p>
          <p className="text-sm leading-relaxed text-emerald-700">{testimonial.outcome}</p>
        </div>
      </div>
    </article>
  );
}

export function TestimonialsList({ testimonials }: TestimonialsListProps): React.JSX.Element {
  const totalPages = Math.max(1, Math.ceil(testimonials.length / PAGE_SIZE));
  const [currentPage, setCurrentPage] = useState(1);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleTestimonials = testimonials.slice(startIndex, startIndex + PAGE_SIZE);

  function goToPage(page: number) {
    setCurrentPage(page);
  }

  return (
    <div>
      <div className="sr-only" aria-live="polite">
        Page {currentPage} sur {totalPages}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {visibleTestimonials.map((testimonial) => (
          <TestimonialCard key={testimonial.id} testimonial={testimonial} />
        ))}
      </div>

      {totalPages > 1 ? (
        <nav
          className="mt-10 flex flex-col items-center gap-4"
          aria-label="Pagination des témoignages"
        >
          <p className="text-center text-sm text-slate-600">
            Affichage de {startIndex + 1} à {Math.min(startIndex + PAGE_SIZE, testimonials.length)} sur {testimonials.length} témoignages
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Précédent
            </Button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {Array.from({ length: totalPages }, (_, index) => {
                const page = index + 1;
                const isActive = page === currentPage;

                return (
                  <Button
                    key={page}
                    variant={isActive ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => goToPage(page)}
                    disabled={isActive}
                    className="min-w-11"
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {page}
                  </Button>
                );
              })}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
            >
              Suivant
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
