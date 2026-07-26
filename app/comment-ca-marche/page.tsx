// app/comment-ca-marche/page.tsx
// Page dédiée « Comment ça marche » — développe la section homepage en une
// landing SEO complète (requête « comment vérifier un message suspect »).
// Ajoute un schema HowTo pour éligibilité aux rich results Google.

import type { Metadata } from 'next';
import Link from 'next/link';
import Script from 'next/script';
import {
  ArrowRight,
  ClipboardPaste,
  Cpu,
  ListChecks,
  Lock,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/comment-ca-marche`;

export const metadata: Metadata = {
  title: 'Comment ça marche : analyser un message suspect en 3 étapes',
  description:
    "Comment Anti-Pépins détecte les arnaques ? Collez un SMS, un email ou un lien : notre moteur de 200 règles et notre IA analysent le risque en quelques secondes et vous donnent un plan d'action clair.",
  openGraph: {
    title: 'Comment ça marche — Anti-Pépins',
    description:
      "Collez un message suspect, notre moteur et notre IA l'analysent en quelques secondes, vous recevez un score de risque et un plan d'action.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Comment ça marche — Anti-Pépins',
    description:
      "Collez un message suspect, notre moteur et notre IA l'analysent en quelques secondes, vous recevez un score de risque et un plan d'action.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: { 'fr-FR': PAGE_URL, fr: PAGE_URL },
  },
};

interface Step {
  num: string;
  icon: LucideIcon;
  title: string;
  body: string;
  detail: string;
}

const STEPS: readonly Step[] = [
  {
    num: '01',
    icon: ClipboardPaste,
    title: 'Vous collez le message suspect',
    body: "Un SMS, un email, un lien, un numéro de téléphone. Copiez-collez le contenu tel quel dans le champ d'analyse.",
    detail:
      "Aucune inscription, aucune donnée personnelle demandée. Le contenu que vous collez sert uniquement à produire l'analyse et n'est pas conservé sur nos serveurs.",
  },
  {
    num: '02',
    icon: Cpu,
    title: 'Le moteur et l\'IA analysent',
    body: "Notre système croise 200 règles déterministes (domaines, mots-clés, expéditeurs) et un modèle d'IA entraîné à repérer les tournures d'arnaque.",
    detail:
      "Les liens sont confrontés à des listes noires partagées, l'âge du domaine est vérifié, les raccourcisseurs d'URL sont dépliés. Chaque signal contribue à un score de risque.",
  },
  {
    num: '03',
    icon: ListChecks,
    title: 'Vous obtenez un verdict et un plan',
    body: "Un score de risque clair (de sûr à critique), l'explication de chaque signal détecté, et un plan d'action concret en français simple.",
    detail:
      "Ne pas cliquer, appeler votre banque, signaler au 33700, prévenir un proche : vous savez exactement quoi faire dans les secondes qui suivent.",
  },
];

const GUARANTEES: readonly { icon: LucideIcon; text: string }[] = [
  { icon: Lock, text: "Aucun message stocké — analyse à la volée" },
  { icon: ShieldCheck, text: 'Code source auditable publiquement' },
  { icon: Sparkles, text: 'Gratuit, sans inscription, sans publicité' },
];

export default function CommentCaMarchePage(): React.JSX.Element {
  const howToJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'Comment analyser un message suspect avec Anti-Pépins',
    description:
      "Vérifier gratuitement si un SMS, un email ou un lien est une arnaque, en trois étapes.",
    totalTime: 'PT10S',
    step: STEPS.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.title,
      text: s.body,
      url: `${PAGE_URL}#etape-${i + 1}`,
    })),
  };

  return (
    <MainLayout>
      <Script
        id="howto-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
      />

      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-16 sm:py-20"
        aria-labelledby="ccm-heading"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-32 -z-10 mx-auto h-[380px] max-w-4xl rounded-full bg-brand-100/60 blur-3xl"
        />
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />
            Résultat en moins de 5 secondes
          </span>
          <h1
            id="ccm-heading"
            className="text-balance text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl"
          >
            Comment ça marche&nbsp;?
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">
            Trois étapes, aucune inscription. Vous collez un message suspect,
            nous vous disons s&apos;il s&apos;agit d&apos;une arnaque — et
            surtout quoi faire ensuite.
          </p>
        </div>
      </section>

      {/* ── ÉTAPES ────────────────────────────────────────────────────── */}
      <section className="bg-white py-12 sm:py-16" aria-labelledby="steps-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="steps-heading" title="Les 3 étapes" />
          <ol className="space-y-6">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.num}
                  id={`etape-${i + 1}`}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:gap-6 sm:p-8"
                >
                  <div className="flex items-center gap-4 sm:flex-col sm:items-center sm:gap-2">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className="font-mono text-sm font-bold text-brand-600">
                      {step.num}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-slate-900">
                      {step.title}
                    </h2>
                    <p className="mt-2 text-slate-700">{step.body}</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">
                      {step.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── GARANTIES ─────────────────────────────────────────────────── */}
      <section className="bg-slate-50 py-12" aria-label="Garanties">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {GUARANTEES.map((g) => {
              const Icon = g.icon;
              return (
                <li
                  key={g.text}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium text-slate-700">
                    {g.text}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────── */}
      <section className="bg-brand-700 py-14 text-white" aria-labelledby="ccm-cta">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 id="ccm-cta" className="text-2xl font-bold sm:text-3xl">
            Prêt à vérifier votre message&nbsp;?
          </h2>
          <p className="mt-3 text-brand-100">
            Collez-le maintenant. 5 secondes pour savoir.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/analyze"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
              Analyser un message
            </Link>
            <Link
              href="/apprendre"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-white/30 bg-transparent px-6 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              Apprendre à les reconnaître
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
