// app/poitiers/page.tsx
// SEO local (Phase 6) — page unique et substantielle pour Poitiers /
// Nouvelle-Aquitaine plutôt que 3 pages « doorway » quasi identiques
// (sanctionnées par Google). Ajoute un schema NGO + areaServed.

import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  MapPin,
  ScanSearch,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/poitiers`;

export const metadata: Metadata = {
  title: 'Prévention des arnaques à Poitiers',
  description:
    "Association basée à Poitiers, nous aidons les habitants de la Nouvelle-Aquitaine à détecter les arnaques en ligne : outil gratuit, ateliers et ressources locales.",
  openGraph: {
    title: 'Prévention des arnaques numériques à Poitiers — Anti-Pépins',
    description:
      "Association poitevine de cybersécurité citoyenne : détectez et signalez les arnaques en ligne, gratuitement.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Prévention des arnaques numériques à Poitiers — Anti-Pépins',
    description:
      "Association poitevine de cybersécurité citoyenne : détectez et signalez les arnaques en ligne, gratuitement.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: { 'fr-FR': PAGE_URL, fr: PAGE_URL },
  },
};

interface LocalService {
  icon: LucideIcon;
  title: string;
  desc: string;
}

const LOCAL_SERVICES: readonly LocalService[] = [
  {
    icon: ScanSearch,
    title: 'Analyse gratuite en ligne',
    desc: "Habitant de Poitiers ou de Nouvelle-Aquitaine, vérifiez un SMS, un email ou un lien suspect en quelques secondes, sans inscription.",
  },
  {
    icon: Users,
    title: 'Ateliers de sensibilisation',
    desc: "Nous accompagnons mairies, CCAS, France Services et associations seniors du territoire pour des ateliers de prévention.",
  },
  {
    icon: ShieldCheck,
    title: 'Cybersécurité citoyenne',
    desc: "Une démarche associative et locale : rendre la sécurité numérique accessible à tous, y compris aux moins connectés.",
  },
];

export default function PoitiersPage(): React.JSX.Element {
  // `NGO` (sous-type d'`Organization`) et non `LocalBusiness` : ce dernier
  // désigne un établissement physique où le public se rend et exige une
  // `address` complète. L'association n'a pas de locaux ouverts au public, et
  // inventer une adresse serait une donnée structurée fausse. La pertinence
  // locale est portée par `areaServed`, pas par le type.
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    '@id': `${PAGE_URL}#organization`,
    name: 'Anti-Pépins — Biscuits IA',
    description:
      "Association de prévention contre les arnaques numériques basée à Poitiers, au service des habitants de la Nouvelle-Aquitaine.",
    url: PAGE_URL,
    logo: `${SITE_URL}/logo.webp`,
    image: `${SITE_URL}/logo.webp`,
    // Pas de `streetAddress` : l'association n'a pas d'accueil physique. On
    // déclare seulement la ville de rattachement, qui est exacte.
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Poitiers',
      addressRegion: 'Nouvelle-Aquitaine',
      addressCountry: 'FR',
    },
    areaServed: [
      { '@type': 'City', name: 'Poitiers' },
      { '@type': 'AdministrativeArea', name: 'Nouvelle-Aquitaine' },
      { '@type': 'Country', name: 'France' },
    ],
    parentOrganization: {
      '@type': 'NGO',
      name: 'Biscuits IA',
      url: 'https://biscuits-ia.com/',
    },
  };

  return (
    <MainLayout>
      <script
        id="organization-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />

      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-16 sm:py-20"
        aria-labelledby="poitiers-heading"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-32 -z-10 mx-auto h-[380px] max-w-4xl rounded-full bg-brand-100/60 blur-3xl"
        />
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Poitiers · Nouvelle-Aquitaine
          </span>
          <h1
            id="poitiers-heading"
            className="text-balance text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl"
          >
            La prévention des arnaques numériques, à Poitiers
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">
            Anti-Pépins est porté par <strong>Biscuits IA</strong>, association
            poitevine. Notre mission : aider les habitants de Poitiers et de
            toute la Nouvelle-Aquitaine à repérer les arnaques, le phishing et
            les fraudes en ligne — gratuitement.
          </p>
          <div className="mt-8">
            <Link
              href="/analyze"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
              Analyser un message suspect
            </Link>
          </div>
        </div>
      </section>

      {/* ── SERVICES LOCAUX ───────────────────────────────────────────── */}
      <section className="bg-white py-12 sm:py-16" aria-labelledby="local-services-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="local-services-heading"
            title="Ce que nous proposons sur le territoire"
          />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {LOCAL_SERVICES.map((s) => {
              const Icon = s.icon;
              return (
                <article
                  key={s.title}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <span
                    aria-hidden="true"
                    className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {s.desc}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── ANCRAGE LOCAL ─────────────────────────────────────────────── */}
      <section className="bg-slate-50 py-12 sm:py-16" aria-labelledby="local-anchor-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2
            id="local-anchor-heading"
            className="text-2xl font-bold text-slate-900"
          >
            Une association ancrée en Nouvelle-Aquitaine
          </h2>
          <div className="mt-4 space-y-4 text-slate-600">
            <p>
              Les arnaques numériques ne connaissent pas de frontière, mais la
              prévention, elle, se joue au plus près des gens. Depuis Poitiers,
              Biscuits IA développe des outils libres et des ressources
              pédagogiques pour que chacun — étudiant, actif, senior — puisse
              reconnaître un piège avant de cliquer.
            </p>
            <p>
              Vous représentez une <strong>mairie</strong>, un{' '}
              <strong>CCAS</strong>, une <strong>France Services</strong> ou une{' '}
              <strong>association</strong> de la région&nbsp;? Nous pouvons
              construire ensemble des actions de sensibilisation adaptées à
              votre public.
            </p>
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/devenir-partenaire"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
            >
              Devenir partenaire
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/about"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Qui sommes-nous
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
