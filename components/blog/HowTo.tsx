'use client';

import React from 'react';
import { buildHowToJsonLd } from '@/lib/blog/jsonld';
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

  push(buildHowToJsonLd(title, steps));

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
