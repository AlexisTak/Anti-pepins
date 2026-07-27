"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Menu, X, ChevronDown, Mail } from "lucide-react";

export interface HeaderProps {
  readonly logoText?: string;
}

interface NavLink {
  readonly href: string;
  readonly label: string;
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

export function Header({
  logoText = "Anti-Pépins",
}: HeaderProps): React.JSX.Element {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [isLearnOpen, setIsLearnOpen] = React.useState(false);

  // Ferme le menu mobile quand on navigue (via useState initializer ou props)
  // Pas besoin d'effet - la navigation ré-endosse le composant

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur supports-backdrop-filter:bg-white/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 rounded"
          aria-label={`${logoText} — accueil`}
        >
          <ShieldCheck className="h-7 w-7 text-brand-600" aria-hidden="true" />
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
                  className="relative"
                  onMouseEnter={() => setIsLearnOpen(true)}
                  onMouseLeave={() => setIsLearnOpen(false)}
                >
                  <button
                    type="button"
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
  );
}
