// app/resources/page.tsx
// Bibliothèque de guides V2. Catégorise les arnaques les plus courantes
// avec un parcours d'urgence en tête.

import type { Metadata } from 'next';
import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building2,
  ChevronRight,
  CreditCard,
  FileWarning,
  Heart,
  HeartHandshake,
  Mail,
  Plane,
  ScanSearch,
  Shield,
  ShoppingCart,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { HelpBox } from '@/components/FormComponents';

const SITE_URL = 'https://anti-pepins.biscuits-ia.com';
const PAGE_URL = `${SITE_URL}/resources`;

export const metadata: Metadata = {
  title: 'Ressources & guides anti-arnaque',
  description:
    "Bibliothèque de guides gratuits pour identifier, éviter et signaler les arnaques en ligne : phishing (hameçonnage), escroqueries sentimentales, faux e-commerce, démarches administratives.",
  openGraph: {
    title: 'Ressources & guides anti-arnaque — Anti-Pépins',
    description:
      "Guides gratuits par type d'arnaque : phishing, arnaques sentimentales, faux e-commerce, démarches administratives. Plus le parcours d'urgence si vous avez déjà cliqué.",
    type: 'website',
    url: PAGE_URL,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ressources & guides anti-arnaque — Anti-Pépins',
    description:
      "Guides gratuits par type d'arnaque : phishing, arnaques sentimentales, faux e-commerce, démarches administratives.",
  },
  alternates: {
    canonical: PAGE_URL,
    languages: {
      'fr-FR': PAGE_URL,
      fr: PAGE_URL,
    },
  },
};

interface GuideItem {
  icon: LucideIcon;
  title: string;
  desc: string;
  href: string;
}

interface GuideCategory {
  title: string;
  icon: LucideIcon;
  guides: readonly GuideItem[];
}

function GuideCard({ icon: Icon, title, desc, href }: Readonly<GuideItem>): React.JSX.Element {
  return (
    <Link
      href={href}
      className="group flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:border-brand-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 group-hover:bg-brand-100"
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900 group-hover:text-brand-700">
          {title}
        </p>
        <p className="mt-0.5 text-sm text-slate-500">{desc}</p>
      </div>
      <ChevronRight
        className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-brand-600"
        aria-hidden="true"
      />
    </Link>
  );
}

const URGENT_STEPS: ReadonlyArray<{ text: React.ReactNode }> = [
  { text: <><strong>Ne fermez pas la page</strong> — prenez une capture d&apos;écran de l&apos;URL et du contenu.</> },
  { text: <><strong>Ne remplissez aucun formulaire</strong> ni mot de passe sur ce site.</> },
  { text: <><strong>Changez vos mots de passe</strong> — en commençant par votre e-mail et votre banque.</> },
  { text: <>Appelez votre banque si vous avez saisi des données bancaires (numéro au dos de la carte).</> },
  { text: <><strong>Activez la double authentification</strong> sur vos comptes importants.</> },
  { text: <>Signalez via notre formulaire ou sur <a href="https://www.cybermalveillance.gouv.fr" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">cybermalveillance.gouv.fr</a>.</> },
];

interface FaqItem {
  q: string;
  a: string;
}

function FaqAccordion({ items }: { readonly items: readonly FaqItem[] }): React.JSX.Element {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <details
          key={item.q}
          className="group rounded-xl border border-slate-200 bg-white p-5 open:shadow-sm"
        >
          <summary className="flex cursor-pointer list-none items-center gap-3 font-semibold text-slate-900">
            <ChevronRight
              className="h-4 w-4 shrink-0 text-brand-600 transition-transform group-open:rotate-90"
              aria-hidden="true"
            />
            {item.q}
          </summary>
          <p className="mt-3 pl-7 text-slate-600 leading-relaxed">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

const GUIDE_CATEGORIES: readonly GuideCategory[] = [
  {
    title: 'Phishing & e-mails frauduleux',
    icon: Mail,
    guides: [
      { icon: Mail,        title: "5 signes qu'un e-mail est frauduleux",    desc: 'Repérer les faux e-mails en 2 minutes', href: '/resources/reconnaitre-email-frauduleux' },
      { icon: Banknote,    title: 'Faux e-mails de banque',                   desc: 'Comment votre banque ne vous contacte jamais', href: '/resources/faux-email-banque' },
    ],
  },
  {
    title: 'Arnaques sentimentales',
    icon: Heart,
    guides: [
      { icon: Heart,    title: 'Sites de rencontres : le script type',      desc: 'Reconnaître un faux profil romantique', href: '/resources/arnaque-sentimentale-faux-profil' },
      { icon: Plane,    title: '« Je suis bloqué à l\'étranger »',          desc: "L'arnaque au billet d'avion expliquée", href: '/resources/arnaque-bloque-etranger' },
    ],
  },
  {
    title: 'Faux sites e-commerce',
    icon: ShoppingCart,
    guides: [
      { icon: ScanSearch, title: 'Vérifier un site en 2 minutes',             desc: 'HTTPS, mentions légales, avis vérifiés', href: '/resources/verifier-site-fiable' },
      { icon: FileWarning, title: 'Colis jamais reçu : que faire ?',          desc: 'Démarches et recours disponibles', href: '/resources/colis-jamais-recu' },
    ],
  },
  {
    title: 'Arnaques administratives',
    icon: Building2,
    guides: [
      { icon: FileWarning, title: 'Faux remboursements impôts / CAF',         desc: "L'État ne demande jamais votre RIB par SMS", href: '/resources/faux-remboursement-impots-caf' },
      { icon: CreditCard,  title: 'Faux avis de contravention',                desc: "Comment identifier l'arnaque ANTAI", href: '/resources/faux-avis-contravention-antai' },
    ],
  },
];

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    q: 'Mon ordinateur a un virus, que faire ?',
    a: "Déconnectez-le d'Internet immédiatement. Ne téléchargez rien, ne cliquez sur aucune popup. Contactez un informaticien professionnel ou Cybermalveillance.gouv.fr.",
  },
  {
    q: "On me demande de l'argent en urgence, est-ce normal ?",
    a: "NON. Les services légitimes (banque, CAF, impôts, police) ne demandent jamais d'argent par virement urgent ou en carte cadeau. Raccrochez et rappelez le numéro officiel.",
  },
  {
    q: "J'ai donné mes coordonnées bancaires, que faire ?",
    a: "Appelez votre banque immédiatement (numéro au dos de la carte). Demandez l'opposition sur vos comptes. Déposez plainte à la gendarmerie ou commissariat avec captures d'écran.",
  },
  {
    q: 'Combien de temps pour être remboursé ?',
    a: "Les arnaques sont rarement récupérables une fois l'argent envoyé. Si vous avez payé par carte bancaire, la banque peut parfois faire un chargeback dans les 60 jours. Agissez vite.",
  },
  {
    q: 'Comment empêcher les escrocs de me rappeler ?',
    a: "Bloquez le numéro (appuyez sur le numéro → Bloquer dans votre téléphone). Signalez le numéro au 33700 (SMS frauduleux). Ne rappelez jamais un numéro inconnu.",
  },
];

