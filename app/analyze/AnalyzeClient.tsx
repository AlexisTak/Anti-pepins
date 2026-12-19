// Page d’analyse : formulaire en premier, explications secondaires côté serveur.
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { MainLayout } from "@/components/layout";
import { AnalyzeForm } from "./AnalyzeForm";
import { TableOfContents } from "./TableOfContents";
import {
  HowItWorksSection,
  ReliabilitySection,
  WhatIsCheckedSection,
  TrustPillarsSection,
  ScamExamplesSection,
  TechnologiesSection,
  ComparisonSection,
  FAQSection,
  InternalLinksSection,
} from "./sections";

export default function AnalyzeClient({ imageAvailable = false }: { readonly imageAvailable?: boolean }): React.JSX.Element {
  return (
    <MainLayout>
      <a
        href="#analyze-form"
        className="sr-only z-50 rounded-lg bg-brand-700 px-5 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:ring-4 focus:ring-brand-300"
      >
        Aller au formulaire d’analyse
      </a>

      <div className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-10 sm:px-6 sm:pt-12 sm:pb-16 lg:px-8">
          <div className="max-w-3xl">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand-800">
              <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />
              Analyse gratuite, sans inscription
            </p>
            <h1 className="text-3xl leading-tight font-bold tracking-tight text-slate-900 sm:text-5xl">
              Un message vous paraît suspect&nbsp;?
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-700 sm:text-lg">
              {imageAvailable ? "Collez ce que vous avez reçu ou ajoutez une capture." : "Collez le texte que vous avez reçu."} Ne cliquez pas sur le lien pour le vérifier.
            </p>
            <Link
              href="/deja-clique"
              prefetch={false}
              className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-brand-800 underline underline-offset-4 hover:text-brand-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
            >
              J’ai déjà cliqué ou payé
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
            <section
              id="analyze-form"
              tabIndex={-1}
              className="min-w-0 scroll-mt-24 rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-700"
              aria-labelledby="analyze-form-title"
            >
              <div className="border-b border-slate-200 px-4 py-4 sm:px-6 sm:py-5">
                <h2 id="analyze-form-title" className="text-xl font-bold text-slate-900 sm:text-2xl">
                  Vérifier un contenu
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-700">
                  En cas de doute sur le type de contenu, laissez « Auto ».
                </p>
              </div>
              <AnalyzeForm imageAvailable={imageAvailable} />
            </section>

            <aside className="rounded-2xl border border-brand-200 bg-brand-50 p-4 sm:p-5" aria-labelledby="analyse-conseil">
              <h2 id="analyse-conseil" className="font-bold text-brand-900">Avant d’envoyer</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                Masquez les mots de passe, les codes reçus par SMS et les données personnelles inutiles.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">
                Une analyse peut manquer une arnaque. Vérifiez toute demande d’argent ou de données par un autre moyen.
              </p>
            </aside>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
        <TableOfContents />
      </div>
      <HowItWorksSection />
      <FAQSection />
      <ReliabilitySection />
      <WhatIsCheckedSection />
      <ScamExamplesSection />
      <TrustPillarsSection />
      <TechnologiesSection />
      <ComparisonSection />
      <InternalLinksSection />
    </MainLayout>
  );
}
