import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return {
    title: 'Quiz Anti-Escroquerie — Anti-Pépins',
    description:
      'Répondez aux questions du quiz et apprenez à reconnaître les techniques d’escroquerie en ligne.',
    alternates: { canonical: `/quiz/${id}` },
  };
}

export default function QuizGameLayout({ children }: { children: ReactNode }): React.JSX.Element {
  return <>{children}</>;
}
