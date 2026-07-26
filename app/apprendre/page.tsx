// app/apprendre/page.tsx
// Hub « Apprendre » — landing SEO qui regroupe toutes les ressources
// pédagogiques (quiz, guide débutants, FAQ, ressources, témoignages, blog).
// Cible la requête « apprendre à reconnaître les arnaques » et donne une
// page-cible réelle au label « Apprendre » de la navbar (corrige l'ancien 404).

import type { Metadata } from 'next';
import Link from 'next/link';
import Script from 'next/script';
import {
  ArrowRight,
  BookOpen,
  CircleHelp,
  GraduationCap,
  Library,
  MessageSquareQuote,
  ScanSearch,
  Newspaper,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/apprendre`;

export const metadata: Metadata = {
  title: 'Apprendre à reconnaître les arnaques en ligne',
  description:
    "Quiz, guide débutants, FAQ et articles : formez-vous gratuitement à repérer les SMS frauduleux, les emails de phishing et les faux sites. En quelques minutes, apprenez les réflexes qui vous protègent.",
  openGraph: {
    title: 'Apprendre à reconnaître les arnaques en ligne — Anti-Pépins',
    description:
      "Quiz, guide débutants, FAQ et articles pour vous former gratuitement à repérer les arnaques, le phishing et les fraudes en ligne.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Apprendre à reconnaître les arnaques en ligne — Anti-Pépins',
    description:
      "Quiz, guide débutants, FAQ et articles pour vous former gratuitement à repérer les arnaques, le phishing et les fraudes en ligne.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: { 'fr-FR': PAGE_URL, fr: PAGE_URL },
  },
};

interface Resource {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  cta: string;
  duration: string;
}

const RESOURCES: readonly Resource[] = [
  {
    icon: GraduationCap,
    title: 'Quiz anti-arnaque',
    description:
      "Vrai message ou piège ? Testez votre flair sur des cas réels et découvrez les indices qui trahissent une arnaque.",
    href: '/quiz',
    cta: 'Faire le quiz',
    duration: '5 min',
  },
  {
    icon: BookOpen,
    title: 'Guide débutants',
    description:
      "Pas à l'aise avec l'informatique ? Un guide sans jargon, étape par étape, pour reconnaître et signaler une arnaque.",
    href: '/beginners',
    cta: 'Lire le guide',
    duration: '10 min',
  },
  {
    icon: CircleHelp,
    title: 'Questions fréquentes',
    description:
      "Vos données sont-elles conservées ? L'analyse est-elle fiable ? Toutes les réponses sur le fonctionnement d'Anti-Pépins.",
    href: '/faq',
    cta: 'Voir la FAQ',
    duration: '3 min',
  },
  {
    icon: Newspaper,
    title: 'Articles & décryptages',
    description:
      "SMS Chronopost, faux conseiller bancaire, arnaque Leboncoin… Chaque article décortique une arnaque et ses parades.",
    href: '/blog',
    cta: 'Lire le blog',
    duration: 'à la carte',
  },
  {
    icon: Library,
    title: 'Ressources pratiques',
    description:
      "Fiches, contacts utiles et démarches : tout ce qu'il faut garder sous la main quand un doute surgit.",
    href: '/resources',
    cta: 'Voir les ressources',
    duration: 'à la carte',
  },
  {
    icon: MessageSquareQuote,
    title: 'Témoignages',
    description:
      "Des histoires vraies de personnes piégées — ou qui ont su éviter le piège. Apprendre des expériences des autres.",
    href: '/temoignage',
    cta: 'Lire les témoignages',
    duration: 'à la carte',
  },
];

export default function ApprendrePage(): React.JSX.Element {
  // ItemList JSON-LD : aide Google à comprendre que cette page est un hub
  // de ressources pédagogiques et peut générer des liens sitelinks.
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Apprendre à reconnaître les arnaques en ligne',
    itemListElement: RESOURCES.map((r, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: r.title,
      url: `${SITE_URL}${r.href}`,
    })),
  };

  return (
    <MainLayout>
      <Script
        id="apprendre-itemlist-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />

      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-16 sm:py-20"
        aria-labelledby="apprendre-heading"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-32 -z-10 mx-auto h-[380px] max-w-4xl rounded-full bg-brand-100/60 blur-3xl"
        />
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
            Gratuit · Sans inscription
          </span>
          <h1
            id="apprendre-heading"
            className="text-balance text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl"
          >
            Apprendre à reconnaître les arnaques
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">
            Les arnaqueurs misent sur la surprise et l&apos;urgence. Quelques
            minutes suffisent pour acquérir les réflexes qui vous protègent —
            et protéger vos proches. Choisissez par où commencer.
          </p>
        </div>
      </section>

      {/* ── RESSOURCES ────────────────────────────────────────────────── */}
      <section className="bg-white py-12 sm:py-16" aria-labelledby="resources-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="resources-heading"
            title="Par où commencer&nbsp;?"
            subtitle="Chaque format aborde les arnaques sous un angle différent. Piochez selon votre temps et votre niveau."
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {RESOURCES.map((r) => {
              const Icon = r.icon;
              return (
                <article
                  key={r.title}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span
                      aria-hidden="true"
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                      {r.duration}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{r.title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                    {r.description}
                  </p>
                  <Link
                    href={r.href}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded"
                  >
                    {r.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA ANALYSE ───────────────────────────────────────────────── */}
      <section className="bg-brand-700 py-14 text-white" aria-labelledby="apprendre-cta">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 id="apprendre-cta" className="text-2xl font-bold sm:text-3xl">
            Un doute maintenant, pas dans une heure&nbsp;?
          </h2>
          <p className="mt-3 text-brand-100">
            Collez votre message suspect : notre analyse vous répond en quelques
            secondes.
          </p>
          <div className="mt-7">
            <Link
              href="/analyze"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
              Analyser un message
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
