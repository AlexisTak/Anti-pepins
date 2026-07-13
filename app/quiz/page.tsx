import type { Metadata } from 'next';
import { MainLayout } from '@/components/layout';
import QuizClient from './QuizClient';

export const metadata: Metadata = {
  title: 'Quiz Anti-Escroquerie | Testez vos connaissances - Anti-Pépins',
  description: 'Testez vos connaissances sur les techniques d\'Escroquerie et apprenez à vous protéger. Quiz gratuit et interactif pour tous les niveaux.',
  keywords: ['quiz Escroquerie', 'quiz anti-Escroquerie', 'éducation anti-Escroquerie', 'test Escroquerie', 'apprentissage'],
  alternates: { canonical: '/quiz' },
  openGraph: {
    title: 'Quiz Anti-Escroquerie — Anti-Pépins',
    description: 'Testez vos connaissances et apprenez à reconnaître les techniques d\'Escroquerie grâce à nos quiz interactifs.',
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/quiz',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 250,
      height: 250,
      alt: 'Quiz Anti-Pépins',
    }],
  },
};

export default function QuizPage() {
  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <QuizClient />
      </div>
    </MainLayout>
  );
}
