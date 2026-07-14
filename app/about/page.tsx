import type { Metadata } from 'next';
import Script from 'next/script';
import {
  Bird,
  Eye,
  GraduationCap,
  HandHeart,
  Lock,
  Rocket,
  TrendingUp,
  Shield,
  Globe2,
  Users,
  Megaphone,
  ScanSearch,
  Mail,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader, StatsSection } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { Timeline, HelpBox } from '@/components/FormComponents';

interface Value {
  readonly title: string;
  readonly description: string;
  readonly icon: LucideIcon;
}

const VALUES: readonly Value[] = [
  { title: 'Transparence', description: 'Notre méthode, nos sources, nos règles : tout est public.',           icon: Eye },
  { title: 'Solidarité',   description: "Chaque signalement rend la communauté un peu plus forte.",         icon: HandHeart },
  { title: 'Expertise',    description: "Notre équipe combine sécurité informatique, droit et pédagogie.",  icon: GraduationCap },
  { title: 'Indépendance', description: 'Aucun investisseur, aucun publicitaire. Juste des dons.',          icon: Bird },
] as const;

export const metadata: Metadata = {
  title: 'À propos — Anti-Pépins',
  description:
    "Qui sommes-nous, comment fonctionne Anti-Pépins, et pourquoi ce projet reste 100% indépendant. Association loi 1901.",
  openGraph: {
    title: 'À propos — Anti-Pépins',
    description: "Anti-Pépins, association loi 1901, protège les internautes des arnaques en ligne.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/about',
    images: [
      {
        url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
        width: 1200,
        height: 630,
        alt: 'Logo Anti-Pépins',
      },
    ],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/about',
  },
};

export default function AboutPage(): React.JSX.Element {
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name: 'Anti-Pépins',
    url: 'https://anti-pepins.biscuits-ia.com',
    logo: 'https://anti-pepins.biscuits-ia.com/logo.webp',
    description:
      "Collectif contre les arnaques en ligne. Association loi 1901, gratuit, anonyme, sans inscription.",
    parentOrganization: {
      '@type': 'NGO',
      name: 'Biscuits IA',
      url: 'https://biscuits-ia.com/',
    },
  };

  return (
    <MainLayout>
      <Script
        id="organization-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />

      {/* Hero */}
      <section
        className="border-b border-slate-200 bg-gradient-to-br from-brand-50 via-white to-slate-50 py-16 sm:py-20"
        aria-labelledby="about-heading"
      >
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Qui sommes-nous
          </div>
          <h1
            id="about-heading"
            className="text-4xl font-bold leading-tight text-slate-900 sm:text-5xl"
          >
            Anti-Pépins, association loi 1901
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
            Nous aidons les internautes français à reconnaître, signaler et
            éviter les arnaques en ligne. Gratuitement, anonymement, sans
            inscription.
          </p>
        </div>
      </section>

      <StatsSection
        stats={[
          { value: '2 400+', label: 'Arnaques signalées' },
          { value: '12',     label: 'Associations partenaires' },
          { value: '< 5 s',  label: "Temps d'analyse moyen" },
          { value: '100 %',  label: 'Anonyme et gratuit' },
        ]}
      />

      {/* Mission */}
      <section className="bg-white py-16" aria-labelledby="mission-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="mission-heading" title="Notre mission" align="left" />
          <div className="space-y-4 text-lg leading-relaxed text-slate-700">
            <p>
              Anti-Pépins est né d&apos;un constat&nbsp;: les arnaques en ligne
              explosent, et les victimes — souvent des personnes âgées, des
              personnes isolées, des non-technophiles — n&apos;ont personne vers
              qui se tourner.
            </p>
            <p>
              Nous avons donc créé <strong>un outil d&apos;analyse gratuit et
              anonyme</strong> qui permet, en quelques secondes, de savoir si
              un message est légitime. Et un <strong>collectif
              d&apos;entraide</strong> où chaque signalement rend la
              communauté un peu plus forte.
            </p>
            <p className="text-base text-slate-600">
              Ce projet est porté par l&apos;association{' '}
              <a
                href="https://biscuits-ia.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand-700 hover:underline"
              >
                Biscuits IA
              </a>
              , association loi 1901 à but non lucratif.
            </p>
          </div>
        </div>
      </section>

      {/* Valeurs */}
      <section
        className="bg-slate-50 py-16"
        aria-labelledby="values-heading"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="values-heading"
            title="Nos valeurs"
            subtitle="Quatre principes non négociables qui guident chaque décision."
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => {
              const Icon = v.icon;
              return (
                <li
                  key={v.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <span
                    aria-hidden="true"
                    className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">
                    {v.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {v.description}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Évolution */}
      <section className="bg-white py-16" aria-labelledby="evolution-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="evolution-heading" title="Notre évolution" />
          <Timeline
            items={[
              { icon: Rocket,     title: 'Lancement',     description: "Création du collectif et mise en ligne de l'outil d'analyse." },
              { icon: TrendingUp, title: 'Croissance',    description: 'La communauté grandit, les premiers partenariats associatifs se nouent.' },
              { icon: Shield,     title: 'Innovation',    description: "L'IA entre dans le moteur de détection, les listes noires deviennent collaboratives." },
              { icon: Globe2,     title: 'Impact national', description: "Plusieurs milliers d'utilisateurs aidés chaque mois, partout en France." },
            ]}
          />
        </div>
      </section>

      {/* Confiance */}
      <section
        className="bg-slate-50 py-16"
        aria-labelledby="trust-heading"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="trust-heading"
            title="Pourquoi nous faire confiance"
            align="left"
          />
          <div className="space-y-3">
            <HelpBox title="Vérification rigoureuse" icon={Shield} variant="tip">
              Chaque signalement est examiné avant d&apos;alimenter les listes
              noires communautaires.
            </HelpBox>
            <HelpBox title="Données sécurisées" icon={Lock} variant="info">
              Vos informations sont chiffrées, hébergées en Europe, et
              conformes RGPD.
            </HelpBox>
            <HelpBox title="Équipe pluridisciplinaire" icon={Users} variant="tip">
              Experts en sécurité informatique, droit du numérique et
              médiation associative.
            </HelpBox>
            <HelpBox title="100% bénévole" icon={HandHeart} variant="info">
              Tous les contributeurs sont bénévoles. Aucun利益 ne transite par
              le projet.
            </HelpBox>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        className="bg-brand-700 py-14 text-white"
        aria-labelledby="cta-heading"
      >
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 id="cta-heading" className="text-3xl font-bold sm:text-4xl">
            Rejoignez le mouvement
          </h2>
          <p className="mt-3 text-brand-100">
            Un signalement prend 3 minutes et peut protéger des centaines de
            personnes.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <LinkButton href="/report" variant="secondary" size="lg">
              <Megaphone className="h-5 w-5" aria-hidden="true" />
              Faire un signalement
            </LinkButton>
            <LinkButton href="/analyze" variant="outline" size="lg" className="border-white/30 text-white hover:bg-white/10">
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
              Analyser un message
            </LinkButton>
            <LinkButton href="/contact" variant="outline" size="lg" className="border-white/30 text-white hover:bg-white/10">
              <Mail className="h-5 w-5" aria-hidden="true" />
              Nous contacter
            </LinkButton>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
