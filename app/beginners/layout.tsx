import { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Comment signaler une Escroquerie ? - Guide pour débutants - Anti-Pépins',
  description: 'Guide simple étape par étape pour signaler une Escroquerie en ligne, même si vous ne maîtrisez pas l\'informatique. Instructions claires, sans jargon technique.',
  keywords: ['comment signaler une Escroquerie', 'guide débutant', 'Escroquerie simple', 'aide informatique', 'non technicien'],
  alternates: { canonical: '/beginners' },
};

export default function BeginnersLayout({ children }: { children: ReactNode }): React.JSX.Element {
  return <>{children}</>;
}
