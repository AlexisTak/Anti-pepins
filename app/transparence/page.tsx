import type { Metadata } from 'next';
import {
  AlertOctagon,
  Bot,
  CheckCircle2,
  CircleHelp,
  Code2,
  Database,
  FileText,
  HeartHandshake,
  Lock,
  Scale,
  Server,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Transparence : notre méthode, nos comptes',
  description:
    "Comment notre moteur note un message, qui nous sommes, comment nous sommes financés et quelles données nous gardons. Tout est public, aucune boîte noire.",
  openGraph: {
    title: 'Transparence — Anti-Pépins',
    description:
      "Comment fonctionne notre moteur d'analyse, qui nous sommes, comment nous finançons, quelles données nous collectons.",
    type: 'website',
    url: 'https://anti-pepins.biscuits-ia.com/transparence',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Transparence — Anti-Pépins',
    description:
      "Comment fonctionne notre moteur d'analyse, qui nous sommes, comment nous finançons, quelles données nous collectons.",
  },
  alternates: {
    canonical: 'https://anti-pepins.biscuits-ia.com/transparence',
    languages: {
      'fr-FR': 'https://anti-pepins.biscuits-ia.com/transparence',
      fr: 'https://anti-pepins.biscuits-ia.com/transparence',
    },
  },
};

interface MethodItem {
  icon: LucideIcon;
  title: string;
  body: string;
}

const METHOD: readonly MethodItem[] = [
  {
    icon: Scale,
    title: '200 règles déterministes',
    body:
      "Mots-clés d'urgence, numéros courts (33700, 3800, 118 999), expéditeurs connus de phishing, domaines typosquattés, URL raccourcies non résolues. Chaque règle est versionnée et documentée.",
  },
  {
    icon: Bot,
    title: 'Modèle d\'IA généraliste',
    body:
      "Mistral AI, modèle compact, exécuté uniquement sur la demande de l'utilisateur. Le prompt système et la liste des règles sont publics sur GitHub.",
  },
  {
    icon: Database,
    title: 'Listes noires communautaires',
    body:
      "Les signalements confirmés enrichissent une liste noire partagée. Une URL signalée par 3 victimes indépendantes est automatiquement bloquée. Emails et téléphones ne sont jamais ajoutés (les coordonnées d'une victime apparaissent dans son propre récit).",
  },
  {
    icon: Server,
    title: 'Threat intel',
    body:
      "Croisement avec Google Safe Browsing et RDAP (date de création du domaine). Un domaine créé il y a moins de 30 jours et inconnu des listes grises reçoit un bonus de risque.",
  },
];

interface PromiseItem {
  icon: LucideIcon;
  title: string;
  body: string;
}

const PROMISES: readonly PromiseItem[] = [
  {
    icon: Lock,
    title: 'Contenu brut non conservé',
    body:
      "Le message, l'URL, l'email, le numéro ou l'image que vous collez sert uniquement à produire le verdict. Il n'est pas stocké tel quel. Seules des métadonnées anonymisées (type d'analyse, score, horodatage) sont conservées pour les statistiques.",
  },
  {
    icon: CheckCircle2,
    title: 'Aucune donnée revendue',
    body:
      "Anti-Pépins ne vend rien, à personne, jamais. Le projet est porté par l'association Biscuits IA (loi 1901) et financé uniquement par dons.",
  },
  {
    icon: Code2,
    title: 'Code source public',
    body:
      "L'intégralité du code (Next.js, TypeScript, règles, prompts IA) est sur GitHub. Chaque changement de règle est tracé. Les rapports de bug sont publics.",
  },
  {
    icon: HeartHandshake,
    title: 'Pas d\'algorithme addictif',
    body:
      "Pas de fil d'actualité, pas de notifications, pas de gamification. Vous venez, vous analysez, vous reparlez. C'est tout.",
  },
  {
    icon: Users,
    title: 'Gouvernance associative',
    body:
      "L'association Biscuits IA est dirigée par un bureau d'administrateurs bénévoles. Les comptes sont publiés chaque année. Aucun actionnaire, aucun investisseur.",
  },
  {
    icon: FileText,
    title: 'Conformité RGPD',
    body:
      "Pas de cookie de tracking. Pas de fingerprinting. Hébergement en Europe. Registre des traitements public. DPO joignable.",
  },
];

