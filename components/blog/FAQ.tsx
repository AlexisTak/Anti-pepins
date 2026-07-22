'use client';

import React, { useEffect, useMemo } from 'react';
import { useJsonLd } from './JsonLd';

export type FAQProps = {
  question: string;
  answer?: string;
  children?: React.ReactNode;
};

function answerText(
  answer: string | undefined,
  children: React.ReactNode,
): string {
  if (typeof answer === 'string' && answer.trim().length > 0) {
    return answer.trim();
  }
  if (typeof children === 'string') {
    return children.trim();
  }
  return '';
}

export function FAQ({ question, answer, children }: FAQProps) {
  const { push } = useJsonLd();
  const text = useMemo(
    () => answerText(answer, children),
    [answer, children],
  );

  useEffect(() => {
    push({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text,
      },
    });
  }, [push, question, text]);

  return (
    <details className="my-6 rounded-lg border border-slate-200 bg-white group-open:shadow-sm">
      <summary className="cursor-pointer rounded-lg p-4 font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 motion-safe:transition-colors">
        {question}
      </summary>
      <div className="px-4 pb-4 text-slate-700">{answer ?? children}</div>
    </details>
  );
}
