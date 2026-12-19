import type { Metadata } from 'next';
import ApiKeyRequestForm from './ApiKeyRequestForm';
import { MainLayout } from '@/components/layout';

export const metadata: Metadata = {
  title: 'Accès API et SDK',
  description: 'Utilisez le SDK local ou consultez les conditions d’accès à une API configurée par votre exploitant.',
  alternates: { canonical: '/api-sdk/demande' },
};

export default function ApiKeyRequestPage() {
  return (
    <MainLayout>
      <div className="container mx-auto max-w-3xl space-y-6 px-4 py-12">
        <h1 className="text-3xl font-bold text-slate-900">Accès API et SDK</h1>
        <ApiKeyRequestForm />
      </div>
    </MainLayout>
  );
}
