import { Metadata } from 'next';
import ApiKeyRequestForm from './ApiKeyRequestForm';

export const metadata: Metadata = {
  title: 'Demander une clé API - Anti-Pépins',
  description: 'Obtenez une clé API pour intégrer notre détecteur d\'arnaques dans votre site ou application.',
};

export default function ApiKeyRequestPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <a href="/" className="inline-flex items-center gap-2 text-gray-900 hover:text-blue-600 transition-colors">
            <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="16" cy="16" r="14" fill="#3B82F6" />
              <path d="M10 16L14 20L22 12" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="font-bold text-xl">Anti-Pépins</span>
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="py-12 bg-blue-600 text-white">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl font-bold mb-4">
            Demander une clé API
          </h1>
          <p className="text-lg text-blue-100 max-w-2xl mx-auto">
            Intégrez notre détecteur d'arnaques dans votre site web ou application mobile.
            Protection contre les URL frauduleuses, emails de phishing, SMS suspects et plus encore.
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="py-8 bg-white border-b">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900">Analyse rapide</h3>
              <p className="text-sm text-gray-600 mt-1">Détection en temps réel des menaces</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900">Fiable</h3>
              <p className="text-sm text-gray-600 mt-1">Base de données mise à jour en continu</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900">SDK simple</h3>
              <p className="text-sm text-gray-600 mt-1">Intégration en quelques lignes de code</p>
            </div>
          </div>
        </div>
      </section>

      {/* Form */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <ApiKeyRequestForm />
          </div>
        </div>
      </section>

      {/* Documentation link */}
      <section className="py-8 bg-gray-50 border-t">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Déjà une clé API ?
          </h2>
          <p className="text-gray-600 mb-4">
            Consultez notre documentation pour intégrer le SDK à votre projet.
          </p>
          <a
            href="/docs/sdk"
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium"
          >
            Voir la documentation
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8">
        <div className="container mx-auto px-4 text-center">
          <p>&copy; {new Date().getFullYear()} Anti-Pépins. Tous droits réservés.</p>
          <div className="flex justify-center gap-6 mt-4">
            <a href="/mentions-legales" className="hover:text-white transition-colors">Mentions légales</a>
            <a href="/cgu" className="hover:text-white transition-colors">CGU</a>
            <a href="/contact" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
