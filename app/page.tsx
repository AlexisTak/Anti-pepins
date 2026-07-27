import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AlertOctagon,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Eye,
  FileSearch,
  HeartHandshake,
  Lightbulb,
  Lock,
  Megaphone,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader, StatsSection } from '@/components/layout';
import { LinkButton } from '@/components/ds/primitives';

export const metadata: Metadata = {
  // `absolute` : sans ça, le template racine `%s | Anti-Pépins` doublerait la
  // marque puisque le titre d'accueil la contient déjà.
  // Titre demandé par la direction du projet. 66 caractères : il sera
  // probablement tronqué en fin de chaîne sur mobile — l'information utile
  // (« Détecteur d'arnaques IA gratuit ») est donc placée avant la parenthèse.
  title: { absolute: "Anti-Pépins — Détecteur d'arnaques IA gratuit (SMS, emails, liens)" },
  description:
    "Un SMS, un email ou un lien bizarre ? Collez-le : notre moteur et notre IA détectent l'arnaque en quelques secondes. Gratuit, anonyme, sans inscription.",
  openGraph: {
    title: 'Anti-Pépins — Analyse de messages suspects',
    description:
      "Collez un SMS, un email ou un lien : détection immédiate d'arnaque, de phishing ou de fraude. Gratuit, sans inscription.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com',
    siteName: 'Anti-Pépins',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Anti-Pépins — Analyse de messages suspects',
    description:
      "Collez un SMS, un email ou un lien : détection immédiate d'arnaque, de phishing ou de fraude. Gratuit, sans inscription.",
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com',
    languages: { 'fr-FR': 'https://anti-pepins.biscuits-ia.com', fr: 'https://anti-pepins.biscuits-ia.com' },
  },
};

interface FeatureItem {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  cta: string;
}

const FEATURES: readonly FeatureItem[] = [
  {
    icon: ScanSearch,
    title: 'Analyse en 5 secondes',
    description:
      "Collez un SMS, un email ou un lien. Notre moteur combine 200 règles et une IA pour vous dire s'il s'agit d'une arnaque.",
    href: '/analyze',
    cta: 'Analyser maintenant',
  },
  {
    icon: Megaphone,
    title: 'Signaler pour protéger les autres',
    description:
      "Une fois l'arnaque confirmée, signalez-la en 3 minutes. Les URLs et numéros sont ajoutés à notre liste noire partagée.",
    href: '/report',
    cta: 'Faire un signalement',
  },
  {
    icon: Lightbulb,
    title: 'Apprendre à reconnaître',
    description:
      "Quiz, guides pour débutants, FAQ. Formez-vous en 5 minutes et repérez les pièges avant de cliquer.",
    href: '/apprendre',
    cta: 'Voir les ressources',
  },
  {
    icon: HeartHandshake,
    title: "Une communauté solidaire",
    description:
      "Témoignages, entraide, association loi 1901. Pas de publicité, pas de revente de données. Juste de l'entraide.",
    href: '/about',
    cta: 'Qui sommes-nous ?',
  },
];

interface ProcessStep {
  num: string;
  title: string;
  body: string;
}

const HOW_STEPS: readonly ProcessStep[] = [
  {
    num: '01',
    title: 'Vous collez un message suspect',
    body: "Un SMS, un email, un lien. On vous demande de cliquer vite, de payer, de donner un code ? On regarde avec vous.",
  },
  {
    num: '02',
    title: 'On analyse en quelques secondes',
    body: "Notre moteur croise 200 règles déterministes et une IA. Vous obtenez un score de risque clair, avec une explication en français.",
  },
  {
    num: '03',
    title: 'Vous savez quoi faire',
    body: "Un plan d'action concret : ne pas cliquer, appeler votre banque, déposer un signalement, prévenir un proche.",
  },
];

interface TrustBadge {
  icon: LucideIcon;
  title: string;
  detail: string;
}