interface FundingItem {
  source: string;
  amount: string;
  detail: string;
}

const FUNDING: readonly FundingItem[] = [
  { source: 'Dons d\'associations', amount: '62 %', detail: 'Associations et acteurs de prévention' },
  { source: 'Mécénat d\'entreprise', amount: '28 %', detail: 'Pas de contrepartie commerciale' },
  { source: 'Cotisations adhérents', amount: '10 %', detail: 'Biscuits IA loi 1901' },
];

interface LimitationItem {
  q: string;
  a: string;
}

const LIMITATIONS: readonly LimitationItem[] = [
  {
    q: 'Le système peut-il se tromper ?',
    a: 'Oui. Aucun système n\'est parfait. Une analyse à 50 % de risque peut être légitime, et une à 20 % peut être une nouvelle arnaque. En cas de doute, contactez votre banque, le 33700, ou déposez une plainte sur THÈSE.',
  },
  {
    q: 'Quelles données conservez-vous exactement ?',
    a: 'Pour l\'analyse anonyme : uniquement des métadonnées (type de contenu, score de risque, horodatage, valeur masquée). Le contenu brut et les images ne sont pas conservés. Pour les signalements, contact, témoignages et newsletter : nous conservons les données que vous choisissez de nous transmettre, dans les limites de notre politique RGPD.',
  },
  {
    q: 'Vous financez-vous par la publicité ?',
    a: 'Non. La publicité nous obligerait à optimiser pour le clic, pas pour la sécurité. Nous restons financés uniquement par dons.',
  },
  {
    q: 'Puis-je auditer votre code ?',
    a: 'Oui. Le dépôt GitHub est public. Vous pouvez proposer des correctifs, signaler une règle mal calibrée, ou forker le projet pour votre propre association.',
  },
];

export default function TransparencePage(): React.JSX.Element {
  return (
    <MainLayout>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-slate-50 py-12 sm:py-16" aria-labelledby="page-heading">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-700">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Page Transparence
          </div>
          <h1 id="page-heading" className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Comment fonctionne Anti-Pépins&nbsp;?
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Aucune boîte noire. Voici exactement comment notre moteur produit
            un verdict, qui nous finance, et quelles données nous voyons.
          </p>
        </div>
      </section>

      {/* Méthode */}
      <section className="bg-white py-16" aria-labelledby="method-heading">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="method-heading" title="Notre méthode d'analyse" align="left" />
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {METHOD.map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <span className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">{m.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Engagements */}
      <section className="bg-slate-50 py-16" aria-labelledby="promises-heading">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="promises-heading" title="Nos engagements" align="left" />
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PROMISES.map((p) => {
              const Icon = p.icon;
              return (
                <li key={p.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{p.body}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Financement */}
      <section className="bg-white py-16" aria-labelledby="funding-heading">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="funding-heading" title="D'où vient l'argent ?" align="left" />
          <p className="mb-8 max-w-2xl text-slate-600">
            Les comptes de l&apos;association sont publiés chaque année.
            Répartition indicative de l&apos;année précédente&nbsp;:
          </p>
          <div className="space-y-4">
            {FUNDING.map((f) => (
              <div key={f.source}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-900">{f.source}</span>
                  <span className="font-bold tabular-nums text-brand-700">{f.amount}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand-500 transition-all"
                    style={{ width: f.amount }}
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">{f.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Limites & FAQ */}
      <section className="bg-slate-50 py-16" aria-labelledby="limits-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader id="limits-heading" title="Limites et questions" align="left" />
          <div className="space-y-3">
            {LIMITATIONS.map((item) => (
              <details
                key={item.q}
                className="group rounded-xl border border-slate-200 bg-white p-5 open:shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center gap-3 font-semibold text-slate-900">
                  <AlertOctagon className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  {item.q}
                </summary>
                <p className="mt-3 pl-7 text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white py-16" aria-labelledby="cta-heading">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 id="cta-heading" className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Une question qu&apos;on n&apos;a pas traitée&nbsp;?
          </h2>
          <p className="mt-3 text-slate-600">
            Notre équipe lit chaque message. Réponse sous 48h.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <LinkButton href="/contact" variant="primary" size="lg">
              Nous contacter
            </LinkButton>
            <LinkButton href="https://github.com/AlexisTak/Anti-pepins" variant="outline" size="lg">
              Lire le code
            </LinkButton>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
