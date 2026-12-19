"use client";

// Navigation et mise en page communes aux parcours publics.

import React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ArrowRight, ShieldCheck, Menu, X } from "lucide-react";

// Chargé en lazy : purement interactif, inutile au premier rendu.
const HelpWidget = dynamic(
  () => import("@/components/help-widget").then((m) => m.HelpWidget),
  { ssr: false },
);

export interface HeaderProps {
  readonly logoText?: string;
}

interface NavLink {
  readonly href: string;
  readonly label: string;
}

interface StatItem {
  readonly value: string;
  readonly label: string;
}

export interface SectionHeaderProps {
  readonly id?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly align?: "left" | "center";
  /**
   * Niveau du titre rendu. `h2` par défaut : le composant sert d'en-tête de
   * section. Passer `as="h1"` quand il tient lieu de titre de page (pages
   * légales, /quiz…), sinon la page n'a aucun H1.
   */
  readonly as?: "h1" | "h2" | "h3";
}

const PRIMARY_NAV: readonly NavLink[] = [
  { href: "/report", label: "Signaler" },
  { href: "/apprendre", label: "Apprendre" },
  { href: "/resources", label: "Ressources" },
  { href: "/blog", label: "Blog" },
] as const;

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
    { name: "J’ai déjà cliqué", href: "/deja-clique" },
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
  ],
} as const;

type SiteHeaderProps = Required<HeaderProps> & { readonly pathname: string };

export function Header({ logoText = "Anti-Pépins" }: HeaderProps): React.JSX.Element {
  const pathname = usePathname();
  return <SiteHeader key={pathname} logoText={logoText} pathname={pathname} />;
}

function SiteHeader({ logoText, pathname }: SiteHeaderProps): React.JSX.Element {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuButton = React.useRef<HTMLButtonElement>(null);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  function handleNavigationKey(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape" || !menuOpen) return;
    event.preventDefault();
    setMenuOpen(false);
    menuButton.current?.focus();
  }

  return (
    <header
      className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur print:static"
      onKeyDown={handleNavigationKey}
    >
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg text-slate-950"
          aria-label={logoText + " : accueil"}
        >
          <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-800 ring-1 ring-brand-100 sm:size-10">
            <ShieldCheck className="size-5 sm:size-6" aria-hidden="true" />
          </span>
          <span className="font-heading text-base font-semibold leading-none sm:text-lg">{logoText}</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {PRIMARY_NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${isActive(href) ? "bg-brand-50 text-brand-800" : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"}`}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/analyze"
            aria-label="Vérifier un contenu"
            aria-current={isActive("/analyze") ? "page" : undefined}
            className="inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl bg-brand-950 px-3 text-sm font-semibold text-white hover:bg-brand-900 hover:text-white sm:px-4"
          >
            <span className="sm:hidden">Vérifier</span>
            <span className="hidden sm:inline">Vérifier un contenu</span>
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="inline-grid size-11 shrink-0 place-items-center rounded-lg text-slate-800 hover:bg-slate-100 lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="navigation-mobile"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <nav
        id="navigation-mobile"
        aria-label="Navigation mobile"
        hidden={!menuOpen}
        className="max-h-[55svh] overflow-y-auto border-t border-slate-100 bg-white px-4 py-2 lg:hidden"
      >
        {[...PRIMARY_NAV, { href: "/about", label: "À propos" }].map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setMenuOpen(false)}
            aria-current={isActive(href) ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold ${isActive(href) ? "bg-brand-50 text-brand-800" : "text-slate-800 hover:bg-slate-100"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className="border-t border-slate-100 bg-slate-50">
        <div className="mx-auto flex min-h-11 max-w-7xl flex-wrap items-center justify-center gap-x-2 px-4 sm:justify-end sm:px-6 lg:px-8">
          <span className="hidden text-sm text-slate-700 sm:inline">Doute après un clic, un paiement ou un partage de données ?</span>
          <Link
            href="/deja-clique"
            className="inline-flex min-h-11 items-center gap-1 rounded text-sm font-semibold text-slate-950 underline decoration-slate-400 underline-offset-4 hover:text-brand-800"
          >
            J’ai déjà cliqué <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Footer({
  logoText = "Anti-Pépins",
}: HeaderProps): React.JSX.Element {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-brand-100 bg-[#f7f5ed]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-5">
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
            <p className="text-sm leading-relaxed text-slate-700">
              Des repères pour vérifier un contenu et savoir quoi faire en cas de doute.
              Une initiative de l&apos;association <strong>Biscuits IA</strong>.
            </p>
            <Link href="/transparence" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-800 underline underline-offset-4">
              Comment l’analyse fonctionne
            </Link>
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
      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer />
      {/* Un seul bouton flottant (aide humaine), ancré en bas à droite.
          Le bouton « Signaler » est déjà dans le header + accessible en page
          — doublonner nuit à la lisibilité sur mobile. */}
      <div className="fixed bottom-5 right-5 z-50 hidden flex-col items-end gap-3 md:flex print:hidden">
        <HelpWidget />
      </div>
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
