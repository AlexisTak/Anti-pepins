import type { Metadata } from 'next';
import VolunteerClient from './VolunteerClient';

export const metadata: Metadata = {
  title: 'Devenir Bénévole | Aidez à Lutter Contre les Arnaques - Anti-Pépins',
  description: 'Rejoignez notre équipe de bénévoles pour aider à lutter contre les arnaques en ligne. Participez au chat support en direct et aidez les victimes potentielles.',
  keywords: ['bénévole anti-arnaque', 'volontaire', 'aide communauté', 'lutter contre arnaques', 'support chat', 'association Biscuits IA', 'engagement social'],
  openGraph: {
    title: 'Devenir Bénévole — Anti-Pépins',
    description: 'Rejoignez notre équipe de bénévoles pour aider à lutter contre les arnaques en ligne.',
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/volunteer',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'Devenir bénévole - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Devenir Bénévole — Anti-Pépins',
    description: 'Rejoignez notre équipe de bénévoles pour aider à lutter contre les arnaques en ligne.',
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/volunteer',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/volunteer',
      'fr': 'https://anti-pepins.biscuits-ia.com/volunteer',
    },
  },
};

export default function VolunteerPage() {
  return <VolunteerClient />;
}
