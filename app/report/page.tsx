import type { Metadata } from 'next';
import ReportClient from './ReportClient';

export const metadata: Metadata = {
  title: 'Signaler une Escroquerie | Aidez à Protéger les Autres - Anti-Pépins',
  description: 'Partagez votre expérience pour aider les autres à éviter les Escroqueries. Votre témoignage est précieux et contribue à la protection de notre communauté contre les escroqueries.',
  keywords: ['signaler Escroquerie', 'témoignage Escroquerie', 'déclarer escroquerie', 'signalement Escroquerie en ligne', 'protection contre les Escroqueries', 'Escroquerie internet', 'Escroquerie téléphone', 'Escroquerie email'],
  openGraph: {
    title: 'Signaler une Escroquerie — Anti-Pépins',
    description: 'Partagez votre expérience pour aider les autres à éviter les Escroqueries. Votre témoignage est précieux.',
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/report',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'Signaler une Escroquerie - Anti-Pépins',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Signaler une Escroquerie — Anti-Pépins',
    description: 'Partagez votre expérience pour aider les autres à éviter les Escroqueries.',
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