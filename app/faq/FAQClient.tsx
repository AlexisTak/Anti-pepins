'use client';

import React from 'react';
import { Section, FAQItem, SearchBar } from '@/components/ui';
import { Header } from '@/components/layout';

interface FaqEntry {
  readonly question: string;
  readonly answer: React.ReactNode;
}

interface FaqCategory {
  readonly category: string;
  readonly items: readonly FaqEntry[];
}

const FAQ_DATA: readonly FaqCategory[] = [
  {
    category: 'Signalements',
    items: [
      {
        question: 'Comment signaler une arnaque ?',
        answer: (
          <>
            <p className="mb-2">
              Rendez-vous sur la page{' '}
              <a href="/report" className="text-emerald-600 hover:underline">Signalement</a>{' '}
              pour trouver le canal adapté. Anti-Pépins ne collecte pas de signalement.
            </p>
          </>
        ),
      },
      {
        question: 'Mes données sont-elles sécurisées ?',
        answer: (
          <>
            <p className="mb-2">Le site ne garde ni historique des analyses ni réponses aux quiz dans une base de données.</p>
            <p>
              Consultez notre{' '}
              <a href="/rgpd" className="text-emerald-600 hover:underline">politique de confidentialité</a>{' '}
              pour plus d&#39;informations.
            </p>
          </>
        ),
      },
      {
        question: 'Comment contribuer au projet ?',
        answer: <p>Retrouvez le code public et les modalités de contribution sur la page À propos.</p>,
      },
    ],
  },
  {
    category: 'Légal',
    items: [
      {
        question: 'Un signalement peut-il servir en justice ?',
        answer: (
          <p>
            Anti-Pépins ne reçoit pas de signalements et ne dépose pas plainte à votre place.
          </p>
        ),
      },
      {
        question: 'Qui est responsable des signalements ?',
        answer: (
          <p>
            Le service externe qui reçoit votre signalement vous indique comment il le traite.
          </p>
        ),
      },
      {
        question: 'Où sont décrites les démarches pour signaler un contenu illégal ?',
        answer: <p>Les mentions légales indiquent les démarches et les informations nécessaires.</p>,
      },
    ],
  },
] as const;

export default function FAQClient(): React.JSX.Element {
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredData = React.useMemo(
    () =>
      FAQ_DATA.map((cat) => ({
        ...cat,
        items: cat.items.filter((item) =>
          item.question.toLowerCase().includes(searchTerm.toLowerCase())
        ),
      })),
    [searchTerm]
  );

  return (

    <div className="min-h-screen flex flex-col bg-white">
      <Header />
    <main className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl text-center font-bold mb-6">Foire Aux Questions</h1>
       <p className="mb-8 text-center text-slate-600">
         Trouvez des réponses aux questions fréquentes sur le fonctionnement d&apos;Anti-Pépins.
       </p>

      <SearchBar
        value={searchTerm}
        onChange={setSearchTerm}
        placeholder="Rechercher dans la FAQ..."
      />

      {filteredData.map((category) => (
        <Section key={category.category} title={category.category} className="mb-12">
          {category.items.length > 0 ? (
            <div className="space-y-2">
              {category.items.map((item) => (
                <FAQItem
                  key={item.question}
                  question={item.question}
                  answer={item.answer}
                />
              ))}
            </div>
          ) : (
            <p className="text-slate-500">Aucun résultat pour cette catégorie.</p>
          )}
        </Section>
      ))}

      <p className="text-sm text-slate-500 mt-8">Dernière mise à jour&nbsp;: 31 mars 2026</p>
    </main>
  </div>
  );
}
