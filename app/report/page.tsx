import { SITE_URL } from '@/lib/seo/site-url';
import type { Metadata } from 'next';
import ReportClient from './ReportClient';

export const metadata: Metadata = {
  title: 'Signaler une arnaque en ligne',
  description: "Choisissez un service officiel pour signaler une arnaque. Anti-Pépins ne recueille plus les signalements.",
  keywords: ['signaler arnaque', 'témoignage arnaque', 'déclarer escroquerie', 'signalement arnaque en ligne', 'protection contre les arnaques', 'arnaque internet', 'arnaque téléphone', 'arnaque email'],
  openGraph: {
    title: 'Signaler une arnaque — Anti-Pépins',
    description: 'Trouvez le service de signalement adapté à votre situation.',
    type: 'website',
    url: `${SITE_URL}/report`,
    images: [{
      url: `${SITE_URL}/logo.webp`,
      width: 250,
      height: 250,
      alt: 'Signaler une arnaque - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Signaler une arnaque — Anti-Pépins',
    description: 'Trouvez le service de signalement adapté à votre situation.',
    images: [`${SITE_URL}/logo.webp`],
  },
  alternates: {
    canonical: `${SITE_URL}/report`,
    languages: {
      'fr-FR': `${SITE_URL}/report`,
      'fr': `${SITE_URL}/report`,
    },
  },
};

export default function ReportPage() {
  return <ReportClient />;
}