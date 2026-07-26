// app/widget/page.tsx
// Page « Badge partenaire » — fournit un code embarquable aux mairies,
// associations et France Services (Phase 5 boucle virale + Phase 4 partenariats).
// Le badge est un lien HTML : backlink SEO + portée, sans surface de sécurité.

import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Code2, Link2, ShieldCheck, type LucideIcon } from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { WidgetEmbed } from '@/components/widget-embed';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/widget`;

export const metadata: Metadata = {
  title: 'Badge Anti-Pépins à intégrer sur votre site',
  description:
    "Vous êtes une mairie, une association ou une France Services ? Intégrez gratuitement le badge Anti-Pépins sur votre site pour aider vos usagers à vérifier les messages suspects. Copier-coller, sans script ni inscription.",
  openGraph: {
    title: 'Badge Anti-Pépins à intégrer sur votre site',
    description:
      "Intégrez gratuitement le badge Anti-Pépins : un simple lien pour aider vos usagers à détecter les arnaques.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Badge Anti-Pépins à intégrer sur votre site',
    description:
      "Intégrez gratuitement le badge Anti-Pépins : un simple lien pour aider vos usagers à détecter les arnaques.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: { 'fr-FR': PAGE_URL, fr: PAGE_URL },
  },
};

const STEPS: readonly { icon: LucideIcon; title: string; desc: string }[] = [
  {
    icon: Code2,
    title: 'Choisissez un style',
    desc: "Bouton, lien discret ou encart : trois formats prêts à l'emploi.",
  },
  {
    icon: Link2,
    title: 'Copiez le code',
    desc: "Un simple lien HTML, sans script ni dépendance externe.",
  },
  {
    icon: ShieldCheck,
    title: 'Collez-le sur votre site',
    desc: "Page d'accueil, article, pied de page ou lettre d'information.",
  },
];

export default function WidgetPage(): React.JSX.Element {
  return (
    <MainLayout>
      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-16 sm:py-20"
        aria-labelledby="widget-heading"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-32 -z-10 mx-auto h-[360px] max-w-4xl rounded-full bg-brand-100/60 blur-3xl"
        />
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            Gratuit · Sans script · Sans inscription
          </span>
          <h1
            id="widget-heading"
            className="text-balance text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl"
          >
            Intégrez le badge Anti-Pépins sur votre site
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">
            Offrez à vos usagers un réflexe anti-arnaque en un clic. Copiez le
            code, collez-le sur votre site : vos visiteurs pourront vérifier un
            message suspect sans quitter longtemps votre page.
          </p>
        </div>
      </section>

      {/* ── ÉTAPES ────────────────────────────────────────────────────── */}
      <section className="bg-white py-12" aria-labelledby="widget-steps">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="widget-steps" title="En trois étapes" />
          <ol className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <li
                  key={s.title}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="text-lg font-semibold text-slate-900">{s.title}</h2>
                  <p className="text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── GÉNÉRATEUR ────────────────────────────────────────────────── */}
      <section className="bg-slate-50 py-12 sm:py-16" aria-labelledby="widget-generator">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="widget-generator"
            title="Votre badge"
            subtitle="Choisissez un style, copiez, collez. C'est tout."
          />
          <WidgetEmbed />
        </div>
      </section>

      {/* ── CTA PARTENAIRE ────────────────────────────────────────────── */}
      <section className="bg-brand-700 py-14 text-white" aria-labelledby="widget-cta">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 id="widget-cta" className="text-2xl font-bold sm:text-3xl">
            Envie d&apos;aller plus loin&nbsp;?
          </h2>
          <p className="mt-3 text-brand-100">
            Ateliers de sensibilisation, ressources pédagogiques, accompagnement :
            devenez partenaire d&apos;Anti-Pépins.
          </p>
          <div className="mt-7">
            <Link
              href="/devenir-partenaire"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              Devenir partenaire
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
