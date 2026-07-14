import type { Metadata } from 'next';
import Image from 'next/image';
import {
  AlertTriangle,
  Banknote,
  Bell,
  Camera,
  FileText,
  Hand,
  HandHeart,
  Heart,
  Megaphone,
  MessageCircle,
  ScanSearch,
  ShieldCheck,
  Siren,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';

export const metadata: Metadata = {
  title: "Soutien aux victimes — Anti-Pépins",
  description:
    "Vous êtes en train de vous faire arnaquer, ou vous l'avez été ? Voici qui contacter en urgence, comment limiter les dégâts, et où trouver de l'aide.",
  alternates: { canonical: '/support' },
};

interface EmergencyStep {
  step: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const EMERGENCY_STEPS: readonly EmergencyStep[] = [
  {
    step: '1',
    title: 'Arrêtez toute communication',
    description:
      "Cessez immédiatement tout contact avec la personne ou l'organisation suspectée. Ne rappelez pas, ne répondez plus.",
    icon: Hand,
  },
  {
    step: '2',
    title: 'Ne transférez rien',
    description:
      "Ne versez aucun argent, ne donnez aucun code de carte bancaire, aucun mot de passe, aucune information personnelle.",
    icon: XCircle,
  },
  {
    step: '3',
    title: 'Conservez les preuves',
    description:
      "Gardez tous les messages, e-mails, captures d'écran et informations de contact. Ne supprimez rien.",
    icon: Camera,
  },
  {
    step: '4',
    title: 'Signalez rapidement',
    description:
      "Contactez-nous ou appelez les autorités compétentes. Plus vite vous signalez, plus on peut protéger d'autres personnes.",
    icon: Siren,
  },
];

interface SupportService {
  icon: LucideIcon;
  title: string;
  description: string;
  availability: string;
}

const SUPPORT_SERVICES: readonly SupportService[] = [
  {
    icon: Siren,
    title: 'Assistance immédiate',
    description: "Pour les cas urgents en cours : on vous indique les bons réflexes dans l'heure.",
    availability: 'Sous 1 heure',
  },
  {
    icon: ScanSearch,
    title: 'Analyse approfondie',
    description: "On analyse votre cas en détail (message, site, e-mail) et on vous dit quoi faire.",
    availability: 'Sous 24 heures',
  },
  {
    icon: ShieldCheck,
    title: 'Prévention personnalisée',
    description: 'Conseils et outils pour éviter les futures tentatives (alertes, blocages, surveillance).',
    availability: 'Permanent',
  },
  {
    icon: FileText,
    title: 'Aide aux démarches',
    description: "Orientation vers les services légaux, dépôt de plainte, opposition bancaire.",
    availability: 'Sur rendez-vous',
  },
];

interface ResourceItem {
  title: string;
  description: string;
  link: string;
  icon: LucideIcon;
}

const RESOURCES: readonly ResourceItem[] = [
  { title: "Guide d'auto-défense numérique",  description: '10 leçons pour reconnaître et éviter les arnaques.', link: '/resources',  icon: ShieldCheck },
  { title: 'Vérificateur de message',           description: "Vérifiez la fiabilité d'un message ou d'une offre suspecte.", link: '/analyze',  icon: ScanSearch },
  { title: 'Témoignages de victimes',           description: 'Des histoires vraies pour mieux comprendre les arnaques.',         link: '/temoignage', icon: MessageCircle },
  { title: "Parcours d'urgence",                description: "Vous avez déjà cliqué ? Les 6 étapes détaillées.",               link: '/deja-clique', icon: AlertTriangle },
];

interface HelpLine {
  name: string;
  number: string;
  hours: string;
  description: string;
  icon: LucideIcon;
}

const HELP_LINES: readonly HelpLine[] = [
  {
    name: 'Urgence vitale',
    number: '17',
    hours: '24h/24 · 7j/7',
    description: 'Police secours. Si vous êtes en danger immédiat ou si vous êtes victime d\'une agression.',
    icon: Siren,
  },
  {
    name: 'Opposition carte bancaire',
    number: '0 892 705 705',
    hours: '24h/24 · 7j/7',
    description: "Serveur interbancaire. Faites opposition sur vos moyens de paiement en cas de fraude. L'appel est payant : privilégiez le numéro au dos de votre carte.",
    icon: Banknote,
  },
  {
    name: 'SMS frauduleux',
    number: '33700',
    hours: '24h/24 · 7j/7',
    description: 'Numéro gratuit pour signaler les SMS et appels frauduleux.',
    icon: Megaphone,
  },
  {
    name: 'Info Escroqueries',
    number: '0 805 805 817',
    hours: 'Lun-ven 9h-18h30',
    description: "Assistance aux victimes du ministère de l'Intérieur.",
    icon: Bell,
  },
];

export default function SupportPage(): React.JSX.Element {
  return (
    <MainLayout>
      {/* Hero */}
      <section
        className="border-b border-amber-200 bg-amber-50 py-12 sm:py-16"
        aria-labelledby="support-heading"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                <HandHeart className="h-3.5 w-3.5" aria-hidden="true" />
                Soutien aux victimes
              </div>
              <h1
                id="support-heading"
                className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl"
              >
                Vous êtes en train de vous faire arnaquer&nbsp;?
              </h1>
              <p className="mt-4 text-lg text-slate-700">
                Pas de panique. Voici les bons réflexes, les numéros à appeler,
                et les associations qui peuvent vous accompagner.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <LinkButton href="/deja-clique" variant="primary" size="lg">
                  Voir les 6 étapes
                </LinkButton>
                <LinkButton href="/contact" variant="outline" size="lg">
                  Échanger avec un bénévole
                </LinkButton>
              </div>
            </div>
            <div className="flex justify-center">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-amber-200 opacity-30 blur-2xl"
                />
                <Image
                  src="/logo.webp"
                  alt="Anti-Pépins — logo"
                  width={220}
                  height={220}
                  className="relative object-contain"
                  priority={false}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Numéros d'urgence — toujours visibles */}
      <section className="bg-white py-12" aria-labelledby="numbers-heading">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="numbers-heading"
            title="4 numéros à connaître par cœur"
            align="left"
          />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {HELP_LINES.map((h) => {
              const Icon = h.icon;
              return (
                <li key={h.name}>
                  <a
                    href={`tel:${h.number.replace(/\s/g, '')}`}
                    className="group flex items-start gap-4 rounded-xl border-2 border-slate-200 bg-white p-5 transition-shadow hover:border-amber-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 group-hover:bg-amber-200"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">{h.name}</p>
                      <p className="mt-0.5 text-2xl font-bold tabular-nums text-amber-700">
                        {h.number}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{h.hours}</p>
                      <p className="mt-2 text-sm text-slate-600">{h.description}</p>
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Que faire en cas d'arnaque en cours */}
      <section
        className="bg-slate-50 py-16"
        aria-labelledby="emergency-heading"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="emergency-heading"
            title="Que faire en cas d'arnaque en cours&nbsp;?"
            subtitle="Suivez ces 4 étapes cruciales pour vous protéger et limiter les dégâts."
          />
          <ol className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {EMERGENCY_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.step}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-base font-bold text-amber-700"
                    >
                      {step.step}
                    </span>
                    <Icon className="h-7 w-7 text-amber-600" aria-hidden="true" />
                  </div>
                  <h3 className="font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {step.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Services d'assistance */}
      <section className="bg-white py-16" aria-labelledby="services-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="services-heading"
            title="Nos services d'assistance"
            subtitle="Une équipe spécialisée pour chaque type de situation."
          />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {SUPPORT_SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <article
                  key={service.title}
                  className="rounded-2xl border-2 border-brand-200 bg-brand-50 p-8 transition-shadow hover:shadow-md"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-700"
                    >
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700">
                      {service.availability}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-slate-700">{service.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Ressources */}
      <section className="bg-slate-50 py-16" aria-labelledby="resources-heading">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="resources-heading"
            title="Ressources utiles"
            subtitle="Des outils et guides pour renforcer votre protection."
          />
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {RESOURCES.map((resource) => {
              const Icon = resource.icon;
              return (
                <li key={resource.title}>
                  <LinkButton
                    href={resource.link}
                    variant="ghost"
                    className="!flex w-full !h-auto items-center gap-4 !rounded-xl !border-2 !border-slate-200 !bg-white !p-5 !text-left transition-shadow hover:!border-brand-300 hover:!shadow-md"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="flex-1">
                      <span className="block font-bold text-slate-900">
                        {resource.title}
                      </span>
                      <span className="mt-0.5 block text-sm text-slate-600">
                        {resource.description}
                      </span>
                    </span>
                  </LinkButton>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section
        className="bg-amber-700 py-14 text-white"
        aria-labelledby="cta-heading"
      >
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <Heart className="mx-auto mb-4 h-10 w-10 text-amber-200" aria-hidden="true" />
          <h2 id="cta-heading" className="text-3xl font-bold sm:text-4xl">
            Besoin d&apos;aide immédiate&nbsp;?
          </h2>
          <p className="mt-3 text-amber-100">
            Notre collectif est prêt à intervenir. Plus vous agissez
            rapidement, plus on peut vous aider.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <LinkButton href="/contact" variant="primary" size="lg">
              Parler à un bénévole
            </LinkButton>
            <LinkButton href="/deja-clique" variant="outline" size="lg" className="border-white/30 text-white hover:bg-white/10 hover:text-white focus-visible:text-white">
              Voir le parcours d&rsquo;urgence
            </LinkButton>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