const TRUST_BADGES: readonly TrustBadge[] = [
  { icon: Lock,         title: 'Contenu non conservé',           detail: 'Vos messages et images ne sont pas stockés' },
  { icon: BadgeCheck,   title: 'Association loi 1901',           detail: 'Gouvernance associative, pas une startup' },
  { icon: ShieldCheck,  title: 'Code source public',              detail: 'Tout le moteur est auditable' },
  { icon: HeartHandshake, title: 'Entraide, pas de business',     detail: "Pas de pub, pas d'algorithme addictif" },
];

const HOME_FAQ = [
  {
    q: "Mon message est-il conservé ?",
    a: "Le contenu brut que vous collez (SMS, email, lien, image) n'est pas conservé. Nous stockons uniquement des métadonnées anonymisées (type d'analyse, score de risque, horodatage) pour améliorer le service et produire des statistiques.",
  },
  {
    q: "L'analyse est-elle fiable ?",
    a: "Le moteur combine 200 règles déterministes et une IA généraliste. Aucun système n'est parfait : en cas de doute, contactez votre banque ou le 33700.",
  },
  {
    q: "C'est vraiment gratuit ?",
    a: "Oui, sans inscription et sans carte bancaire. Le projet est porté par l'association Biscuits IA, financée par dons.",
  },
  {
    q: "J'ai déjà cliqué, que faire ?",
    a: "Changez vos mots de passe immédiatement, prévenez votre banque, déposez plainte sur THÈSE ou au commissariat. Notre guide détaillé liste les 6 étapes.",
  },
];

interface ScamDemo {
  tag: string;
  level: 'Critique' | 'Élevé';
  score: number;
  message: string;
  signals: readonly string[];
  advice: string;
}

const SCAM_DEMOS: readonly ScamDemo[] = [
  {
    tag: 'Faux colis Chronopost',
    level: 'Critique',
    score: 94,
    message:
      "Votre colis est en attente. Des frais de douane de 1,99 € sont requis : chronopost-livraison.info/regler",
    signals: [
      'Domaine créé récemment, hors chronopost.fr',
      'Micro-paiement pour capturer votre carte',
      "Ton d'urgence et lien raccourci",
    ],
    advice:
      "Ne payez jamais de « frais » par SMS. Suivez le colis sur le site officiel du transporteur.",
  },
  {
    tag: 'Faux remboursement bancaire',
    level: 'Critique',
    score: 91,
    message:
      "BANQUE : un débit suspect de 499 € a été détecté. Confirmez ou bloquez : secure-verif-banque.com",
    signals: [
      'Imite votre banque sans la nommer précisément',
      'Peur du débit pour vous faire cliquer vite',
      'Demande vos identifiants sur un faux site',
    ],
    advice:
      "Votre banque ne demande jamais vos codes par lien. Appelez le numéro au dos de votre carte.",
  },
  {
    tag: 'Faux compte Ameli',
    level: 'Élevé',
    score: 82,
    message:
      "Assurance Maladie : un remboursement de 172,40 € est en attente. Mettez à jour vos coordonnées : ameli-remboursement.net",
    signals: [
      'Promesse de remboursement pour appâter',
      'Domaine « ameli-…net » au lieu d’ameli.fr',
      'Formulaire réclamant RIB et pièce d’identité',
    ],
    advice:
      "Connectez-vous vous-même sur ameli.fr en tapant l’adresse. Aucun remboursement ne transite par SMS.",
  },
  {
    tag: 'Faux support technique',
    level: 'Élevé',
    score: 78,
    message:
      "Alerte Microsoft : votre PC est infecté. Appelez immédiatement le 01 84 XX XX XX pour être dépanné.",
    signals: [
      'Fausse alerte pour provoquer la panique',
      'Numéro à appeler tenu par les escrocs',
      'Objectif : prise de contrôle à distance',
    ],
    advice:
      "Microsoft n’affiche jamais de numéro à appeler. Fermez la page, ne composez rien.",
  },
];

