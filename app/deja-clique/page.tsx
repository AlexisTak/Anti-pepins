import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AlertOctagon,
  ArrowRight,
  Banknote,
  Building2,
  CircleHelp,
  Clock,
  CreditCard,
  FileText,
  KeyRound,
  Phone,
  ShieldAlert,
  Siren,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { ActionPlan, PHONE_17 } from '@/components/ds';
import type { ActionStep } from '@/components/ds';
import Script from 'next/script';
import { buildHowToSchema } from './howto-schema';

export const metadata: Metadata = {
  title: 'J\'ai déjà cliqué — que faire ? Les 6 étapes immédiates',
  description:
    "Vous avez cliqué sur un lien de phishing ou d'arnaque ? Voici les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
  openGraph: {
    title: "J'ai déjà cliqué — que faire ? — Anti-Pépins",
    description:
      "Après un clic sur un lien frauduleux : les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/deja-clique',
  },
  twitter: {
    card: 'summary_large_image',
    title: "J'ai déjà cliqué — que faire ? — Anti-Pépins",
    description:
      "Après un clic sur un lien frauduleux : les 6 gestes à faire dans l'ordre pour limiter les dégâts, prévenir votre banque et porter plainte.",
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/deja-clique',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/deja-clique',
      fr: 'https://anti-pepins.biscuits-ia.com/deja-clique',
    },
  },
};

interface EmergencyStep {
  num: string;
  title: string;
  body: string;
  icon: LucideIcon;
  cta: { label: string; href: string; external?: boolean } | null;
  timing: string;
  critical: boolean;
}

const STEPS: readonly EmergencyStep[] = [
  {
    num: '01',
    title: 'Coupez Internet et ne faites plus rien',
    body:
      "Si vous avez entré un mot de passe ou un code, votre session est compromise. Déconnectez-vous du Wi-Fi et fermez la page. Ne cliquez sur aucun autre lien, ne rappelez pas le numéro qui s'affiche.",
    icon: ShieldAlert,
    cta: null,
    timing: 'Immédiat',
    critical: true,
  },
  {
    num: '02',
    title: 'Changez les mots de passe critiques',
    body:
      "Depuis un autre appareil (téléphone d'un proche, autre ordinateur), changez le mot de passe de : boîte mail (en priorité), banque, comptes liés (Amazon, impôts, CAF, Ameli). Activez la double authentification partout où c'est possible.",
    icon: KeyRound,
    cta: { label: 'Guide mots de passe', href: 'https://biscuits-ia.com/blog' },
    timing: 'Dans l\'heure',
    critical: true,
  },
  {
    num: '03',
    title: 'Appelez votre banque',
    body:
      "Si vous avez donné un code SMS, un IBAN, un numéro de carte : appelez d'abord le numéro au dos de votre carte bancaire. En dehors des horaires de votre banque, utilisez le serveur interbancaire d'opposition au 0 892 705 705 (appel payant, 24h/24). Faites opposition sur les transactions suspectes.",
    icon: Banknote,
    cta: { label: '0 892 705 705 (payant)', href: 'tel:0892705705' },
    timing: 'Dans l\'heure',
    critical: true,
  },
  {
    num: '04',
    title: 'Transférez le SMS au 33700',
    body:
      "Si c'est un SMS, transférez-le au 33700 (gratuit). Le 33700 bloque le numéro pour tous les abonnés des opérateurs français et signale les fraudeurs aux autorités.",
    icon: Phone,
    cta: { label: 'Transférer au 33700', href: 'sms:33700' },
    timing: 'Dans la journée',
    critical: false,
  },
  {
    num: '05',
    title: 'Déposez plainte',
    body:
      "En ligne sur la plateforme THÈSE (cybermalveillance.gouv.fr) ou au commissariat / à la gendarmerie. Munissez-vous de captures d'écran, du message reçu, de l'URL suspecte, et des éventuelles références de paiement.",
    icon: FileText,
    cta: { label: 'Aller sur THÈSE', href: 'https://www.cybermalveillance.gouv.fr/' },
    timing: 'Sous 48h',
    critical: false,
  },
  {
    num: '06',
    title: 'Signalez sur Anti-Pépins',
    body:
      "Votre signalement enrichit la liste noire communautaire. Vous protégez ainsi des centaines d'autres personnes contre la même arnaque. 3 minutes suffisent.",
    icon: Siren,
    cta: { label: 'Faire un signalement', href: '/report' },
    timing: 'Dans la semaine',
    critical: false,
  },
];

