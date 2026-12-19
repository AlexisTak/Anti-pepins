import { SITE_URL } from '@/lib/seo/site-url';
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight, BadgeCheck, ChevronDown, FileSearch, HeartHandshake, Lightbulb,
  Megaphone, ShieldCheck,
} from "lucide-react";
import { MainLayout } from "@/components/layout";
import { AnalyzeForm } from "./analyze/AnalyzeForm";
import { isAIVisionConfigured } from "@/lib/analyzer/ai";

const SOCIAL_TITLE = "Anti-Pépins — Analyse de messages suspects";
const DESCRIPTION =
  "Vérifiez un SMS, un e-mail ou un lien suspect. Repérez les signes d’arnaque et découvrez quoi faire, gratuitement et sans compte.";

export const metadata: Metadata = {
  title: { absolute: "Anti-Pépins — Détecteur d’arnaques IA gratuit (SMS, emails, liens)" },
  description: DESCRIPTION,
  openGraph: {
    title: SOCIAL_TITLE,
    description: DESCRIPTION,
    type: "website",
    url: SITE_URL,
    siteName: "Anti-Pépins",
  },
  twitter: { card: "summary_large_image", title: SOCIAL_TITLE, description: DESCRIPTION },
  alternates: { canonical: SITE_URL, languages: { "fr-FR": SITE_URL, fr: SITE_URL } },
};

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700";
const TEXT_LINK = `inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-[#214d39] underline decoration-[#a8b9a2] decoration-2 underline-offset-4 hover:decoration-[#214d39] ${FOCUS}`;

const GUIDES = [
  {
    icon: Megaphone,
    title: "Signaler une arnaque",
    detail: "Trouvez le service compétent selon le type d’arnaque.",
    href: "/report",
    label: "Où signaler ?",
  },
  {
    icon: Lightbulb,
    title: "Reconnaître les pièges",
    detail: "Des guides et des quiz pour retenir les bons réflexes, à votre rythme.",
    href: "/apprendre",
    label: "Voir les guides et quiz",
  },
  {
    icon: HeartHandshake,
    title: "Découvrir l’association",
    detail: "Anti-Pépins est un projet de Biscuits IA, une association loi 1901.",
    href: "/about",
    label: "Qui sommes-nous ?",
  },
] as const;

const STEPS = [
  { title: "Ajoutez le contenu", detail: "Copiez le texte du message. Masquez vos informations personnelles." },
  { title: "Repérez les indices", detail: "L’outil met en évidence des signes comme une demande urgente, un lien douteux ou une demande de code." },
  { title: "Choisissez quoi faire", detail: "Consultez les conseils. Si le doute persiste, joignez l’organisme par un canal officiel." },
] as const;

const EXAMPLES = [
  { title: "Colis en attente", detail: "On vous réclame des frais imprévus. Vérifiez le suivi sur le site du transporteur." },
  { title: "Fausse alerte bancaire", detail: "Un message réclame un code. Appelez votre banque au numéro indiqué sur votre carte ou dans votre application." },
  { title: "Remboursement inattendu", detail: "Le message vous invite à mettre à jour vos données. Ouvrez vous-même votre espace officiel." },
  { title: "Faux support technique", detail: "Une alerte vous demande d’appeler un numéro. Fermez la page et cherchez le support officiel." },
] as const;

const FAQ = [
  {
    q: "L’analyse est-elle fiable ?",
    a: "Elle repère des signes d’arnaque, mais elle peut se tromper ou manquer d’informations. L’absence de signal ne prouve pas qu’un contenu est fiable.",
  },
  {
    q: "Mon message est-il conservé ?",
    a: "Anti-Pépins ne conserve pas d’historique des analyses. Si une vérification externe est activée, le prestataire correspondant peut traiter les informations nécessaires. Consultez la politique de confidentialité.",
  },
  {
    q: "Est-ce gratuit ?",
    a: "Oui, vous pouvez utiliser le service gratuitement, sans créer de compte ni renseigner une carte bancaire.",
  },
  {
    q: "Que faire si j’ai déjà cliqué ?",
    a: "N’utilisez plus le lien. Si vous avez payé ou transmis vos données bancaires, contactez votre banque par ses coordonnées officielles. Le guide « J’ai déjà cliqué ou payé » détaille les démarches selon votre situation.",
  },
] as const;