export default function HomePage(): React.JSX.Element {
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name: 'Anti-Pépins',
    url: 'https://anti-pepins.biscuits-ia.com',
    logo: 'https://anti-pepins.biscuits-ia.com/logo.webp',
    description:
      'Collectif contre les arnaques en ligne. Association loi 1901, gratuit, sans inscription.',
    parentOrganization: {
      '@type': 'NGO',
      name: 'Biscuits IA',
      url: 'https://biscuits-ia.com/',
    },
    sameAs: ['https://github.com/AlexisTak/Anti-pepins'],
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: HOME_FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <MainLayout>
      <script
        id="organization-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <script
        id="faq-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pb-16 pt-12 sm:pt-20"
        aria-labelledby="hero-heading"
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-32 -z-10 mx-auto h-[420px] max-w-5xl rounded-full bg-brand-100/60 blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Association loi 1901 · Gratuit · Sans inscription
              </div>

              <h1
                id="hero-heading"
                className="text-balance text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl"
              >
                Un message bizarre&nbsp;?
                <br />
                <span className="text-brand-600">On regarde ensemble.</span>
              </h1>

              <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-slate-600">
                Collez le SMS, l&apos;email ou le lien. Notre moteur combine
                200&nbsp;règles et une IA pour vous dire en quelques secondes
                s&apos;il s&apos;agit d&apos;une arnaque — et quoi faire.
              </p>

              {/* Champ d'analyse XXL */}
              <form
                action="/analyze"
                method="GET"
                className="mt-7 max-w-2xl"
                aria-label="Analyse rapide"
              >
                <div className="flex flex-col gap-2 rounded-2xl border-2 border-slate-200 bg-white p-2 shadow-sm transition-shadow focus-within:border-brand-500 focus-within:shadow-md sm:flex-row sm:items-stretch sm:gap-2">
                  <label htmlFor="hero-q" className="sr-only">
                    Message ou lien à analyser
                  </label>
                  <input
                    id="hero-q"
                    type="text"
                    name="q"
                    placeholder="Collez le SMS, l'email ou le lien ici…"
                    className="min-h-12 flex-1 rounded-xl border-0 bg-transparent px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
                    aria-describedby="hero-q-hint"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-700 px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 sm:px-8"
                  >
                    <ScanSearch className="h-5 w-5" aria-hidden="true" />
                    Analyser
                  </button>
                </div>
                <p id="hero-q-hint" className="mt-2 text-sm text-slate-500">
                  Gratuit · Sans inscription · 5 secondes
                </p>
              </form>

              {/* Puces de réassurance */}
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                {[
                  'Contenu brut non conservé',
                  'Compatible malvoyant',
                  'Recommandé par des associations partenaires',
                ].map((label) => (
                  <li key={label} className="flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Aperçu du résultat (screenshot-like) */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md">
                <div
                  aria-hidden="true"
                  className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-brand-200/40 to-signal-200/30 blur-2xl"
                />
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ring-1 ring-black/5">
                  <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    <span className="ml-2 text-xs font-mono text-slate-500">
                      anti-pepins.biscuits-ia.com/analyze
                    </span>
                  </div>
                  <div className="space-y-4 p-5">
                    <div className="flex items-center gap-3 rounded-xl border-2 border-red-200 bg-red-50 p-4">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 text-white"
                      >
                        <AlertOctagon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-red-700">
                          Critique — 92/100
                        </p>
                        <p className="text-sm font-semibold text-red-900">
                          Ne cliquez pas sur ce lien
                        </p>
                      </div>
                    </div>
                    <ul className="space-y-2 text-sm">
                      {[
                        { label: 'Domaine créé il y a 2 jours',     danger: true },
                        { label: 'Imite la Caisse d’Épargne',  danger: true },
                        { label: 'Demande un code SMS',             danger: true },
                        { label: 'Aucun signal positif connu',      danger: false },
                      ].map((s) => (
                        <li
                          key={s.label}
                          className="flex items-center gap-2 text-slate-700"
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              s.danger ? 'bg-red-500' : 'bg-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{s.label}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                      <p className="font-semibold text-slate-900">
                        3 actions immédiates&nbsp;:
                      </p>
                      <ol className="mt-1.5 list-decimal space-y-0.5 pl-4">
                        <li>Ne cliquez pas</li>
                        <li>Appelez votre banque</li>
                        <li>Signalez sur 33700</li>
                      </ol>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST BAR ─────────────────────────────────────────────────── */}
      <section
        aria-label="Garanties"
        className="border-y border-slate-200 bg-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {TRUST_BADGES.map((b) => {
              const Icon = b.icon;
              return (
                <li
                  key={b.title}
                  className="flex items-start gap-3"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {b.title}
                    </p>
                    <p className="text-xs text-slate-500">{b.detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <StatsSection
        stats={[
          { value: 'Communautaire', label: 'Signalements vérifiés' },
          { value: '200',           label: 'Règles de détection' },
          { value: '< 5 s',         label: "Temps d'analyse moyen" },
          { value: '100 %',         label: 'Gratuit et sans inscription' },
        ]}
      />

      {/* ── DÉJÀ PIÉGÉ(E) ? ───────────────────────────────────────────── */}
      <section
        aria-labelledby="victim-heading"
        className="border-t-4 border-amber-300 bg-amber-50 py-12 sm:py-16"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border-2 border-amber-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700"
              >
                <AlertOctagon className="h-6 w-6" />
              </span>
              <div className="flex-1">
                <h2
                  id="victim-heading"
                  className="text-2xl font-bold text-slate-900 sm:text-3xl"
                >
                  Vous avez déjà cliqué&nbsp;?
                </h2>
                <p className="mt-2 text-slate-600">
                  Pas de panique. Voici les 6 gestes à faire dans l&apos;ordre
                  pour limiter les dégâts et porter plainte.
                </p>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <LinkButton href="/deja-clique" variant="primary" size="lg">
                    <div className="mt-3">Voir les 6 étapes</div>
                    <ArrowRight
                      className="h-4 w-4"
                      aria-hidden="true"
                    />
                  </LinkButton>
                  <LinkButton href="tel:33700" variant="outline" size="lg">
                    Appeler le 33700
                  </LinkButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4 FONCTIONNALITÉS ─────────────────────────────────────────── */}
      <section className="bg-white py-16 sm:py-20" aria-labelledby="features-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="features-heading"
            title="Quatre outils, un seul objectif"
            subtitle="Tout est gratuit, sans inscription, et vos données restent en Europe."
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md sm:p-8"
                >
                  <span
                    aria-hidden="true"
                    className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700"
                  >
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="text-xl font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 flex-1 text-slate-600">
                    {feature.description}
                  </p>
                  <Link
                    href={feature.href}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded"
                  >
                    {feature.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── COMMENT ÇA MARCHE ─────────────────────────────────────────── */}
      <section
        className="bg-slate-50 py-16 sm:py-20"
        aria-labelledby="how-heading"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="how-heading"
            title="Comment ça marche&nbsp;?"
            subtitle="Trois étapes. Aucune inscription. Résultat en moins de 5 secondes."
          />
          <ol className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {HOW_STEPS.map((step) => (
              <li
                key={step.num}
                className="relative flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-3 left-6 inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white shadow"
                >
                  {step.num}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── EXEMPLES D'ARNAQUES ───────────────────────────────────────── */}
      <section className="bg-white py-16 sm:py-20" aria-labelledby="demos-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="demos-heading"
            title="Des arnaques bien réelles, décryptées"
            subtitle="Voici comment notre analyse voit passer les pièges les plus courants. Reconnaissez-les avant de cliquer."
          />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {SCAM_DEMOS.map((demo) => {
              const critical = demo.level === 'Critique';
              return (
                <article
                  key={demo.tag}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3">
                    <span className="text-sm font-semibold text-slate-900">
                      {demo.tag}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
                        critical
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                      {demo.level} — {demo.score}/100
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-5">
                    <blockquote className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm italic text-slate-700">
                      « {demo.message} »
                    </blockquote>
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Signaux détectés
                      </p>
                      <ul className="space-y-1.5">
                        {demo.signals.map((s) => (
                          <li
                            key={s}
                            className="flex items-start gap-2 text-sm text-slate-700"
                          >
                            <span
                              aria-hidden="true"
                              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                critical ? 'bg-red-500' : 'bg-amber-500'
                              }`}
                            />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-auto flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>{demo.advice}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="mt-10 text-center">
            <LinkButton href="/analyze" variant="primary" size="lg">
              <ScanSearch className="h-5 w-5" aria-hidden="true" />
              <span className="ml-2">Tester mon propre message</span>
            </LinkButton>
          </div>
        </div>
      </section>

      {/* ── TECH SOUS LE CAPOT ────────────────────────────────────────── */}
      <section className="bg-white py-16" aria-labelledby="tech-heading">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-8 sm:p-12">
            <div className="grid items-center gap-8 md:grid-cols-2">
              <div>
                <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Sous le capot
                </p>
                <h2
                  id="tech-heading"
                  className="text-3xl font-bold text-slate-900 sm:text-4xl"
                >
                  Deux cerveaux, un seul verdict
                </h2>
                <p className="mt-3 text-slate-600">
                  Notre moteur croise un système de règles déterministes
                  (mots-clés, domaines, expéditeurs) et un modèle d&apos;IA
                  entraîné à reconnaître les tournures suspectes. Chaque
                  verdict explique son propre raisonnement.
                </p>
                <ul className="mt-5 space-y-2 text-sm text-slate-700">
                  {[
                    '200+ règles déterministes',
                    'Modèle de langage pour la nuance',
                    'Listes noires partagées avec la communauté',
                    'Code source auditable publiquement',
                  ].map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  <Link
                    href="/transparence"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                  >
                    <FileSearch className="h-4 w-4" aria-hidden="true" />
                    Voir notre page Transparence
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 font-mono text-sm shadow-sm">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-xs text-slate-500">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Exemple de verdict
                </div>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
{`score: 92/100
niveau: CRITIQUE
sources:
  - règle: domaine créé il y a 2 jours
  - règle: imite caisse-epargne.fr
  - règle: demande code SMS
  - ia:   ton d'urgence disproportionné
plan:
  - ne cliquez pas
  - appelez votre banque
  - signalez sur 33700`}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────── */}
      <section
        className="bg-slate-50 py-16 sm:py-20"
        aria-labelledby="faq-heading"
      >
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="faq-heading"
            title="Questions fréquentes"
            align="left"
          />
          <div className="space-y-3">
            {HOME_FAQ.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-slate-200 bg-white p-5 open:shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                  <span>{item.q}</span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 rotate-90 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-8 text-sm text-slate-500">
            Plus de questions&nbsp;?{' '}
            <Link
              href="/faq"
              className="font-semibold text-brand-700 hover:text-brand-800"
            >
              Voir la FAQ complète
            </Link>
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ─────────────────────────────────────────────────── */}
      <section
        className="bg-brand-700 py-16 text-white"
        aria-labelledby="cta-heading"
      >
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2
            id="cta-heading"
            className="text-3xl font-bold sm:text-4xl"
          >
            Vous avez un message suspect sous les yeux&nbsp;?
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
              Analyser maintenant
            </Link>
            <Link
              href="/report"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-white/30 bg-transparent px-6 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              <Megaphone className="h-5 w-5" aria-hidden="true" />
              Signaler une arnaque
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
