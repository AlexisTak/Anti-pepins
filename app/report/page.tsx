import type { Metadata } from 'next';
import ReportClient from './ReportClient';

export const metadata: Metadata = {
  title: 'Signaler une arnaque | Aidez à Protéger les Autres - Anti-Pépins',
  description: 'Partagez votre expérience pour aider les autres à éviter les arnaques. Votre témoignage est précieux et contribue à la protection de notre communauté contre les escroqueries.',
  keywords: ['signaler arnaque', 'témoignage arnaque', 'déclarer escroquerie', 'signalement arnaque en ligne', 'protection contre les arnaques', 'arnaque internet', 'arnaque téléphone', 'arnaque email'],
  openGraph: {
    title: 'Signaler une arnaque — Anti-Pépins',
    description: 'Partagez votre expérience pour aider les autres à éviter les arnaques. Votre témoignage est précieux.',
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/report',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'Signaler une arnaque - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Signaler une arnaque — Anti-Pépins',
    description: 'Partagez votre expérience pour aider les autres à éviter les arnaques.',
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/report',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/report',
      'fr': 'https://anti-pepins.biscuits-ia.com/report',
    },
  },
};

export default function ReportPage() {
  return <ReportClient />;
}