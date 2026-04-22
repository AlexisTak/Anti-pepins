import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { MainLayout, SectionHeader, StatsSection } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import Script from 'next/script';

export const metadata: Metadata = {
  title:       'Anti-Pépins — Collectif contre les Escroqueries en ligne | Protection anti-Escroquerie',
  description: 'Rejoignez notre collectif pour lutter ensemble contre les Escroqueries en ligne. Signalez les escroqueries, analysez les messages suspects et protégez-vous avec nos outils gratuits et notre communauté solidaire.',
  keywords: ['Escroquerie', 'escroquerie', 'protection anti-Escroquerie', 'signalement Escroquerie', 'analyse message suspect', 'collectif anti-Escroquerie', 'sécurité en ligne', 'Escroquerie internet', 'Escroquerie téléphone', 'Escroquerie email'],
  openGraph: {
    title:       'Anti-Pépins — Collectif contre les Escroqueries en ligne | Protection anti-Escroquerie',
    description: 'Signalez et analysez les Escroqueries en ligne grâce à nos outils gratuits et intelligents. Protégez-vous des escroqueries avec notre communauté solidaire.',
    type:        'website',
    url:         'https://anti-pepins.biscuits-ia.com',
    siteName:    'Anti-Pépins',
    images: [{
      url: 'https://anti-pepins.biscuits-ia.com/logo.webp',
      width: 1200,
      height: 630,
      alt: 'Logo Anti-Pépins - Collectif contre les Escroqueries',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Anti-Pépins — Collectif contre les Escroqueries en ligne',
    description: 'Signalez et analysez les Escroqueries en ligne grâce à nos outils gratuits et intelligents.',
    images: ['https://anti-pepins.biscuits-ia.com/logo.webp'],
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com',
      'fr': 'https://anti-pepins.biscuits-ia.com',
    },
  },
};

const FEATURES = [
  {
    icon:        '🚨',
    title:       'Signalement rapide',
    description: 'Partagez votre expérience en quelques clics seulement. Votre témoignage contribue à protéger toute la communauté.',
  },
  {
    icon:        '📚',
    title:       'Base de connaissances',
    description: 'Consultez nos guides et articles pour en savoir plus sur les Escroqueries courantes et comment vous en protéger.',
  },
  {
    icon:        '🔍',
    title:       'Analyseur de messages',
    description: 'Analysez un message suspect grâce à notre outil intelligent qui détecte les signes d\'Escroquerie.',
  },
  {
    icon:        '📖',
    title:       'Guides et conseils',
    description: 'Des guides complets et des conseils pratiques pour reconnaître et éviter les Escroqueries les plus courantes.',
  },
] as const;

const HOW_STEPS = [
  { num: '01', icon: '📝', title: 'Signalez',   body: 'Décrivez l\'Escroquerie en quelques minutes via notre formulaire sécurisé.'       },
  { num: '02', icon: '🔍', title: 'On analyse', body: 'Nous analysons et traitons chaque signalement reçu.'                      },
  { num: '03', icon: '📢', title: 'On protège', body: 'Les données aident à améliorer nos outils de détection pour protéger les autres.' },
] as const;

const TESTIMONIALS = [
  {
    id: 1,
    name: 'Marie',
    city: 'Lyon',
    scamType: 'Phishing',
    content: "J'ai reçu un email qui semblait provenir de ma banque. J'ai failli donner mes identifiants, mais j'ai vérifié l'URL à temps. Signalez ces tentatives pour protéger les autres !",
    avatar: '👩',
  },
  {
    id: 2,
    name: 'Jean-Pierre',
    city: 'Bordeaux',
    scamType: 'Escroquerie sentimentale',
    content: "Après des semaines de conversation sur un site de rencontre, on m'a demandé de l'argent pour un billet d'avion. Ma fille m'a mis en garde avant que je ne tombe dans le piège.",
    avatar: '👨',
  },
  {
    id: 3,
    name: 'Sophie',
    city: 'Paris',
    scamType: 'Faux site e-commerce',
    content: "Des chaussures à -70% sur un site qui semblait professionnel. J'ai payé 120€ et je n'ai jamais rien reçu. Depuis, je vérifie toujours les avis avant d'acheter.",
    avatar: '👩‍🦰',
  },
] as const;

interface TestimonialCardProps {
  readonly name: string;
  readonly city: string;
  readonly scamType: string;
  readonly content: string;
  readonly avatar: string;
}

function TestimonialCard({ name, city, scamType, content, avatar }: TestimonialCardProps): React.JSX.Element {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-3 mb-4">
        <span className="text-3xl" aria-hidden="true">{avatar}</span>
        <div>
          <p className="font-bold text-slate-900">{name}</p>
          <p className="text-sm text-slate-500">{city}</p>
        </div>
      </div>
      <span className="inline-block px-3 py-1 text-xs font-semibold bg-emerald-100 text-emerald-700 rounded-full mb-3">
        {scamType}
      </span>
      <p className="text-slate-600 leading-relaxed italic">&ldquo;{content}&rdquo;</p>
    </div>
  );
}

