import type { Metadata } from 'next';
import Script from 'next/script';
import { Home, Mail, Megaphone, ShieldX } from 'lucide-react';
import { MainLayout } from '@/components/layout';
import { LinkButton } from '@/components/ui';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';

export const metadata: Metadata = {
  title: { absolute: '404 — Page non trouvée | Anti-Pépins' },
  description:
    "La page demandée n'existe pas (ou plus). Revenez à l'accueil, signalez une arnaque, ou contactez-nous.",
  robots: { index: false, follow: true },
};

export default function NotFound(): React.JSX.Element {
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil',          item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Page non trouvée', item: `${SITE_URL}/404` },
    ],
  };

  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Page non trouvée',
    description: 'Erreur 404 du site Anti-Pépins.',
    url: `${SITE_URL}/404`,
    isPartOf: { '@type': 'WebSite', name: 'Anti-Pépins', url: SITE_URL },
    breadcrumb: breadcrumbSchema,
  };

  return (
    <MainLayout>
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

      <main className="flex flex-1 items-center justify-center bg-slate-50 py-16">
        <div className="mx-auto max-w-2xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-8 flex justify-center" aria-hidden="true">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-brand-100 opacity-60 blur-2xl" />
              <div className="relative rounded-2xl border-2 border-brand-200 bg-white p-8 shadow-xl">
                <ShieldX className="mx-auto mb-4 h-16 w-16 text-brand-600" />
                <p className="text-6xl font-bold text-slate-900">404</p>
              </div>
            </div>
          </div>

          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
            Oups, cette page a disparu
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-lg text-slate-600">
            La page que vous cherchez n&apos;existe pas (ou plus). Voici
            quelques portes de sortie.
          </p>

          <nav
            className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"
            aria-label="Navigation de secours"
          >
            <LinkButton href="/" variant="primary" size="lg">
              <Home className="h-5 w-5" aria-hidden="true" />
              Retour à l&apos;accueil
            </LinkButton>
            <LinkButton href="/report" variant="secondary" size="lg">
              <Megaphone className="h-5 w-5" aria-hidden="true" />
              Signaler une arnaque
            </LinkButton>
            <LinkButton href="/contact" variant="outline" size="lg">
              <Mail className="h-5 w-5" aria-hidden="true" />
              Nous contacter
            </LinkButton>
          </nav>

          <aside className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 text-left">
            <h2 className="text-lg font-semibold text-slate-900">
              Vous pensez que cette page devrait exister&nbsp;?
            </h2>
            <p className="mt-2 text-slate-600">
              Si vous avez suivi un lien cassé, dites-le-nous&nbsp;: on
              investigue et on corrige.
            </p>
            <div className="mt-4">
              <LinkButton href="/contact" variant="ghost" size="sm">
                Signaler un lien cassé
              </LinkButton>
            </div>
          </aside>
        </div>
      </main>
    </MainLayout>
  );
}
