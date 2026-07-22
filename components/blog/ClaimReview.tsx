'use client';

import React, { useEffect } from 'react';
import { useJsonLd } from './JsonLd';

type Verdict = 'False' | 'Mostly False' | 'Mixture' | 'Mostly True' | 'True';

export type ClaimReviewProps = {
  claim: string;
  verdict: Verdict;
  reviewedUrl?: string;
  reviewedPublisher?: string;
  children?: React.ReactNode;
};

const verdictStyles: Record<Verdict, string> = {
  False: 'bg-red-100 text-red-900 border-red-300',
  'Mostly False': 'bg-orange-100 text-orange-900 border-orange-300',
  Mixture: 'bg-amber-100 text-amber-900 border-amber-300',
  'Mostly True': 'bg-blue-100 text-blue-900 border-blue-300',
  True: 'bg-green-100 text-green-900 border-green-300',
};

function verdictToValue(verdict: Verdict): number {
  const map: Record<Verdict, number> = {
    False: 1,
    'Mostly False': 2,
    Mixture: 3,
    'Mostly True': 4,
    True: 5,
  };
  return map[verdict] ?? 3;
}

export function ClaimReview({
  claim,
  verdict,
  reviewedUrl,
  reviewedPublisher,
  children,
}: ClaimReviewProps) {
  const { push } = useJsonLd();

  useEffect(() => {
    if (!reviewedUrl && !reviewedPublisher) return;

    push({
      '@context': 'https://schema.org',
      '@type': 'ClaimReview',
      claimReviewed: {
        '@type': 'Claim',
        name: claim,
        ...(reviewedUrl ? { url: reviewedUrl } : {}),
        ...(reviewedPublisher
          ? { author: { '@type': 'Organization', name: reviewedPublisher } }
          : {}),
      },
      reviewRating: {
        '@type': 'Rating',
        alternateName: verdict,
        worstRating: 1,
        bestRating: 5,
        ratingValue: verdictToValue(verdict),
      },
    });
  }, [push, claim, verdict, reviewedUrl, reviewedPublisher]);

  const style = verdictStyles[verdict] ?? verdictStyles.Mixture;

  return (
    <section
      className={`my-6 rounded-lg border p-4 ${style}`}
      aria-label="Fact-checking"
    >
      <h3 className="mb-2 font-semibold">Fact-checking</h3>
      <p className="mb-1 text-sm">
        <strong>Affirmation :</strong> {claim}
      </p>
      <p className="mb-1 text-sm">
        <strong>Verdict :</strong> {verdict}
      </p>
      {reviewedPublisher && (
        <p className="mb-1 text-sm">
          <strong>Source examinée :</strong> {reviewedPublisher}
        </p>
      )}
      {reviewedUrl && (
        <p className="mb-1 text-sm">
          <strong>URL examinée :</strong>{' '}
          <a href={reviewedUrl} className="underline hover:no-underline">
            {reviewedUrl}
          </a>
        </p>
      )}
      {children && <div className="mt-2 text-sm leading-relaxed">{children}</div>}
    </section>
  );
}
