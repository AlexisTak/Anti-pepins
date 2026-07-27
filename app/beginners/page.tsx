// app/beginners/page.tsx
// Guide pour les non-technophiles.
// Vocabulaire simple, phrases courtes, peur d'être perdu adressée frontalement.

import type { Metadata } from 'next';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  Clock,
  Eye,
  Flag,
  Gift,
  Lightbulb,
  Lock,
  Mail,
  Megaphone,
  Phone,
  ScanSearch,
  ShieldCheck,
  Smartphone,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ds/primitives';
import { InfoBox, ExampleCard } from '@/components/AccessibilityInfo';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/beginners`;

export const metadata: Metadata = {
  title: 'Signaler une arnaque : guide pour débutants',
  description:
    "Vous n'êtes pas à l'aise avec l'informatique ? Ce guide vous montre, étape par étape et sans jargon, comment reconnaître une arnaque en ligne et la signaler.",
  openGraph: {
    title: 'Guide débutant : reconnaître et signaler une arnaque — Anti-Pépins',
    description:
      "Étape par étape et sans jargon technique : reconnaître une arnaque, un e-mail d'hameçonnage ou une fraude en ligne, et la signaler en toute sécurité.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Guide débutant : reconnaître et signaler une arnaque — Anti-Pépins',
    description:
      "Étape par étape et sans jargon technique : reconnaître une arnaque, un e-mail d'hameçonnage ou une fraude en ligne, et la signaler en toute sécurité.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: {
      'fr-FR': PAGE_URL,
      fr: PAGE_URL,
    },
  },
};

interface WarningSign {
  icon: LucideIcon;
  title: string;
  desc: string;
}

const WARNING_SIGNS: readonly WarningSign[] = [
  { icon: Clock,   title: 'Urgence',         desc: 'Vous devez agir MAINTENANT ou vous allez perdre quelque chose' },
  { icon: Gift,    title: 'Gain facile',     desc: 'On vous promet de l\'argent ou des cadeaux sans effort' },
  { icon: Lock,    title: 'Secret',          desc: 'On vous demande de ne pas en parler à votre banque' },
  { icon: Wallet,  title: 'Argent',          desc: 'On vous demande de verser de l\'argent ou des codes' },
  { icon: Smartphone, title: 'Lien bizarre', desc: 'Un lien avec plein de lettres bizarres ou de chiffres' },
  { icon: Eye,     title: 'Info personnelle', desc: 'On vous pose beaucoup de questions sur vous' },
];

interface SignalStep {
  num: string;
  title: string;
  desc: string;
  items: readonly string[];
}

const SIGNAL_STEPS: readonly SignalStep[] = [
  {
    num: '1',
    title: 'Préparez votre histoire',
    desc: 'Avant de venir sur le site, rassemblez les informations que vous avez :',
    items: [
      'Le message ou l\'e-mail qu\'on vous a envoyé (gardez-le, ne supprimez rien)',
      'La date (c\'est arrivé quand ?)',
      'Qui dit-il être ? (votre banque, les impôts, Amazon…)',
      'Combien d\'argent on vous a demandé (s\'il y a lieu)',
    ],
  },
  {
    num: '2',
    title: 'Cliquez sur « Signaler une arnaque »',
    desc: 'Allez sur la page principale et cliquez sur le bouton vert. C\'est tout en haut.',
    items: [],
  },
  {
    num: '3',
    title: 'Remplissez le formulaire',
    desc: 'Vous verrez des champs à remplir. Pas de panique :',
    items: [
      'Les champs en gras sont obligatoires',
      'Les champs en gris sont optionnels',
      'Vous pouvez laisser vide ce que vous ne savez pas',
    ],
  },
  {
    num: '4',
    title: 'Cliquez sur « Envoyer »',
    desc: 'Une fois le formulaire rempli, cliquez en bas. Et c\'est fini !',
    items: [
      'Votre nom n\'apparaît jamais publiquement',
      'C\'est gratuit',
      'Aucun email requis pour signaler',
    ],
  },
];

interface QuickQuestion {
  q: string;
  a: string;
}

const QUICK_QUESTIONS: readonly QuickQuestion[] = [
  { q: 'Vous allez vous servir de mes infos ?',   a: 'Non. Vos données ne sont pas revendues. Seule notre équipe de modération y accède lorsque cela est nécessaire au traitement d\'un signalement, conformément à notre politique de confidentialité.' },
  { q: 'Est-ce qu\'on peut me tracer ?',          a: 'Nous ne géolocalisons pas les utilisateurs. Votre adresse IP est conservée temporairement (12 mois) uniquement pour limiter les abus automatisés.' },
  { q: 'Je peux signaler un SMS par SMS ?',      a: 'Pour les SMS malveillants, envoyez le message au 33700 (gratuit, depuis votre téléphone). Sinon, utilisez le formulaire sur ce site.' },
  { q: 'Ça coûte combien ?',                     a: 'C\'est gratuit. Toujours. On n\'a pas besoin d\'argent pour vous aider.' },
];

const BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Guide débutant', item: PAGE_URL },
  ],
};

const HOWTO_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'Comment reconnaître et signaler une arnaque, étape par étape',
  description:
    "Guide simple pour signaler une arnaque en ligne sans jargon technique, en 4 étapes.",
  step: SIGNAL_STEPS.map((s) => ({
    '@type': 'HowToStep',
    position: Number(s.num),
    name: s.title,
    text: [s.desc, ...s.items].join(' '),
  })),
};

export default function HowToReportPage(): React.JSX.Element {
  return (
    <MainLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOWTO_SCHEMA) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_SCHEMA) }}
      />
      <div className="bg-slate-50 py-12">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            as="h1"
            title="Je ne maîtrise pas l'informatique — comment ça marche ?"
            subtitle="Un guide simple, étape par étape, pour signaler une arnaque."
          />

          {/* Section 1 — C'est quoi une arnaque */}
          <section className="mt-12">
            <h2 className="mb-4 text-2xl font-bold text-slate-900">
              C&apos;est quoi une arnaque en ligne&nbsp;?
            </h2>
            <InfoBox variant="help" title="Une arnaque, c'est…" icon={Lightbulb}>
              Un message ou un site qui vous demande de faire quelque chose
              pour vous voler de l&apos;argent ou vos informations
              personnelles. Par exemple&nbsp;:
            </InfoBox>

            <div className="ml-4 space-y-3">
              <ExampleCard
                icon={Mail}
                title="E-mail qui dit « Cliquez ici pour débloquer votre compte »"
                description="C'est généralement une arnaque pour voler vos identifiants"
                example="Cliquez ici pour vérifier votre compte avant blocage définitif !"
              />
              <ExampleCard
                icon={Smartphone}
                title="SMS « Vous avez gagné un iPhone ! »"
                description="Personne ne vous donne de cadeaux gratuits par SMS"
                example="Bravo ! Vous avez remporté un iPhone 15 ! Réclamez votre prix ici"
              />
              <ExampleCard
                icon={Phone}
                title="Appel « Bonjour, c'est le support Microsoft »"
                description="Microsoft n'appelle jamais pour vous dire que votre ordinateur est infecté"
                example="Bonjour, nous avons détecté un virus sur votre ordinateur..."
              />
            </div>
          </section>

          {/* Section 2 — Signes d'alerte */}
          <section className="mt-12">
            <h2 className="mb-4 text-2xl font-bold text-slate-900">
              Comment reconnaître une arnaque&nbsp;?
            </h2>
            <p className="mb-6 text-slate-600">
              Si vous reconnaissez <strong>un seul</strong> de ces signes, c'est
              probablement une arnaque.
            </p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {WARNING_SIGNS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-lg border border-slate-200 bg-white p-4"
                  >
                    <div className="mb-2 flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700"
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="font-bold text-slate-900">{item.title}</h3>
                    </div>
                    <p className="text-sm text-slate-600">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3 — Comment signaler */}
          <section className="mt-12">
            <h2 className="mb-4 text-2xl font-bold text-slate-900">
              Comment signaler, étape par étape&nbsp;?
            </h2>
            <ol className="space-y-4">
              {SIGNAL_STEPS.map((step) => (
                <li
                  key={step.num}
                  className="rounded-lg border-l-4 border-brand-500 bg-brand-50 p-4"
                >
                  <div className="mb-2 flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-700 text-base font-bold text-white"
                    >
                      {step.num}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-slate-700">{step.desc}</p>
                  {step.items.length > 0 ? (
                    <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
                      {step.items.map((item, i) => (
                        <li key={i} className="flex gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>

          {/* Section 4 — Après avoir signalé */}
          <section className="mt-12 mb-12">
            <h2 className="mb-4 text-2xl font-bold text-slate-900">
              Après avoir signalé
            </h2>
            <InfoBox variant="success" title="C'est bon ! Vous avez aidé." icon={CheckCircle2}>
              En signalant, vous aidez à protéger d&apos;autres personnes. Notre
              équipe va analyser votre signalement.
            </InfoBox>

            <div className="mt-6 space-y-3 rounded-lg border-2 border-slate-200 bg-white p-6 text-slate-700">
              <p className="flex items-center gap-2 font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                Pour vous protéger maintenant&nbsp;:
              </p>
              <ul className="space-y-2 pl-4">
                {[
                  ['Ne cliquez pas', 'sur les liens dans le message'],
                  ['Ne donnez pas', 'votre mot de passe ou vos codes bancaires'],
                  ['Bloquez', 'la personne ou le numéro'],
                  ['Si vous avez cliqué', ', changez vos mots de passe et appelez votre banque'],
                ].map(([verb, rest], i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-rose-500" aria-hidden="true">•</span>
                    <span>
                      <strong>{verb}</strong>{rest}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <AlertTriangle className="mr-1 inline h-4 w-4" aria-hidden="true" />
                Si vous avez déjà donné un code ou un mot de passe&nbsp;:
                <LinkButton href="/deja-clique" variant="outline" size="sm" className="ml-2">
                  Voir les 6 étapes
                </LinkButton>
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <LinkButton href="/analyze" variant="primary" size="lg">
                <ScanSearch className="h-5 w-5" aria-hidden="true" />
                Analyser un message suspect
              </LinkButton>
              <LinkButton href="/report" variant="outline" size="lg">
                <Megaphone className="h-5 w-5" aria-hidden="true" />
                Signaler une arnaque
              </LinkButton>
            </div>
          </section>

          {/* Questions rapides */}
          <section className="mt-12 border-t-2 border-slate-300 pt-12">
            <h2 className="mb-6 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <CircleHelp className="h-6 w-6 text-brand-600" aria-hidden="true" />
              Questions rapides
            </h2>

            <div className="space-y-3">
              {QUICK_QUESTIONS.map((item) => (
                <details
                  key={item.q}
                  className="group rounded-xl border border-slate-200 bg-white p-5 open:shadow-sm"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3 font-semibold text-slate-900">
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-brand-600 transition-transform group-open:rotate-90"
                      aria-hidden="true"
                    />
                    {item.q}
                  </summary>
                  <p className="mt-3 pl-7 text-slate-600">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          {/* CTA finale */}
          <section className="mt-12 rounded-xl border-2 border-emerald-200 bg-emerald-50 p-6 text-center">
            <h2 className="mb-3 text-xl font-bold text-slate-900">
              Prêt à signaler&nbsp;?
            </h2>
            <p className="mb-6 text-slate-700">
              Ça prend 5 minutes et ça aide beaucoup.
            </p>
            <LinkButton href="/report" variant="primary" size="lg">
              <Flag className="h-5 w-5" aria-hidden="true" />
              Signaler une arnaque maintenant
            </LinkButton>
          </section>
        </div>
      </div>
    </MainLayout>
  );
}
