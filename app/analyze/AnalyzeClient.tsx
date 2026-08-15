/**
 * Page d'analyse SEO-optimisée - Anti-Pépins
 *
 * Server Component : compose les sections marketing/SEO statiques
 * (sections.tsx) autour du seul bout de page qui a besoin d'hydratation, le
 * formulaire (AnalyzeForm.tsx). Décomposé depuis un unique fichier
 * "use client" de ~960 lignes qui expédiait tout le JS marketing au client
 * pour rien — l'audit de perf de /analyze pointait un LCP à 6,3s, le pire
 * du site, en grande partie à cause de ce bundle client surdimensionné.
 */

import { MainLayout } from "@/components/layout";
import { AnalyzeForm } from "./AnalyzeForm";
import { TableOfContents } from "./TableOfContents";
import {
  HeroSection, TrustBadgesSection, HowItWorksSection, ReliabilitySection,
  WhatIsCheckedSection, TrustPillarsSection, ScamExamplesSection,
  TechnologiesSection, ComparisonSection, FAQSection, InternalLinksSection,
  CTASection,
} from "./sections";

export default function AnalyzeClient(): React.JSX.Element {
  return (
    <MainLayout>
      {/* Skip link pour accessibilité */}
      <a href="#analyze-form" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-brand-700 text-white px-6 py-3 rounded-xl z-50 font-bold shadow-lg focus:ring-4 focus:ring-brand-300">
        Aller au formulaire d&apos;analyse
      </a>

      <TableOfContents />
      <HeroSection />
      <TrustBadgesSection />

      {/* Formulaire */}
      <section id="analyze-form" className="py-16 bg-white" aria-label="Formulaire d'analyse">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl shadow-2xl border-2 border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-6 py-8 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900 text-center">Analysez Votre Contenu Suspect</h2>
              <p className="text-slate-600 text-center mt-2">Collez ci-dessous ce que vous souhaitez vérifier</p>
            </div>
            <AnalyzeForm />
          </div>
        </div>
      </section>

      {/* Sections SEO */}
      <HowItWorksSection />
      <ReliabilitySection />
      <WhatIsCheckedSection />
      <TrustPillarsSection />
      <ScamExamplesSection />
      <TechnologiesSection />
      <ComparisonSection />
      <FAQSection />
      <InternalLinksSection />
      <CTASection />
    </MainLayout>
  );
}
