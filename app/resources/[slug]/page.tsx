// app/resources/[slug]/page.tsx
// Pages guides individuelles, générées statiquement depuis app/resources/guides.ts.

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertTriangle, ArrowRight, ChevronLeft, ScanSearch, ShieldCheck } from 'lucide-react';
import { MainLayout } from '@/components/layout';
import { LinkButton } from '@/components/ds/primitives';
import { GUIDES, getGuide } from '../guides';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

interface GuidePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return {};
  const pageUrl = `${SITE_URL}/resources/${guide.slug}`;
  return {
    title: { absolute: `${guide.metaTitle} | Anti-Pépins` },
    description: guide.metaDescription,
    openGraph: {
      title: `${guide.metaTitle} — Anti-Pépins`,
      description: guide.metaDescription,
      type: 'article',
      url: pageUrl,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${guide.metaTitle} — Anti-Pépins`,
      description: guide.metaDescription,
    },
    alternates: {
      canonical: pageUrl,
      languages: { 'fr-FR': pageUrl, fr: pageUrl },
    },
  };
}

export default async function GuidePage({ params }: GuidePageProps): Promise<React.JSX.Element> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const pageUrl = `${SITE_URL}/resources/${guide.slug}`;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Ressources & guides', item: `${SITE_URL}/resources` },
      { '@type': 'ListItem', position: 3, name: guide.title, item: pageUrl },
    ],
  };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.metaDescription,
    url: pageUrl,
    inLanguage: 'fr-FR',
    author: {
      '@type': 'Organization',
      name: 'Anti-Pépins',
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Anti-Pépins',
      url: SITE_URL,
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guide.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <MainLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Hero */}
      <div className="bg-slate-50 py-12">
        <div className="mx-auto max-w-3xl px-4">
          <nav aria-label="Fil d'Ariane" className="mb-6 text-sm text-slate-500">
            <Link href="/resources" className="inline-flex items-center gap-1 hover:text-slate-700">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Ressources &amp; guides
            </Link>
          </nav>
          <p className="mb-2 text-sm font-medium uppercase tracking-wide text-emerald-700">
            {guide.category}
          </p>
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">{guide.title}</h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">{guide.intro}</p>
        </div>
      </div>

      {/* Mécanique de l'arnaque */}
      <section className="py-12" aria-labelledby="mechanism-heading">
        <div className="mx-auto max-w-3xl px-4">
          <h2 id="mechanism-heading" className="text-2xl font-bold text-slate-900">
            {guide.mechanismTitle}
          </h2>
          <div className="mt-4 space-y-4">
            {guide.mechanism.map((p, i) => (
              <p key={i} className="leading-relaxed text-slate-700">
                {p}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Signaux d'alerte */}
      <section className="bg-amber-50 py-12" aria-labelledby="signals-heading">
        <div className="mx-auto max-w-3xl px-4">
          <h2 id="signals-heading" className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <AlertTriangle className="h-6 w-6 text-amber-600" aria-hidden="true" />
            Les signaux d&apos;alerte
          </h2>
          <ul className="mt-6 space-y-4">
            {guide.signals.map((signal, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-lg border border-amber-200 bg-white p-4"
              >
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
                <span className="leading-relaxed text-slate-700">{signal}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Que faire */}
      <section className="py-12" aria-labelledby="actions-heading">
        <div className="mx-auto max-w-3xl px-4">
          <h2 id="actions-heading" className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <ShieldCheck className="h-6 w-6 text-emerald-600" aria-hidden="true" />
            Que faire, dans l&apos;ordre
          </h2>
          <ol className="mt-6 space-y-6">
            {guide.actions.map((action, i) => (
              <li key={i} className="flex items-start gap-4">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-semibold text-white"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">{action.title}</h3>
                  <p className="mt-1 leading-relaxed text-slate-700">{action.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-slate-50 py-12" aria-labelledby="faq-heading">
        <div className="mx-auto max-w-3xl px-4">
          <h2 id="faq-heading" className="text-2xl font-bold text-slate-900">
            Questions fréquentes
          </h2>
          <div className="mt-6 space-y-3">
            {guide.faq.map((item, i) => (
              <details key={i} className="group rounded-lg border border-slate-200 bg-white p-4">
                <summary className="cursor-pointer font-medium text-slate-900 marker:content-none">
                  {item.q}
                </summary>
                <p className="mt-3 leading-relaxed text-slate-700">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-12" aria-labelledby="cta-heading">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <h2 id="cta-heading" className="text-2xl font-bold text-slate-900">
            Un doute sur un message ou un site ?
          </h2>
          <p className="mt-3 text-slate-600">
            Collez le lien, l&apos;e-mail ou le SMS suspect dans notre analyseur gratuit — verdict en
            quelques secondes, sans inscription.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <LinkButton href="/analyze" variant="primary" size="lg">
              <ScanSearch className="h-4 w-4" aria-hidden="true" />
              Analyser un message
            </LinkButton>
            <LinkButton href="/report" variant="secondary" size="lg">
              Signaler une arnaque
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>
          <p className="mt-6 text-sm text-slate-500">
            Vous avez déjà cliqué ou payé ?{' '}
            <Link href="/deja-clique" className="font-medium text-emerald-700 underline">
              Suivez les 6 gestes d&apos;urgence
            </Link>
            .
          </p>
        </div>
      </section>
    </MainLayout>
  );
}
