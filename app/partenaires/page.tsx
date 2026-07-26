// app/partenaires/page.tsx
// Page « Partenaires » — vitrine institutionnelle (E-E-A-T / crédibilité).
// Décrit l'écosystème de partenariat et renvoie vers /devenir-partenaire
// pour la conversion. Cible « partenariat prévention arnaques collectivité ».

import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  GraduationCap,
  HandshakeIcon,
  HeartHandshake,
  Landmark,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/partenaires`;

export const metadata: Metadata = {
  title: 'Partenaires : agir ensemble contre les arnaques numériques',
  description:
    "Mairies, CCAS, France Services, associations, établissements scolaires : découvrez comment devenir partenaire d'Anti-Pépins pour protéger vos citoyens, adhérents et usagers contre les arnaques en ligne.",
  openGraph: {
    title: 'Partenaires — Anti-Pépins',
    description:
      "Collectivités, associations et établissements : agissons ensemble pour protéger le public contre les arnaques numériques.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Partenaires — Anti-Pépins',
    description:
      "Collectivités, associations et établissements : agissons ensemble pour protéger le public contre les arnaques numériques.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: { 'fr-FR': PAGE_URL, fr: PAGE_URL },
  },
};

interface PartnerType {
  icon: LucideIcon;
  title: string;
  desc: string;
}

const PARTNER_TYPES: readonly PartnerType[] = [
  {
    icon: Landmark,
    title: 'Mairies & collectivités',
    desc: "Relayez un outil gratuit de prévention auprès de vos administrés, notamment les plus vulnérables face aux arnaques.",
  },
  {
    icon: Building2,
    title: 'CCAS & France Services',
    desc: "Donnez à vos agents un réflexe simple à transmettre aux usagers confrontés à un SMS ou un email douteux.",
  },
  {
    icon: HeartHandshake,
    title: 'Associations & clubs seniors',
    desc: "Organisez des ateliers de sensibilisation avec nos ressources pédagogiques libres et notre quiz.",
  },
  {
    icon: GraduationCap,
    title: 'Établissements scolaires',
    desc: "Sensibilisez élèves et familles aux arnaques, au phishing et aux pièges des réseaux sociaux.",
  },
];

interface Benefit {
  title: string;
  desc: string;
}

const BENEFITS: readonly Benefit[] = [
  {
    title: 'Un outil gratuit et sans publicité',
    desc: "Anti-Pépins est porté par une association loi 1901. Pas de revente de données, pas de logique commerciale.",
  },
  {
    title: 'Des ressources pédagogiques prêtes à l\'emploi',
    desc: "Guides, quiz et articles réutilisables pour vos ateliers et vos supports de communication.",
  },
  {
    title: 'Une association transparente',
    desc: "Moteur de détection auditable publiquement, méthodologie documentée, gouvernance associative.",
  },
];

export default function PartenairesPage(): React.JSX.Element {
  return (
    <MainLayout>
      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white py-16 sm:py-20"
        aria-labelledby="partners-heading"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-32 -z-10 mx-auto h-[380px] max-w-4xl rounded-full bg-brand-100/60 blur-3xl"
        />
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
            <HandshakeIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Association loi 1901
          </span>
          <h1
            id="partners-heading"
            className="text-balance text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl"
          >
            Agir ensemble contre les arnaques numériques
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-slate-600">
            Les arnaques en ligne touchent tout le monde, en particulier les
            personnes les plus isolées. En devenant partenaire, vous offrez à
            votre public un outil concret de protection — gratuitement.
          </p>
          <div className="mt-8">
            <Link
              href="/devenir-partenaire"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              Devenir partenaire
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── QUI PEUT DEVENIR PARTENAIRE ───────────────────────────────── */}
      <section className="bg-white py-12 sm:py-16" aria-labelledby="who-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="who-heading"
            title="Qui peut devenir partenaire&nbsp;?"
            subtitle="Toute structure au contact du public peut relayer la prévention."
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PARTNER_TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <article
                  key={t.title}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <span
                    aria-hidden="true"
                    className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="text-base font-bold text-slate-900">
                    {t.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {t.desc}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── POURQUOI ──────────────────────────────────────────────────── */}
      <section className="bg-slate-50 py-12 sm:py-16" aria-labelledby="why-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="why-heading"
            title="Pourquoi nous faire confiance"
          />
          <div className="space-y-4">
            {BENEFITS.map((b) => (
              <div
                key={b.title}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <h3 className="text-lg font-semibold text-slate-900">
                  {b.title}
                </h3>
                <p className="mt-1.5 text-slate-600">{b.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 text-center text-sm text-slate-500">
            Envie d&apos;en savoir plus sur l&apos;association&nbsp;?{' '}
            <Link
              href="/about"
              className="font-semibold text-brand-700 hover:text-brand-800"
            >
              Qui sommes-nous
            </Link>{' '}
            ·{' '}
            <Link
              href="/transparence"
              className="font-semibold text-brand-700 hover:text-brand-800"
            >
              Notre transparence
            </Link>
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────────────── */}
      <section className="bg-brand-700 py-14 text-white" aria-labelledby="partners-cta">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <Users className="mx-auto h-10 w-10 text-brand-200" aria-hidden="true" />
          <h2 id="partners-cta" className="mt-4 text-2xl font-bold sm:text-3xl">
            Protégez vos citoyens, adhérents ou usagers
          </h2>
          <p className="mt-3 text-brand-100">
            Un partenariat gratuit, sans engagement, au service de la prévention.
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
