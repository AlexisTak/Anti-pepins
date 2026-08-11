"use client";

// components/layout.tsx
// Layout principal V2 — Institutional Tech.
// - Header sticky avec nav à 4 entrées + dropdown "Apprendre" (md+)
// - Burger md- (768 px) au lieu de lg-
// - Footer 4 colonnes : Navigation / Légal / Communauté / À propos
// - Bouton flottant unique (HelpWidget) — plus de doublon Signaler/Aide

import React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ShieldCheck, Menu, X, ChevronDown, Mail } from "lucide-react";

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
   * légales, /contact, /quiz…), sinon la page n'a aucun H1.
   */
  readonly as?: "h1" | "h2" | "h3";
}

// ─────────────────────────────────────────────────────────────────────────
// Navigation principale — 4 entrées (Analyser / Signaler / Apprendre / À propos)
// + dropdown Apprendre (md+) qui regroupe Quiz, FAQ, Guide, Blog, Témoignages.
// ─────────────────────────────────────────────────────────────────────────

const PRIMARY_NAV: readonly NavLink[] = [
  { href: "/analyze", label: "Analyser" },
  { href: "/report", label: "Signaler" },
  { href: "/apprendre", label: "Apprendre" },
  { href: "/about", label: "À propos" },
  { href: "/blog", label: "Blog" },
] as const;

