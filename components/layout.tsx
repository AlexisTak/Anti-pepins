// components/layout.tsx
// Layout principal V2 — Institutional Tech.
// - Header sticky avec nav à 4 entrées + dropdown "Apprendre" (md+)
// - Burger md- (768 px) au lieu de lg-
// - Footer 4 colonnes : Navigation / Légal / Communauté / À propos
// - Bouton flottant unique (HelpWidget) — plus de doublon Signaler/Aide
//
// ⚠️ Ce module n'a volontairement PAS de directive `"use client"`. Footer,
// MainLayout, SectionHeader et StatsSection sont du balisage statique : rendus
// depuis une page serveur ils ne coûtent aucun JavaScript et ne s'hydratent
// pas. Les seules parties interactives sont réexportées depuis des modules
// clients dédiés (`site-header.tsx`, `help-widget-mount.tsx`).
// Ne pas remettre `"use client"` ici : la directive s'applique au module
// entier et ramènerait tout le layout dans le bundle client.

import React from "react";
import Link from "next/link";
import { ShieldCheck, Mail } from "lucide-react";
import { Header } from "@/components/site-header";
import { HelpWidgetMount } from "@/components/help-widget-mount";

export { Header };
export type { HeaderProps } from "@/components/site-header";

interface StatItem {
  readonly value: string;
  readonly label: string;
}

export interface FooterProps {
  readonly logoText?: string;
}

export interface SectionHeaderProps {
  readonly id?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly align?: "left" | "center";
  /**
   * Niveau du titre rendu. `h2` par défaut : le composant sert d'en-tête de
   * section. Passer `as="h1"` quand il tient lieu de titre de page (pages
   * légales, /contact, /quiz…), sinon la page n'a aucun H1.
   */
  readonly as?: "h1" | "h2" | "h3";
}

const FOOTER_NAV = {
  // Pages piliers du cocon sémantique (lib/seo/cocon). Présentes dans le
  // footer de chaque page : c'est ce qui les place à un clic de l'accueil pour
  // un crawler, sans alourdir la navigation principale.
  verifier: [
    { name: "Détecteur d'arnaque", href: "/detecteur-arnaque" },
    { name: "Vérifier un SMS", href: "/verifier-sms-arnaque" },
    { name: "Vérifier un e-mail", href: "/verifier-email-arnaque" },
    { name: "Analyser un lien", href: "/analyse-lien-suspect" },
    { name: "Phishing", href: "/phishing" },
    { name: "Arnaque au colis", href: "/arnaque-colis" },
    { name: "Faux conseiller bancaire", href: "/arnaque-banque" },
    { name: "Fraude au faux RIB", href: "/arnaque-rib" },
    { name: "Faux support technique", href: "/faux-support-technique" },
    { name: "Deepfake et IA", href: "/deepfake-arnaque" },
    { name: "Reconnaître un faux site", href: "/faux-site" },
  ],
  main: [
    { name: "Accueil", href: "/" },
    { name: "Analyser un message", href: "/analyze" },
    { name: "Signaler une arnaque", href: "/report" },
    { name: "Comment ça marche", href: "/comment-ca-marche" },
    { name: "Apprendre", href: "/apprendre" },
    { name: "Blog", href: "/blog" },
  ],
  legal: [
    { name: "Mentions légales", href: "/mentions-legales" },
    { name: "RGPD", href: "/rgpd" },
    { name: "CGU", href: "/cgu" },
    { name: "Politique de cookies", href: "/politique-cookies" },
    { name: "Accessibilité", href: "/accessibilite" },
  ],
  community: [
    { name: "À propos", href: "/about" },
    { name: "Partenaires", href: "/partenaires" },
    { name: "Devenir partenaire", href: "/devenir-partenaire" },
    { name: "Badge pour votre site", href: "/widget" },
    { name: "Témoignages", href: "/temoignage" },
    { name: "Contact", href: "/contact" },
    { name: "Biscuits IA (association)", href: "https://biscuits-ia.com/" },
  ],
} as const;

const BISCUITS_IA_URL = "https://biscuits-ia.com/";

export function Footer({
  logoText = "Anti-Pépins",
}: FooterProps): React.JSX.Element {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="space-y-4 lg:col-span-1">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-7 w-7 text-brand-600"
                aria-hidden="true"
              />
              <span className="text-lg font-bold text-slate-900">
                {logoText}
              </span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Vos signalements aident toute la communauté à rester en sécurité
              en ligne. Une initiative de l&apos;association{" "}
              <strong>Biscuits IA</strong> (loi 1901).
            </p>
            <ul className="space-y-1.5 text-sm text-slate-600">
              {[
                "Aucune donnée revendue",
                "Hébergé en Europe",
                "Code source public",
                "Conforme RGPD",
              ].map((claim) => (
                <li key={claim} className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  {claim}
                </li>
              ))}
            </ul>
          </div>

          {(
            [
              { title: "Vérifier une arnaque", links: FOOTER_NAV.verifier },
              { title: "Navigation", links: FOOTER_NAV.main },
              { title: "Légal", links: FOOTER_NAV.legal },
              { title: "Communauté", links: FOOTER_NAV.community },
            ] as const
          ).map((column) => (
            <div key={column.title}>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-900">
                {column.title}
              </h3>
              <ul className="space-y-2.5">
                {column.links.map((link) => {
                  const external = link.href.startsWith("http");
                  return (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        target={external ? "_blank" : undefined}
                        rel={external ? "noopener noreferrer" : undefined}
                        className="text-sm text-slate-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded"
                      >
                        {link.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-8 sm:flex-row sm:items-center">
          <p className="text-sm text-slate-500">
            © {currentYear} {logoText} · Tous droits réservés.
          </p>
          <p className="flex items-center gap-2 text-sm text-slate-500">
            <Mail className="h-4 w-4" aria-hidden="true" />
            <a
              href={BISCUITS_IA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-brand-700"
            >
              biscuits-ia.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

interface MainLayoutProps {
  readonly children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps): React.JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Aller au contenu principal
      </a>
      <Header />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
      {/* Un seul bouton flottant (aide humaine), ancré en bas à droite.
          Le bouton « Signaler » est déjà dans le header + accessible en page
          — doublonner nuit à la lisibilité sur mobile. */}
      <HelpWidgetMount />
    </div>
  );
}

export function SectionHeader({
  id,
  title,
  subtitle,
  align = "center",
  as: Heading = "h2",
}: SectionHeaderProps): React.JSX.Element {
  return (
    <div
      id={id}
      className={[
        "mb-10 px-4",
        align === "center" ? "text-center" : "text-left",
      ].join(" ")}
    >
      <Heading className="relative inline-block text-3xl font-bold text-slate-900 sm:text-4xl">
        {title}
        <span
          aria-hidden="true"
          className="absolute -bottom-2 left-0 h-1 w-16 rounded bg-brand-500"
        />
      </Heading>
      {subtitle != null && subtitle !== "" ? (
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

interface StatsSectionProps {
  readonly stats: readonly StatItem[];
}

export function StatsSection({ stats }: StatsSectionProps): React.JSX.Element {
  return (
    <section className="bg-white py-12" aria-label="Chiffres clés">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="mb-1 text-2xl font-bold tabular-nums text-brand-600 sm:text-3xl">
                {stat.value}
              </div>
              <div className="text-sm font-medium text-slate-600">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
