import { SITE_URL } from '@/lib/seo/site-url';
import type { Metadata } from 'next';
import { Shield } from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import QuizClient from './QuizClient';

export const metadata: Metadata = {
  title: 'Quiz anti-arnaque : testez vos réflexes',
  description: "Sauriez-vous repérer un faux SMS de livraison ou un mail de votre « banque » ? Testez-vous en quelques minutes avec nos quiz gratuits, du débutant à l'expert.",
  keywords: ['quiz arnaque', 'quiz anti-arnaque', 'éducation anti-arnaque', 'test arnaque', 'apprentissage'],
  alternates: { canonical: '/quiz' },
  openGraph: {
    title: 'Quiz Anti-arnaque — Anti-Pépins',
    description: 'Testez vos connaissances et apprenez à reconnaître les techniques d\'arnaque grâce à nos quiz interactifs.',
    type: 'website',
    url: `${SITE_URL}/quiz`,
    images: [{
      url: `${SITE_URL}/logo.webp`,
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
        {/* Hero rendu côté serveur : QuizClient affiche un spinner tant que les
            quiz ne sont pas chargés, donc un H1 posé dans le client serait
            absent du HTML prérendu que voient les crawlers. */}
        <section className="border-b border-slate-200 bg-slate-50 py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-3 flex items-center justify-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-100 text-brand-700"
              >
                <Shield className="h-5 w-5" />
              </span>
              <span className="rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700">
                Quiz
              </span>
            </div>
            <SectionHeader
              as="h1"
              title="Testez vos réflexes anti-arnaque"
              subtitle="Apprenez à reconnaître les arnaques en quelques minutes. Aucun compte n’est nécessaire et vos résultats ne sont pas enregistrés."
              align="center"
            />
          </div>
        </section>
        <QuizClient />
      </div>
    </MainLayout>
  );
}
