import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Ressources et numéros utiles',
  description:
    '33700, Pharos, SignalConso, Cybermalveillance : les numéros officiels, plateformes de signalement et guides pratiques pour agir contre les arnaques en ligne.',
  keywords: ['ressources anti-arnaque', 'signalement officiel', 'Pharos', '33700', 'Cybermalveillance', 'aide victime escroquerie'],
  alternates: { canonical: '/resources' },
};

export default function ResourcesLayout({ children }: { children: ReactNode }): React.JSX.Element {
  return <>{children}</>;
}