const LEARN_LINKS: readonly NavLink[] = [
  { href: "/quiz", label: "Quiz" },
  { href: "/faq", label: "Questions fréquentes" },
  { href: "/beginners", label: "Guide débutants" },
  { href: "/temoignage", label: "Témoignages" },
  { href: "/resources", label: "Ressources" },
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

export function Header({
  logoText = "Anti-Pépins",
}: HeaderProps): React.JSX.Element {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [isLearnOpen, setIsLearnOpen] = React.useState(false);
  const learnMenuRef = React.useRef<HTMLDivElement>(null);

  // Ferme le menu mobile quand on navigue (via useState initializer ou props)
  // Pas besoin d'effet - la navigation ré-endosse le composant

  // Dropdown "Apprendre" (desktop) : accessible au clavier. `onMouseEnter`
  // seul ignore les utilisateurs clavier — le bouton n'avait ni onClick ni
  // fermeture Escape/clic extérieur malgré un score Lighthouse automatisé de
  // 100 (l'audit ne teste pas la navigation clavier réelle).
  React.useEffect(() => {
    if (!isLearnOpen) return;

    function handlePointerDown(event: MouseEvent): void {
      if (!learnMenuRef.current?.contains(event.target as Node)) {
        setIsLearnOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setIsLearnOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLearnOpen]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur supports-backdrop-filter:bg-white/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
            aria-label={`${logoText} — accueil`}
          >
            <ShieldCheck
              className="h-7 w-7 text-brand-600"
              aria-hidden="true"
            />
            <span className="text-base font-bold text-slate-900 sm:text-lg">
              {logoText}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Navigation principale"
          >
            {PRIMARY_NAV.map((link) => {
              if (link.href === "/apprendre") {
                return (
                  <div
                    key={link.href}
                    ref={learnMenuRef}
                    className="relative"
                    onMouseEnter={() => setIsLearnOpen(true)}
                    onMouseLeave={() => setIsLearnOpen(false)}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                        setIsLearnOpen(false);
                      }
                    }}
                  >
                    <button
                      type="button"
                      // `onMouseEnter` ouvre déjà au survol : un vrai clic
                      // souris déclenche mouseenter PUIS click. Un toggle ici
                      // refermerait donc le menu que le survol vient d'ouvrir.
                      // On ouvre simplement (idempotent) — Escape / clic
                      // extérieur / perte de focus s'occupent de fermer.
                      onClick={() => setIsLearnOpen(true)}
                      aria-expanded={isLearnOpen}
                      aria-haspopup="true"
                      className={[
                        "inline-flex h-11 items-center gap-1 rounded-md px-3 text-sm font-semibold transition-colors",
                        isActive(link.href)
                          ? "bg-brand-50 text-brand-700"
                          : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
                      ].join(" ")}
                    >
                      {link.label}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isLearnOpen ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isLearnOpen ? (
                      <div
                        role="menu"
                        className="absolute right-0 top-full z-50 w-64 rounded-md border border-slate-200 bg-white p-2 shadow-lg"
                      >
                        {LEARN_LINKS.map((l) => (
                          <Link
                            key={l.href}
                            href={l.href}
                            target={
                              l.href.startsWith("http") ? "_blank" : undefined
                            }
                            rel={
                              l.href.startsWith("http")
                                ? "noopener noreferrer"
                                : undefined
                            }
                            role="menuitem"
                            className="block rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                          >
                            {l.label}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              }
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={[
                    "inline-flex h-11 items-center rounded-md px-3 text-sm font-semibold transition-colors",
                    isActive(link.href)
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
                  ].join(" ")}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop CTA — "Analyser" est l'action principale. "Contact" reste
              en bouton secondaire (contour) : un second bouton plein ferait
              deux actions primaires concurrentes dans le même slot. */}
          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/contact"
              aria-current={isActive("/contact") ? "page" : undefined}
              className={[
                "inline-flex h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2",
                isActive("/contact")
                  ? "border-brand-200 bg-brand-50 text-brand-700"
                  : "border-slate-300 text-slate-700 hover:bg-slate-100",
              ].join(" ")}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              Contact
            </Link>
            <Link
              href="/analyze"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Analyser
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            onClick={() => setIsMenuOpen((p) => !p)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {isMenuOpen ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Menu className="h-6 w-6" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen ? (
          <nav
            id="mobile-menu"
            className="border-t border-slate-200 bg-white md:hidden"
            aria-label="Navigation mobile"
          >
            <div className="space-y-1 px-2 pb-3 pt-2">
              {PRIMARY_NAV.map((link) => {
                if (link.href === "/apprendre") {
                  return (
                    <div key={link.href} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setIsLearnOpen((p) => !p)}
                        aria-expanded={isLearnOpen}
                        className="flex w-full items-center justify-between rounded-md px-3 py-3 text-base font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Apprendre
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${isLearnOpen ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                      {isLearnOpen ? (
                        <div className="ml-4 space-y-1 border-l-2 border-slate-200 pl-3">
                          {LEARN_LINKS.map((l) => (
                            <Link
                              key={l.href}
                              href={l.href}
                              target={
                                l.href.startsWith("http") ? "_blank" : undefined
                              }
                              rel={
                                l.href.startsWith("http")
                                  ? "noopener noreferrer"
                                  : undefined
                              }
                              className="block rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
                            >
                              {l.label}
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                }
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={[
                      "flex items-center rounded-md px-3 py-3 text-base font-semibold",
                      isActive(link.href)
                        ? "bg-brand-50 text-brand-700"
                        : "text-slate-700 hover:bg-slate-100",
                    ].join(" ")}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/analyze"
                className="mt-3 flex items-center justify-center gap-2 rounded-md bg-brand-600 px-4 py-3 text-base font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                Analyser un message
              </Link>
              <Link
                href="/contact"
                aria-current={isActive("/contact") ? "page" : undefined}
                className="mt-2 flex items-center justify-center gap-2 rounded-md border border-slate-300 px-4 py-3 text-base font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Mail className="h-5 w-5" aria-hidden="true" />
                Nous contacter
              </Link>
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}

export function Footer({
  logoText = "Anti-Pépins",
}: HeaderProps): React.JSX.Element {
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
              <li className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
                Aucune donnée revendue
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
                Hébergé en Europe
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
                Code source public
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
                Conforme RGPD
              </li>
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
      <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 print:hidden">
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
