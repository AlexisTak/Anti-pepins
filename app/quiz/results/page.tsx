import type { Metadata } from 'next';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Résultats de quiz',
  description: 'Les quiz anti-arnaque affichent votre résultat à la fin, sans compte ni historique.',
  alternates: { canonical: '/quiz/results' },
  robots: { index: false },
};

export default function QuizResultsPage() {
  return (
    <MainLayout>
      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <SectionHeader
          as="h1"
          title="Résultats de quiz"
          subtitle="Votre score et la correction s’affichent à la fin de chaque quiz. Ils ne sont pas enregistrés et ne peuvent pas être retrouvés ici."
          align="center"
        />
        <div className="mt-8">
          <LinkButton href="/quiz" variant="primary">Choisir un quiz</LinkButton>
        </div>
      </section>
    </MainLayout>
  );
}
