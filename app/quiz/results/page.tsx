import type { Metadata } from 'next';
import { MainLayout } from '@/components/layout';
import QuizResultsClient from './QuizResultsClient';

export const metadata: Metadata = {
  title: 'Mes Résultats de Quiz — Anti-Pépins',
  description: 'Consultez vos résultats de quiz et suivez votre progression en matière de connaissance des Escroqueries.',
  alternates: { canonical: '/quiz/results' },
  robots: { index: false },
};

export default function QuizResultsPage() {
  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <QuizResultsClient />
      </div>
    </MainLayout>
  );
}