const FAQ_URGENT: readonly FaqItem[] = [
  {
    q: "Qu'est-ce qu'un parcours d'urgence ?",
    a: "C'est la liste des 6 gestes à faire dans l'ordre si vous avez déjà cliqué. Disponible en page d'accueil et sur /deja-clique.",
  },
  {
    q: "À qui m'adresser si je suis victime ?",
    a: "Banque (opposition), 33700 (SMS frauduleux), 17 (urgence), 0 805 805 817 (Info Escroqueries), 116 006 (aide aux victimes), 3919 (violences femmes info). Voir /support pour la liste complète.",
  },
];

const BREADCRUMB_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Ressources & guides', item: PAGE_URL },
  ],
};

const COLLECTION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'Ressources & guides — Anti-Pépins',
  description:
    "Bibliothèque de guides gratuits pour identifier, éviter et signaler les arnaques en ligne.",
  url: PAGE_URL,
  hasPart: GUIDE_CATEGORIES.flatMap((cat) =>
    cat.guides.map((g) => ({
      '@type': 'CreativeWork',
      name: g.title,
      description: g.desc,
      url: `${SITE_URL}${g.href}`,
    })),
  ),
};

export default function ResourcesPage(): React.JSX.Element {
  return (
    <MainLayout>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(COLLECTION_SCHEMA) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BREADCRUMB_SCHEMA) }}
      />
      {/* Hero */}
      <section
        className="border-b border-slate-200 bg-slate-900 py-14 text-white"
        aria-labelledby="resources-heading"
      >
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-200">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Bibliothèque de guides
          </div>
          <h1 id="resources-heading" className="text-4xl font-bold sm:text-5xl">
            Ressources & guides
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-300">
            Tout ce qu&apos;il vous faut pour identifier, éviter et signaler
            les arnaques en ligne. Gratuit, sans inscription.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">

        {/* BLOC 1 — Urgence */}
        <section aria-labelledby="urgence-heading">
          <h2
            id="urgence-heading"
            className="mb-6 flex items-center gap-2 text-2xl font-bold text-red-700"
          >
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            Vous avez déjà cliqué sur un lien suspect&nbsp;?
          </h2>
          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-5">
            <HelpBox title="Actions immédiates dans les 10 premières minutes" variant="warning" icon={AlertTriangle}>
              <ol className="ml-1 list-decimal space-y-2 pl-5">
                {URGENT_STEPS.map((s, i) => (
                  <li key={i} className="text-amber-900">{s.text}</li>
                ))}
              </ol>
            </HelpBox>
            <div className="mt-4 text-center">
              <LinkButton href="/deja-clique" variant="primary" size="lg">
                Voir les 6 étapes détaillées
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          </div>
        </section>

        {/* BLOC 2 — Outils rapides */}
        <section aria-labelledby="outils-heading">
          <h2 id="outils-heading" className="mb-6 text-2xl font-bold text-slate-900">
            Nos outils
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <GuideCard icon={ScanSearch}    title="Analyser un message suspect" desc="URL, e-mail, SMS ou numéro de téléphone" href="/analyze" />
            <GuideCard icon={FileWarning}   title="Signaler une arnaque"        desc="Anonyme, sans inscription, en 3 minutes" href="/report" />
            <GuideCard icon={HeartHandshake} title="Trouver de l'aide"           desc="Associations et services spécialisés" href="/support" />
            <GuideCard icon={Shield}        title="J'ai déjà cliqué"            desc="Les 6 étapes à suivre immédiatement" href="/deja-clique" />
          </div>
        </section>

        {/* BLOC 3 — Guides par catégorie */}
        <section aria-labelledby="guides-heading">
          <h2 id="guides-heading" className="mb-8 text-2xl font-bold text-slate-900">
            Identifier une arnaque — guides par type
          </h2>
          <div className="space-y-10">
            {GUIDE_CATEGORIES.map((cat) => {
              const CatIcon = cat.icon;
              return (
                <div key={cat.title}>
                  <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
                    <CatIcon className="h-5 w-5 text-brand-600" aria-hidden="true" />
                    {cat.title}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {cat.guides.map((g) => (
                      <GuideCard key={g.title} {...g} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* BLOC 4 — Autorités */}
        <section aria-labelledby="autorites-heading">
          <h2 id="autorites-heading" className="mb-6 text-2xl font-bold text-slate-900">
            Contacter les autorités
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <a
              href="https://www.signal-spam.fr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-xl border-2 border-blue-200 bg-blue-50 p-5 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Mail className="h-6 w-6 shrink-0 text-blue-700" aria-hidden="true" />
              <div>
                <p className="font-bold text-blue-900">Signal Spam</p>
                <p className="mt-0.5 text-sm text-blue-700">
                  Signaler un spam ou un phishing aux autorités françaises
                </p>
              </div>
            </a>
            <a
              href="https://www.cybermalveillance.gouv.fr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-xl border-2 border-blue-200 bg-blue-50 p-5 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Shield className="h-6 w-6 shrink-0 text-blue-700" aria-hidden="true" />
              <div>
                <p className="font-bold text-blue-900">Cybermalveillance.gouv.fr</p>
                <p className="mt-0.5 text-sm text-blue-700">
                  Assistance officielle aux victimes de cybercriminalité
                </p>
              </div>
            </a>
            <a
              href="sms:33700"
              className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              <Smartphone className="h-6 w-6 shrink-0 text-slate-700" aria-hidden="true" />
              <div>
                <p className="font-bold text-slate-900">SMS frauduleux&nbsp;: 33700</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  Transférez le SMS suspect au 33700 — gratuit, tous opérateurs
                </p>
              </div>
            </a>
            <a
              href="tel:0805805817"
              className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              <Banknote className="h-6 w-6 shrink-0 text-slate-700" aria-hidden="true" />
              <div>
                <p className="font-bold text-slate-900">Info Escroqueries</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  0 805 805 817 — gratuit, lun-ven 9h–18h30
                </p>
              </div>
            </a>
          </div>
        </section>

        {/* BLOC 5 — FAQ */}
        <section aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="mb-6 text-2xl font-bold text-slate-900">
            Questions fréquentes
          </h2>
          <FaqAccordion items={FAQ_ITEMS} />
        </section>

        {/* BLOC 6 — Formation */}
        <section aria-labelledby="formation-heading">
          <h2 id="formation-heading" className="mb-6 text-2xl font-bold text-slate-900">
            Se former
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <GuideCard icon={ScanSearch}  title="Quiz — Testez vos connaissances" desc="Sauriez-vous repérer une arnaque ?" href="/quiz" />
            <GuideCard icon={HeartHandshake} title="Guide pour les débutants"         desc="Pas à pas, sans jargon technique" href="/beginners" />
          </div>
        </section>

        {/* CTA final */}
        <section className="rounded-2xl border-2 border-brand-200 bg-brand-50 p-8 text-center">
          <h2 className="mb-3 text-2xl font-bold text-slate-900">
            Vous ne trouvez pas votre réponse&nbsp;?
          </h2>
          <p className="mb-6 text-slate-700">
            Écrivez-nous, ou consultez les associations spécialisées qui
            accompagnent les victimes.
          </p>
          <LinkButton href="/contact" variant="primary" size="lg">
            Nous contacter
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        </section>
      </div>
    </MainLayout>
  );
}
