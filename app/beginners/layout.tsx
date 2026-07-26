import { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Signaler une arnaque : guide pour débutants',
  description: "Vous n'êtes pas à l'aise avec l'informatique ? Ce guide vous montre, étape par étape et sans jargon, comment reconnaître une arnaque en ligne et la signaler.",
  keywords: ['comment signaler une arnaque', 'guide débutant', 'arnaque simple', 'aide informatique', 'non technicien'],
  alternates: { canonical: '/beginners' },
};

export default function BeginnersLayout({ children }: { children: ReactNode }): React.JSX.Element {
  return <>{children}</>;
}