interface StepCardProps {
  readonly num:   string;
  readonly icon:  string;
  readonly title: string;
  readonly body:  string;
}

function StepCard({ num, icon, title, body }: StepCardProps): React.JSX.Element {
  return (
    <div className="relative flex flex-col items-start gap-4 p-6 bg-white  -2xl border border-slate-100 shadow-sm">
      <span className="absolute -top-3 -left-3 w-8 h-8 bg-emerald-600 text-white text-xs font-bold  -full flex items-center justify-center shadow">
        {num}
      </span>
      <span className="text-3xl" aria-hidden="true">{icon}</span>
      <div>
        <h3 className="text-lg font-semibold text-slate-900 mb-1">{title}</h3>
        <p className="text-sm text-slate-500 leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

export default function HomePage(): React.JSX.Element {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Anti-Pépins",
    "url": "https://anti-pepins.biscuits-ia.com",
    "logo": "https://anti-pepins.biscuits-ia.com/logo.webp",
    "description": "Collectif contre les Escroqueries en ligne. Signalez les escroqueries, analysez les messages suspects et protégez-vous avec nos outils gratuits.",
    "sameAs": [
      "https://twitter.com/antipepins",
      "https://github.com/AlexisTak/Anti-pepins"
    ]
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Comment signaler une Escroquerie ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Vous pouvez signaler une Escroquerie en utilisant notre formulaire de signalement. Il vous suffit de décrire l'Escroquerie et de fournir autant de détails que possible."
        }
      },
      {
        "@type": "Question",
        "name": "Est-ce que le signalement est anonyme ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Oui, tous les signalements sont 100% anonymes. Nous ne collectons aucune information personnelle."
        }
      },
      {
        "@type": "Question",
        "name": "Comment puis-je me protéger des Escroqueries ?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Consultez nos guides et articles dans la section blog, utilisez notre outil d'analyse de messages suspects, et restez informé des dernières Escroqueries."
        }
      }
    ]
  };

  return (
    <MainLayout>
      <Script
        id="organization-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <Script
        id="faq-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <section className="bg-slate-50 py-16 lg:py-24" aria-labelledby="hero-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 id="hero-heading" className="text-4xl lg:text-5xl font-bold text-slate-900 mb-4 leading-tight">
                Vous avez reçu un message bizarre&nbsp;?
              </h1>
              <p className="text-lg text-slate-600 mb-6 leading-relaxed">
                Collez-le ici — notre outil analyse en quelques secondes si c&apos;est une arnaque.
                Gratuit, anonyme, sans inscription. Une initiative de l&apos;association Biscuits IA.
              </p>
              <form
                action="/analyze"
                method="GET"
                className="flex flex-col sm:flex-row gap-2 mb-6 max-w-lg"
                aria-label="Analyse rapide"
              >
                <input
                  type="text"
                  name="q"
                  placeholder="Lien, email ou message suspect…"
                  className="flex-1 border-2 border-slate-300 rounded-lg px-4 py-3 text-base focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 transition-colors"
                  aria-label="Contenu à analyser"
                />
                <button
                  type="submit"
                  className="bg-primary-600 text-white px-5 py-3 rounded-lg font-bold hover:bg-primary-700 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400 whitespace-nowrap"
                >
                  Analyser
                </button>
              </form>
              <div className="flex flex-col sm:flex-row gap-4">
                <LinkButton href="/analyze" variant="primary" size="lg">
                  Analyser un message suspect
                </LinkButton>
                <LinkButton href="/report" variant="outline" size="lg">
                  Signaler une arnaque
                </LinkButton>
              </div>
            </div>
            <div className="flex justify-center">
              <Image
                src="/logo.webp"
                alt="Anti-Pépins logo"
                width={250}
                height={250}
                className="object-contain"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      <StatsSection
        stats={[
          { value: '+2 400',       label: 'Signalements reçus' },
          { value: '100 %',        label: 'Anonyme & gratuit' },
          { value: 'IA + règles',  label: 'Analyse hybride' },
          { value: 'Biscuits IA',  label: 'Association porteuse' },
        ]}
      />

      {/* Section pour les débutants */}
      <section className="py-16 bg-red-50 border-t-4 border-red-300">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl p-8 border-2 border-red-200">
            <div className="flex items-start gap-4">
              <div className="text-4xl flex-shrink-0">🆘</div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-2">Vous ne maîtrisez pas l'informatique ?</h2>
                <p className="text-slate-600 mb-4">
                  Pas de panique ! Voici un guide très simple qui explique comment signaler une Escroquerie, pas à pas, sans jargon technique.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <LinkButton href="/beginners" variant="primary">
                    📖 Lire le guide simple
                  </LinkButton>
                  <LinkButton href="/faq" variant="outline">
                    ❓ Voir les questions fréquentes
                  </LinkButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-3" />
      <SectionHeader
        title="Nos fonctionnalités principales" 
        subtitle="Des outils simples et efficaces pour vous protéger et protéger les autres"
      />
      <section className="pb-16 bg-white" aria-labelledby="features-heading">
        <h2 id="features-heading" className="sr-only">Fonctionnalités</h2>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="bg-slate-50  -xl p-8 hover:shadow-md hover:border-emerald-100 transition-all border border-slate-200"
              >
                <div className="text-4xl mb-4" aria-hidden="true">{feature.icon}</div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-slate-50" aria-labelledby="how-heading">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 id="how-heading" className="text-3xl font-bold text-slate-900 mb-3">
              Comment ça marche ?
            </h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              Un processus simple et transparent pour que chaque signalement compte vraiment.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {HOW_STEPS.map((step) => (
              <StepCard key={step.num} {...step} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-white" aria-labelledby="testimonials-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 id="testimonials-heading" className="text-3xl font-bold text-slate-900 mb-3">
              Ils ont partagé leur expérience
            </h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              Ces témoignages aident des milliers de personnes à reconnaître les Escroqueries.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
            {TESTIMONIALS.map((t) => (
              <TestimonialCard key={t.id} {...t} />
            ))}
          </div>
          <div className="text-center">
            <LinkButton href="/temoignage" variant="outline" size="lg">
              Voir tous les témoignages
            </LinkButton>
          </div>
        </div>
      </section>

      <section className="py-20 bg-emerald-600" aria-labelledby="cta-heading">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 id="cta-heading" className="text-3xl font-bold text-white mb-4">
            Vous avez été victime ou témoin d&apos;une Escroquerie&nbsp;?
          </h2>
          <p className="text-emerald-100 text-lg mb-8 leading-relaxed">
            Votre témoignage peut sauver quelqu&apos;un d&apos;autre.
            Partagez votre expérience en moins de 5 minutes.
          </p>
          <Link
            href="/report"
            className="inline-flex items-center justify-center gap-1 font-medium transition-colors bg-emerald-500 text-white hover:bg-emerald-700 border-[3px] border-slate-900 shadow-[4px_4px_0_0_#171717] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0_0_#171717] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none font-bold uppercase tracking-wide px-6 py-3 text-lg"
          >
            Signaler une Escroquerie
          </Link>
        </div>
      </section>

    </MainLayout>
  );
}