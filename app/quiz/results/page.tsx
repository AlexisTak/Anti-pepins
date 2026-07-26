import type { Metadata } from 'next';
import { MainLayout, SectionHeader } from '@/components/layout';
import QuizResultsClient from './QuizResultsClient';

export const metadata: Metadata = {
  title: 'Mes résultats de quiz',
  description: "Retrouvez vos scores aux quiz anti-arnaque, votre progression et les questions à revoir pour muscler vos réflexes face aux escroqueries en ligne.",
  alternates: { canonical: '/quiz/results' },
  robots: { index: false },
};

export default function QuizResultsPage() {
  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero rendu côté serveur : les résultats viennent du localStorage, le
            client rend un spinner puis un état vide — aucun des deux n'aurait
            porté le H1. */}
        <section className="border-b border-slate-200 bg-slate-50 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              as="h1"
              title="Mes résultats"
              subtitle="Suivez votre progression et vos performances aux quiz."
              align="center"
            />
          </div>
        </section>
        <QuizResultsClient />
      </div>
    </MainLayout>
  );
}
