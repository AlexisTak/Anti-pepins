// app/devenir-partenaire/page.tsx
// Landing de conversion partenaire (Phase 7 du plan SEO).
// Cible mairies, CCAS, France Services, associations, écoles, collectivités.
// La collecte de leads réutilise /contact (objet « Partenariat ») plutôt qu'un
// endpoint dédié — une seule source de vérité, déjà protégée (rate-limit + Turnstile).

import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  Send,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/devenir-partenaire`;

export const metadata: Metadata = {
  title: 'Devenir partenaire d\'Anti-Pépins',
  description:
    "Mairie, CCAS, France Services, association ou établissement scolaire ? Protégez vos citoyens et usagers contre les arnaques numériques. Partenariat gratuit et sans engagement : contactez-nous.",
  openGraph: {
    title: 'Devenir partenaire — Anti-Pépins',
    description:
      "Protégez vos citoyens, adhérents ou usagers contre les arnaques numériques. Partenariat gratuit et sans engagement.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Devenir partenaire — Anti-Pépins',
    description:
      "Protégez vos citoyens, adhérents ou usagers contre les arnaques numériques. Partenariat gratuit et sans engagement.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: { 'fr-FR': PAGE_URL, fr: PAGE_URL },
  },
};

const TARGETS: readonly string[] = [
  'Mairies',
  'CCAS',
  'France Services',
  'Associations seniors',
  'Établissements scolaires',
  'Collectivités territoriales',
];

interface NextStep {
  icon: LucideIcon;
  title: string;
  desc: string;
}

const NEXT_STEPS: readonly NextStep[] = [
  {
    icon: Send,
    title: '1. Vous nous écrivez',
    desc: "Via le formulaire de contact, objet « Partenariat », en décrivant votre structure et votre besoin.",
  },
  {
    icon: MessageCircle,
    title: '2. On en discute',
    desc: "Nous vous recontactons sous 24 à 48h pour comprendre votre public et vos objectifs de prévention.",
  },
  {
    icon: CheckCircle2,
    title: '3. On met en place',
    desc: "Ressources pédagogiques, ateliers, relais de l'outil : nous adaptons le partenariat à vos moyens.",
  },
];

export default function DevenirPartenairePage(): React.JSX.Element {
  return (
    <MainLayout>
      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-16 sm:py-20"
        aria-labelledby="dp-heading"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-32 -z-10 mx-auto h-[380px] max-w-4xl rounded-full bg-brand-100/60 blur-3xl"
        />
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h1
            id="dp-heading"
            className="text-balance text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl"
          >
            Protégez vos citoyens, adhérents ou usagers contre les arnaques
            numériques
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">
            Un partenariat gratuit et sans engagement pour relayer la prévention
            là où elle compte : au plus près du public. Nous fournissons l&apos;outil
            et les ressources, vous portez le message.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <Mail className="h-5 w-5" aria-hidden="true" />
              Nous contacter
            </Link>
            <Link
              href="/partenaires"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-6 text-base font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              En savoir plus
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── CIBLES ────────────────────────────────────────────────────── */}
      <section className="bg-white py-12" aria-labelledby="targets-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2
            id="targets-heading"
            className="text-center text-sm font-semibold uppercase tracking-wider text-slate-500"
          >
            Ce partenariat s&apos;adresse à
          </h2>
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {TARGETS.map((t) => (
              <li
                key={t}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700"
              >
                <CheckCircle2
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── PROCHAINES ÉTAPES ─────────────────────────────────────────── */}
      <section className="bg-slate-50 py-12 sm:py-16" aria-labelledby="steps-heading">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="steps-heading"
            title="Comment ça se passe&nbsp;?"
            subtitle="Trois étapes simples, aucun engagement financier."
          />
          <ol className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {NEXT_STEPS.map((s) => {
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
                  <h3 className="text-lg font-semibold text-slate-900">
                    {s.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {s.desc}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── CTA FINAL ─────────────────────────────────────────────────── */}
      <section className="bg-brand-700 py-14 text-white" aria-labelledby="dp-cta">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 id="dp-cta" className="text-2xl font-bold sm:text-3xl">
            Prêt à agir pour votre public&nbsp;?
          </h2>
          <p className="mt-3 text-brand-100">
            Écrivez-nous en choisissant l&apos;objet « Partenariat ». Réponse sous
            24 à 48h.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/contact"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-brand-800 shadow-sm transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              <Mail className="h-5 w-5" aria-hidden="true" />
              Contacter l&apos;équipe
            </Link>
            <a
              href="tel:33700"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-white/30 bg-transparent px-6 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
              Urgence arnaque : 33700
            </a>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
