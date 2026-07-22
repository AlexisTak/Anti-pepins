'use client';

import React from 'react';
import { buildInlineClaimReviewJsonLd } from '@/lib/blog/jsonld';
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

export function ClaimReview({
  claim,
  verdict,
  reviewedUrl,
  reviewedPublisher,
  children,
}: ClaimReviewProps) {
  const { push } = useJsonLd();

  const node = buildInlineClaimReviewJsonLd({
    claim,
    verdict,
    reviewedUrl,
    reviewedPublisher,
  });
  if (node) {
    push(node);
  }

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
