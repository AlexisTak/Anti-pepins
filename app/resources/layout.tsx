import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Ressources utiles contre les Escroqueries - Anti-Pépins',
  description:
    'Numéros officiels, plateformes de signalement et guides pratiques pour vous protéger des escroqueries en ligne : 33700, Pharos, Signal Conso, Cybermalveillance…',
  keywords: ['ressources anti-Escroquerie', 'signalement officiel', 'Pharos', '33700', 'Cybermalveillance', 'aide victime escroquerie'],
  alternates: { canonical: '/resources' },
};

export default function ResourcesLayout({ children }: { children: ReactNode }): React.JSX.Element {
  return <>{children}</>;
}
