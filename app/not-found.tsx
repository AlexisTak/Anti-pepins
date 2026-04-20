import type { Metadata } from 'next'
import Script from 'next/script'

import { Header, Footer, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com'

export const metadata: Metadata = {
  title: '404 | Page non trouvee | Anti-Pepins',
  description: 'La page demandee est introuvable. Revenez vers nos ressources anti-Escroqueries, le formulaire de signalement ou la page de contact.',
  robots: {
    index: false,
    follow: true,
  },
}

export default function NotFound(): React.JSX.Element {
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Accueil',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Page non trouvee',
        item: `${SITE_URL}/404`,
      },
    ],
  }

  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Page non trouvee',
    description: 'Erreur 404 du site Anti-Pepins.',
    url: `${SITE_URL}/404`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Anti-Pepins',
      url: SITE_URL,
    },
    breadcrumb: breadcrumbSchema,
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Script
        id="not-found-breadcrumb-schema"
        type="application/ld+json"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Script
        id="not-found-webpage-schema"
        type="application/ld+json"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />

      <Header />

      <main className="flex-1 flex items-center justify-center py-16 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">

          <div className="mb-8" aria-hidden="true">
            <div className="relative w-64 h-64 mx-auto">
              <div className="absolute inset-0 bg-emerald-100  -full opacity-50 animate-pulse" />
              <div className="relative bg-white  -full p-8 shadow-xl border-4 border-emerald-200">
                <p className="text-8xl mb-4" suppressHydrationWarning>🚨</p>
                <p className="text-6xl font-bold text-slate-900 mb-2">404</p>
                <p className="text-lg text-slate-600">Page non trouvée</p>
              </div>
            </div>
          </div>

          <SectionHeader
            title="Oups ! Cette page s'est fait Escroquerier"
            subtitle="La page que vous recherchez a disparu dans la nature, comme un escroc qui prend la fuite."
            align="center"
          />

          <nav
            className="flex flex-col sm:flex-row gap-4 justify-center mt-8"
            aria-label="Navigation de secours"
          >
            <LinkButton href="/" variant="primary" size="lg">
              <span aria-hidden="true" suppressHydrationWarning>🏠</span>
              {' '}Retour à l&apos;accueil
            </LinkButton>
            <LinkButton href="/report" variant="secondary" size="lg">
              <span aria-hidden="true" suppressHydrationWarning>📝</span>
              {' '}Signaler une Escroquerie
            </LinkButton>
          </nav>

          <aside className="mt-12 p-6 bg-white  -lg border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-900 mb-3">Besoin d&apos;aide&nbsp;?</h3>
            <p className="text-slate-600 mb-4">
              Si vous pensez que cette page devrait exister, merci de nous le signaler.
              Nous travaillons chaque jour à améliorer votre expérience de navigation.
            </p>
            <LinkButton href="/contact" variant="ghost" size="sm">
              Nous contacter
            </LinkButton>
          </aside>

        </div>
      </main>

      <Footer />
    </div>
  );
}