interface HelpResource {
  icon: LucideIcon;
  title: string;
  phone: string;
  hours: string;
  description: string;
}

const HELP_LINES: readonly HelpResource[] = [
  {
    icon: Banknote,
    title: 'Opposition carte bancaire',
    phone: '0 892 705 705',
    hours: '24h/24 · 7j/7',
    description: "Serveur interbancaire. Faites opposition immédiatement en cas de transaction frauduleuse. L'appel est payant : privilégiez le numéro au dos de votre carte.",
  },
  {
    icon: Phone,
    title: '33700 — SMS frauduleux',
    phone: '33700',
    hours: '24h/24 · 7j/7',
    description: 'Numéro gratuit pour signaler les SMS et appels frauduleux.',
  },
  {
    icon: Building2,
    title: 'Info Escroqueries',
    phone: '0 805 805 817',
    hours: 'Du lundi au vendredi, 9h-18h30',
    description: "Plateforme d'assistance aux victimes du ministère de l'Intérieur.",
  },
  {
    icon: CreditCard,
    title: 'Votre banque',
    phone: 'Numéro au dos de votre carte',
    hours: 'Variable',
    description: 'Premier réflexe : appelez le numéro figurant au dos de votre carte bancaire.',
  },
];

interface FAQItem {
  q: string;
  a: string;
}

const FAQ: readonly FAQItem[] = [
  {
    q: "J'ai donné mon code SMS mais je n'ai pas encore perdu d'argent. C'est grave ?",
    a: "Oui, très. Le code SMS sert à valider une opération bancaire. Le fraudeur peut l'utiliser dans les minutes qui suivent. Appelez le numéro au dos de votre carte bancaire, ou en dehors des horaires le serveur interbancaire au 0 892 705 705 (payant).",
  },
  {
    q: "Je n'ai donné que mon adresse email. C'est dangereux ?",
    a: "C'est moins grave, mais les fraudeurs utilisent votre email pour des tentatives de phishing ciblées. Changez le mot de passe de votre boîte mail et activez la double authentification.",
  },
  {
    q: "Le site avait l'air officiel. Comment j'aurais pu savoir ?",
    a: "Les arnaques imitent très bien les vrais sites. Un bon indice : vérifiez l'URL dans la barre d'adresse (sigles bizarres, fautes). En cas de doute, ne cliquez pas — appelez directement l'organisme.",
  },
  {
    q: "J'ai honte. Je devrais quand même signaler ?",
    a: "Oui, absolument. Les arnaqueurs comptent sur la honte pour que les victimes ne parlent pas. En signalant, vous aidez les autres. Aucune victime ne sera jugée.",
  },
];

