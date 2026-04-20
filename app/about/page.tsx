import type { Metadata } from 'next';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { Timeline, HelpBox } from '@/components/FormComponents';
import Script from 'next/script';

interface Value {
  readonly title: string;
  readonly description: string;
  readonly icon: string;
}

const VALUES: readonly Value[] = [
  { title: 'Transparence', description: 'Nous croyons en une information claire et accessible pour tous.', icon: '👁️' },
  { title: 'Solidarité',   description: "Chaque signalement contribue à protéger d'autres personnes.", icon: '🤝' },
  { title: 'Expertise',    description: 'Notre équipe combine expérience professionnelle et passion.', icon: '🎓' },
  { title: 'Indépendance', description: 'Nous ne recevons aucun financement extérieur.', icon: '🦅' },
] as const;

export const metadata: Metadata = {
  title:       'À propos - Anti Pepins',
  description: 'Une équipe passionnée qui lutte contre les Escroqueries en ligne pour protéger chaque membre de notre communauté.',
  keywords: ['à propos anti Escroquerie', 'collectif anti Escroquerie', 'association anti Escroquerie', 'équipe anti Escroquerie', 'mission anti Escroquerie'],
  openGraph: {
    title: 'À propos - Anti Pepins',
    description: 'Une équipe passionnée qui lutte contre les Escroqueries en ligne pour protéger chaque membre de notre communauté.',
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/about',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 1200,
      height: 630,
      alt: 'À propos Anti Pepins - Collectif contre les Escroqueries',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'À propos - Anti Pepins',
    description: 'Une équipe passionnée qui lutte contre les Escroqueries en ligne pour protéger chaque membre de notre communauté.',
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/about',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/about',
      'fr': 'https://anti-pepins.biscuits-ia.com/about',
    },
  },
};


function ValuesGrid(): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {VALUES.map((value) => (
        <div key={value.title} className="bg-white border-2 border-slate-300 rounded-xl p-6 hover:border-emerald-500 transition">
          <span className="text-4xl mb-3 inline-block">{value.icon}</span>
          <h3 className="font-bold text-lg text-slate-900 mb-2">{value.title}</h3>
          <p className="text-slate-600">{value.description}</p>
        </div>
      ))}
    </div>
  );
}

export default function AboutPage(): React.JSX.Element {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Anti-Pépins",
    "url": "https://anti-pepins.biscuits-ia.com/about",
    "logo": "https://anti-pepins.biscuits-ia.com/logo.webp",
    "description": "Une équipe passionnée qui lutte contre les Escroqueries en ligne pour protéger chaque membre de notre communauté.",
    "sameAs": [
      "https://twitter.com/antipepins",
      "https://github.com/AlexisTak/Anti-pepins"
    ]
  };

  return (
    <MainLayout>
      <Script
        id="about-organization-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />

      {/* Hero Section */}
      <section className="bg-linear-to-br from-emerald-50 via-slate-50 to-blue-50 py-20" aria-labelledby="about-heading">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div>
            <h1 id="about-heading" className="text-5xl font-black text-slate-900 mb-6 uppercase tracking-tight">
              À propos d&apos;Anti Pepins
            </h1>
            <span className="block w-25 h-1 bg-emerald-600 mx-auto shadow-[2px_2px_0_0_#d1d5db]"></span>
          </div>
          <p className="text-xl text-slate-700 mb-4 leading-relaxed">
            Une équipe passionnée qui lutte contre les Escroqueries en ligne pour protéger chaque personne.
          </p>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Depuis sa création, Anti Pepins aide des milliers de personnes à reconnaître, signaler et se protéger des Escroqueries.
          </p>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">Notre Mission</h2>
          <div className="space-y-4">
            <p className="text-lg text-slate-700 leading-relaxed">
              Anti Pepins a été créé avec une mission simple mais essentielle: <strong>protéger les internautes des Escroqueries en ligne</strong>. Face à l'augmentation exponentielle des fraudes numériques, nous avons décidé d'agir en mettant en place une plateforme collaborative où chacun peut signaler, consulter et se protéger des Escroqueries.
            </p>
            <p className="text-lg text-slate-700 leading-relaxed">
              Nous croyons fermement que <strong>la meilleure arme contre les Escroquerieurs est l'information partagée</strong>. Plus nous serons nombreux à signaler et à partager nos expériences, plus nous serons efficaces.
            </p>
            <p className="text-base text-slate-600">
              Ce collectif est une initiative de l'association <strong>Biscuits IA</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Impact Statistics */}
      <section className="py-16 bg-linear-to-r from-emerald-50 to-blue-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-12 text-center">Notre Impact</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { number: '1000+', label: 'Escroqueries analysées' },
              { number: '500+', label: 'Signalements traités' },
              { number: '10K+', label: 'Utilisateurs aidés' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white border-4 border-emerald-300 rounded-xl p-8 text-center shadow-[4px_4px_0_0_#d1d5db]">
                <p className="text-4xl font-black text-emerald-600 mb-2">{stat.number}</p>
                <p className="text-slate-700 font-semibold">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-16 bg-white" aria-labelledby="values-heading">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="values-heading"
            title="Nos Valeurs"
            subtitle="Les principes qui guident nos actions"
          />
          <ValuesGrid />
        </div>
      </section>

      {/* Timeline Section */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-12 text-center">Notre Évolution</h2>
          <Timeline
            items={[
              {
                icon: '🚀',
                title: 'Lancement',
                description: 'Anti Pepins est créé pour lutter contre les Escroqueries en ligne',
              },
              {
                icon: '📈',
                title: 'Croissance',
                description: 'La communauté grandit et les signalements augmentent',
              },
              {
                icon: '🛡️',
                title: 'Innovation',
                description: 'Nouvelles fonctionnalités pour mieux protéger les utilisateurs',
              },
              {
                icon: '🌍',
                title: 'Impact Global',
                description: 'Aide apportée à des milliers de personnes à travers la France',
              },
            ]}
          />
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">Pourquoi nous faire confiance?</h2>
          <div className="space-y-4">
            <HelpBox title="Vérification rigoureuse" icon="✓" variant="tip">
              Chaque signalement est examiné par notre équipe avant d'être publié
            </HelpBox>
            <HelpBox title="Données sécurisées" icon="🔒" variant="info">
              Vos informations sont chiffrées et protégées conformément au RGPD
            </HelpBox>
            <HelpBox title="Équipe expérimentée" icon="👥" variant="tip">
              Notre collectif regroupe des experts en sécurité informatique et en protection des consommateurs
            </HelpBox>
            <HelpBox title="100% bénévole" icon="❤️" variant="info">
              Tous les membres travaillent volontairement pour protéger la communauté
            </HelpBox>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-linear-to-r from-emerald-600 to-emerald-700">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-6">Prêt à nous aider?</h2>
          <p className="text-emerald-50 mb-8 text-lg max-w-2xl mx-auto">
            Rejoignez notre communauté et aidez-nous à protéger les autres utilisateurs contre les Escroqueries.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <LinkButton href="/report" variant="primary" size="lg" className="bg-white! text-emerald-600!">
              📝 Signaler une Escroquerie
            </LinkButton>
            <LinkButton href="/analyze" variant="secondary" size="lg" className="border-white! text-white!">
              🔍 Analyser un message
            </LinkButton>
            <LinkButton href="/volunteer-dashboard" variant="secondary" size="lg" className="border-white! text-white!">
              🤝 Devenir bénévole
            </LinkButton>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}