export default function HomePage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <MainLayout>
      <script
        id="faq-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />

      <section aria-labelledby="home-heading" className="border-b border-[#e7e1d3] bg-[#faf7ee] text-[#17261e]">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-7 sm:px-6 sm:pb-16 sm:pt-12 lg:px-8 lg:pt-16">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#214d39]">
              <BadgeCheck className="size-4 shrink-0" aria-hidden="true" />
              Gratuit, sans compte
            </p>
            <h1 id="home-heading" className="mt-2 text-balance font-heading text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Le réflexe avant de cliquer.
            </h1>
            <p className="mt-3 max-w-2xl text-pretty text-base leading-7 text-[#35473b] sm:mt-4 sm:text-lg sm:leading-8">
              Un SMS, un e-mail ou un lien vous paraît suspect&nbsp;? Vérifiez-le avant de cliquer, de payer ou de donner un code.
            </p>
            <Link href="/deja-clique" className={`mt-2 inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-[#70441f] underline decoration-[#9d663b] underline-offset-4 lg:hidden ${FOCUS}`}>
              <HeartHandshake className="size-5 shrink-0" aria-hidden="true" />
              J’ai déjà cliqué ou payé
            </Link>
          </div>

          <div className="mt-3 grid items-start gap-4 sm:mt-6 sm:gap-6 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
            <section aria-labelledby="verification-heading" className="min-w-0 rounded-2xl border border-[#d6dfd0] bg-white p-3 sm:rounded-3xl sm:p-6">
              <h2 id="verification-heading" className="mb-2 flex items-center gap-2 font-heading text-xl font-bold text-[#143a2d] sm:mb-4 sm:text-2xl">
                <ShieldCheck className="size-6 shrink-0" aria-hidden="true" />
                Vérifier un contenu
              </h2>
              <AnalyzeForm variant="embedded" imageAvailable={isAIVisionConfigured()} />
              <Link href="/analyze" className={`mt-2 ${TEXT_LINK}`}>
                Ouvrir la page d’analyse <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            </section>

            <aside aria-labelledby="help-heading" className="min-w-0 rounded-2xl border border-[#ead4b5] bg-[#fff4e3] p-5 text-[#412c1e] sm:p-6">
              <span className="mb-3 grid size-11 place-items-center rounded-xl bg-white text-[#70441f]" aria-hidden="true">
                <HeartHandshake className="size-6" />
              </span>
              <h2 id="help-heading" className="text-balance font-heading text-xl font-bold tracking-tight sm:text-2xl">
                Vous avez déjà cliqué ou payé&nbsp;?
              </h2>
              <p className="mt-2 leading-7">
                Si vous avez payé ou transmis des données bancaires, appelez votre banque via un numéro officiel.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 lg:flex-col lg:items-start">
                <Link href="/deja-clique" className={`inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-[#70441f] underline decoration-[#9d663b] underline-offset-4 ${FOCUS}`}>
                  <span className="lg:hidden">Voir les gestes à faire</span>
                  <span className="hidden lg:inline">J’ai déjà cliqué ou payé</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
                <a href="https://www.33700.fr/informations-pratiques/signaler-un-message-sms-indesirable/" className={TEXT_LINK}>
                  Signaler un SMS au 33700
                </a>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section aria-labelledby="how-heading" className="border-y border-[#e7e1d3] bg-[#faf7ee] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 id="how-heading" className="font-heading text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Comment ça marche&nbsp;?</h2>
          <ol className="mt-7 grid gap-3 sm:grid-cols-3 sm:gap-5" role="list">
            {STEPS.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <span className="grid size-9 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-950">{index + 1}</span>
                <h3 className="mt-4 font-heading text-lg font-semibold text-slate-950">{step.title}</h3>
                <p className="mt-2 leading-7 text-slate-700">{step.detail}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 flex max-w-4xl items-start gap-2 text-sm leading-6 text-slate-700">
            <FileSearch className="mt-0.5 size-5 shrink-0 text-brand-800" aria-hidden="true" />
            L’outil combine des règles de détection et, lorsqu’elle est disponible, une analyse par IA. Aucun résultat ne garantit qu’un contenu est sûr.
          </p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
            <Link href="/transparence" className={TEXT_LINK}>Comment l’analyse fonctionne <ArrowRight className="size-4" aria-hidden="true" /></Link>
            <Link href="/rgpd" className={TEXT_LINK}>Politique de confidentialité</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="examples-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-12">
          <div>
            <h2 id="examples-heading" className="text-balance font-heading text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Les pièges qu’on voit souvent</h2>
            <p className="mt-3 max-w-md leading-7 text-slate-700">Le conseil le plus utile : ne décidez pas dans l’urgence. Voici quatre cas courants et la bonne façon de vérifier.</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2" role="list">
            {EXAMPLES.map(({ title, detail }) => (
              <li key={title} className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="font-heading font-semibold text-slate-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-700">{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="guides-heading" className="border-y border-[#e7e1d3] bg-[#faf7ee] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 id="guides-heading" className="font-heading text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Aller plus loin</h2>
          <div className="mt-6 grid gap-3 sm:gap-5 md:grid-cols-3">
            {GUIDES.map(({ icon: Icon, title, detail, href, label }) => (
              <article key={href} className="flex min-w-0 flex-col items-start rounded-2xl border border-brand-100 bg-white p-5 sm:p-6">
                <Icon className="size-6 text-brand-800" aria-hidden="true" />
                <h3 className="mt-4 font-heading text-lg font-semibold text-slate-950">{title}</h3>
                <p className="mt-2 flex-1 leading-7 text-slate-700">{detail}</p>
                <Link href={href} className={`mt-3 ${TEXT_LINK}`}>{label}<ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <h2 id="faq-heading" className="font-heading text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Questions fréquentes</h2>
        <div className="mt-6 space-y-3">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group rounded-xl border border-slate-200 bg-white open:bg-slate-50">
              <summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-4 py-3 font-semibold text-slate-950 marker:content-none [&::-webkit-details-marker]:hidden sm:px-5 ${FOCUS}`}>
                {q}
                <ChevronDown className="size-5 shrink-0 text-brand-800 group-open:rotate-180 motion-safe:transition-transform" aria-hidden="true" />
              </summary>
              <p className="px-4 pb-4 leading-7 text-slate-700 sm:px-5">{a}</p>
            </details>
          ))}
        </div>
        <Link href="/faq" className={`mt-4 ${TEXT_LINK}`}>Voir la FAQ complète <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </section>
    </MainLayout>
  );
}