export default function DejaCliquePage(): React.JSX.Element {
  const actionSteps: ActionStep[] = STEPS.map((s) => ({
    text: s.body,
    cta: s.cta
      ? {
          label: s.cta.label,
          href: s.cta.href,
          external:
            s.cta.external ??
            (s.cta.href.startsWith('http') ||
              s.cta.href.startsWith('tel:') ||
              s.cta.href.startsWith('sms:')),
        }
      : undefined,
  }));

  const howToSchema = buildHowToSchema(STEPS.map((s) => ({ title: s.title, body: s.body })));

  return (
    <MainLayout>
      <Script
        id="howto-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
      {/* Hero — bandeau d'urgence sobre */}
      <section
        className="border-b-4 border-amber-300 bg-amber-50 py-12 sm:py-16"
        aria-labelledby="page-heading"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Parcours d&apos;urgence · 6 étapes
          </div>
          <h1
            id="page-heading"
            className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl"
          >
            Vous avez déjà cliqué&nbsp;?
            <br />
            <span className="text-amber-700">Voici les 6 étapes à suivre.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-700">
            Pas de panique. Suivez ces étapes dans l&apos;ordre. Chaque
            minute compte mais vous avez le temps d&apos;agir correctement.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={`tel:${PHONE_17}`}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-red-700 px-6 text-base font-bold text-white shadow-sm hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
            >
              <Phone className="h-5 w-5" aria-hidden="true" />
              Urgence vitale&nbsp;? 17
            </a>
            <a
              href={`tel:0892705705`}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md border-2 border-amber-300 bg-white px-6 text-base font-semibold text-amber-900 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
            >
              <Banknote className="h-5 w-5" aria-hidden="true" />
              Opposition bancaire&nbsp;: 0 892 705 705
            </a>
          </div>
        </div>
      </section>

      {/* Plan d'action numéroté */}
      <section className="bg-white py-16" aria-labelledby="steps-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="steps-heading"
            title="Les 6 étapes, dans l'ordre"
            subtitle="L'ordre est important. Les étapes 1 à 3 limitent les dégâts immédiats."
            align="left"
          />

          {/* Aperçu rapide : cards horizontales */}
          <ol className="mb-12 space-y-4">
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <li
                  key={s.num}
                  className={`flex flex-col gap-3 rounded-2xl border-2 p-5 sm:flex-row sm:items-start ${
                    s.critical
                      ? 'border-red-200 bg-red-50'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3 sm:flex-col sm:items-center sm:gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white ${
                        s.critical ? 'bg-red-700' : 'bg-brand-600'
                      }`}
                      aria-hidden="true"
                    >
                      {s.num}
                    </span>
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                        s.critical ? 'bg-red-100 text-red-700' : 'bg-brand-50 text-brand-700'
                      }`}
                      aria-hidden="true"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">
                        {s.title}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          s.critical
                            ? 'bg-red-100 text-red-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {s.timing}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700">
                      {s.body}
                    </p>
                    {s.cta ? (
                      <Link
                        href={s.cta.href}
                        target={s.cta.external ? '_blank' : undefined}
                        rel={s.cta.external ? 'noopener noreferrer' : undefined}
                        className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded px-3 py-1"
                      >
                        {s.cta.label}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Plan d'action V2 (version design system) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2">
            <ActionPlan steps={actionSteps} title="Résumé rapide à imprimer" />
          </div>
        </div>
      </section>

      {/* Numéros utiles */}
      <section className="bg-slate-50 py-16" aria-labelledby="help-heading">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="help-heading" title="Numéros à connaître" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {HELP_LINES.map((h) => {
              const Icon = h.icon;
              return (
                <a
                  key={h.title}
                  href={`tel:${h.phone.replace(/\s/g, '')}`}
                  className="group flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white group-hover:bg-brand-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-900">{h.title}</h3>
                    <p className="mt-0.5 text-2xl font-bold tabular-nums text-brand-700">
                      {h.phone}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{h.hours}</p>
                    <p className="mt-2 text-sm text-slate-600">{h.description}</p>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-white py-16" aria-labelledby="faq-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="faq-heading" title="Vos questions" align="left" />
          <div className="space-y-3">
            {FAQ.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-slate-200 bg-white p-5 open:shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                  <span className="flex items-center gap-2">
                    <CircleHelp
                      className="h-4 w-4 shrink-0 text-brand-600"
                      aria-hidden="true"
                    />
                    {item.q}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 rotate-90 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 pl-6 text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="bg-brand-700 py-12 text-white" aria-labelledby="cta-heading">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <AlertOctagon className="mx-auto mb-4 h-10 w-10 text-amber-300" aria-hidden="true" />
          <h2 id="cta-heading" className="text-2xl font-bold sm:text-3xl">
            Vous avez terminé les 6 étapes&nbsp;?
          </h2>
          <p className="mt-3 text-brand-100">
            Aidez la communauté en signalant l&apos;arnaque. 3 minutes.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <LinkButton href="/report" variant="primary" size="lg">
              Faire un signalement
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
            <Link
              href="/analyze"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-md border-2 border-white/30 px-6 text-base font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-brand-700"
            >
              Analyser un autre message
            </Link>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
