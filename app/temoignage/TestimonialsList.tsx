'use client';

import React, { useState } from 'react';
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
  readonly avatar: string;
}

interface TestimonialsListProps {
  readonly testimonials: readonly Testimonial[];
}

const SCAM_TYPE_COLORS: Record<string, string> = {
  Phishing: 'bg-blue-100 text-blue-800 border-blue-200',
  'Escroquerie sentimentale': 'bg-pink-100 text-pink-800 border-pink-200',
  'Faux site e-commerce': 'bg-primary-100 text-primary-800 border-primary-200',
  Investissement: 'bg-amber-100 text-amber-800 border-amber-200',
  'Faux support technique': 'bg-red-100 text-red-800 border-red-200',
  'SMS de livraison': 'bg-orange-100 text-orange-800 border-orange-200',
  Loterie: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  Emploi: 'bg-green-100 text-green-800 border-green-200',
  'Usurpation identite': 'bg-indigo-100 text-indigo-800 border-indigo-200',
};

const PAGE_SIZE = 4;

function TestimonialCard({ testimonial }: Readonly<{ testimonial: Testimonial }>) {
  const formattedDate = new Date(testimonial.date).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <article className="bg-white border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      <div className="p-6 sm:p-8">
        <div className="flex items-start gap-4 mb-4">
          <div className="text-4xl shrink-0" aria-hidden="true">
            {testimonial.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="text-lg font-bold text-slate-900">
                {testimonial.name}, {testimonial.age} ans
              </h3>
              <span className="text-slate-400">•</span>
              <span className="text-sm text-slate-500">{testimonial.city}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold border ${
                  SCAM_TYPE_COLORS[testimonial.scamType] ?? 'bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                {testimonial.scamType}
              </span>
              <span className="text-slate-400">•</span>
              <time dateTime={testimonial.date} className="text-slate-500">
                {formattedDate}
              </time>
            </div>
          </div>
        </div>

        <blockquote className="text-slate-700 leading-relaxed mb-4">
          {testimonial.content}
        </blockquote>

        <div className="bg-emerald-50 border border-emerald-100 p-4">
          <p className="text-sm font-semibold text-emerald-800 mb-1">💡 Issue</p>
          <p className="text-sm text-emerald-700 leading-relaxed">{testimonial.outcome}</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {visibleTestimonials.map((testimonial) => (
          <TestimonialCard key={testimonial.id} testimonial={testimonial} />
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="mt-10 flex flex-col items-center gap-4" aria-label="Pagination des témoignages">
          <p className="text-sm text-slate-600 text-center">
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
      )}
    </div>
  );
}