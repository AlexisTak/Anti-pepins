'use client';

import React, { useEffect } from 'react';
import { useJsonLd } from './JsonLd';

export type HowToStep = {
  name: string;
  text: string;
};

export type HowToProps = {
  title: string;
  steps: readonly HowToStep[];
};

export function HowTo({ title, steps }: HowToProps) {
  const { push } = useJsonLd();

  useEffect(() => {
    push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: title,
      step: steps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.name,
        text: step.text,
      })),
    });
  }, [push, title, steps]);

  return (
    <section className="my-6 rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="mb-3 font-semibold text-slate-900">{title}</h3>
      <ol className="list-decimal space-y-2 pl-5 text-slate-700">
        {steps.map((step, index) => (
          <li key={index}>
            <strong className="text-slate-900">{step.name}</strong>
            {step.text && (
              <span className="block text-sm">{step.text}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
