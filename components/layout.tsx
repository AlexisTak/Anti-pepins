'use client';

// components/layout.tsx
// Layout principal V2 — Institutional Tech.
// - Bandeau d'urgence permanent (au-dessus du header) sur mobile et desktop
// - Header sticky avec nav à 4 entrées + dropdown "Apprendre" (md+)
// - Burger md- (768 px) au lieu de lg-
// - Footer 4 colonnes : Navigation / Légal / Communauté / À propos
// - Bouton flottant unique (HelpWidget) — plus de doublon Signaler/Aide

import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import {
  ShieldCheck,
  Menu,
  X,
  ChevronDown,
  Mail,
  Phone,
  LifeBuoy,
  type LucideIcon,
} from 'lucide-react';

// Chargé en lazy : purement interactif, inutile au premier rendu.
const HelpWidget = dynamic(
  () => import('@/components/help-widget').then((m) => m.HelpWidget),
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
  readonly icon?: LucideIcon;
}

export interface SectionHeaderProps {
  readonly id?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly align?: 'left' | 'center';
}

// ─────────────────────────────────────────────────────────────────────────
// Bandeau d'urgence — visible en permanence, en haut de chaque page.
// Une victime d'arnaque ne doit jamais avoir à chercher un numéro.
// ─────────────────────────────────────────────────────────────────────────

function EmergencyBar(): React.JSX.Element {
  return (
    <div className="border-b border-red-200 bg-red-50 text-red-900">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-4 px-4 py-1.5 text-xs font-medium sm:gap-6 sm:text-sm">
        <span className="hidden sm:inline opacity-80">
          Danger immédiat&nbsp;?
        </span>
        <a
          href="tel:17"
          className="inline-flex items-center gap-1.5 rounded font-bold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
        >
          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
          17 Police / Gendarmerie
        </a>
        <span className="opacity-30" aria-hidden="true">·</span>
        <a
          href="tel:33700"
          className="inline-flex items-center gap-1.5 rounded font-bold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700"
        >
          33700 SMS frauduleux
        </a>
        <span className="hidden opacity-30 sm:inline" aria-hidden="true">·</span>
        <a
          href="tel:3919"
          className="hidden items-center gap-1.5 rounded font-bold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 sm:inline-flex"
        >
          3919 Violences femmes info
        </a>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Navigation principale — 4 entrées (Analyser / Signaler / Apprendre / À propos)
// + dropdown Apprendre (md+) qui regroupe Quiz, FAQ, Guide, Blog, Témoignages.
// ─────────────────────────────────────────────────────────────────────────

const PRIMARY_NAV: readonly NavLink[] = [
  { href: '/analyze', label: 'Analyser' },
  { href: '/report',  label: 'Signaler' },
  { href: '/apprendre', label: 'Apprendre' },
  { href: '/about',   label: 'À propos' },
] as const;

const LEARN_LINKS: readonly NavLink[] = [
  { href: '/quiz',         label: 'Quiz' },
  { href: '/faq',          label: 'Questions fréquentes' },
  { href: '/beginners',    label: 'Guide débutants' },
  { href: '/temoignage',   label: 'Témoignages' },
  { href: '/resources',    label: 'Ressources' },
  { href: 'https://biscuits-ia.com/blog', label: 'Blog' },
] as const;

const FOOTER_NAV = {
  main: [
    { name: 'Accueil',                  href: '/' },
    { name: 'Analyser un message',      href: '/analyze' },
    { name: 'Signaler une arnaque',     href: '/report' },
    { name: 'Quiz',                     href: '/quiz' },
  ],
  legal: [
    { name: 'Mentions légales',         href: '/mentions-legales' },
    { name: 'RGPD',                     href: '/rgpd' },
    { name: 'CGU',                      href: '/cgu' },
    { name: 'Politique de cookies',     href: '/politique-cookies' },
    { name: 'Accessibilité',            href: '/accessibilite' },
  ],
  community: [
    { name: 'À propos',                 href: '/about' },
    { name: 'Témoignages',              href: '/temoignage' },
    { name: 'Contact',                  href: '/contact' },
    { name: 'Biscuits IA (association)', href: 'https://biscuits-ia.com/' },
  ],
} as const;

const BISCUITS_IA_URL = 'https://biscuits-ia.com/';

export function Header({ logoText = 'Anti-Pépins' }: HeaderProps): React.JSX.Element {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLearnOpen, setIsLearnOpen] = useState(false);

  // Ferme le menu mobile quand on navigue
  React.useEffect(() => {
    setIsMenuOpen(false);
    setIsLearnOpen(false);
  }, [pathname]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <>
      <EmergencyBar />
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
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
              if (link.href === '/apprendre') {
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
                        'inline-flex h-11 items-center gap-1 rounded-md px-3 text-sm font-semibold transition-colors',
                        isActive(link.href)
                          ? 'bg-brand-50 text-brand-700'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
                      ].join(' ')}
                    >
                      {link.label}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isLearnOpen ? 'rotate-180' : ''}`}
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
                            target={l.href.startsWith('http') ? '_blank' : undefined}
                            rel={l.href.startsWith('http') ? 'noopener noreferrer' : undefined}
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
                  aria-current={isActive(link.href) ? 'page' : undefined}
                  className={[
                    'inline-flex h-11 items-center rounded-md px-3 text-sm font-semibold transition-colors',
                    isActive(link.href)
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
                  ].join(' ')}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop CTA — "Analyser" est l'action principale */}
          <div className="hidden items-center gap-2 md:flex">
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
            aria-label={isMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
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
                if (link.href === '/apprendre') {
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
                          className={`h-4 w-4 transition-transform ${isLearnOpen ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                      {isLearnOpen ? (
                        <div className="ml-4 space-y-1 border-l-2 border-slate-200 pl-3">
                          {LEARN_LINKS.map((l) => (
                            <Link
                              key={l.href}
                              href={l.href}
                              target={l.href.startsWith('http') ? '_blank' : undefined}
                              rel={l.href.startsWith('http') ? 'noopener noreferrer' : undefined}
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
                    aria-current={isActive(link.href) ? 'page' : undefined}
                    className={[
                      'flex items-center rounded-md px-3 py-3 text-base font-semibold',
                      isActive(link.href)
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-slate-700 hover:bg-slate-100',
                    ].join(' ')}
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
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}

export function Footer({ logoText = 'Anti-Pépins' }: HeaderProps): React.JSX.Element {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4 lg:col-span-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-7 w-7 text-brand-600" aria-hidden="true" />
              <span className="text-lg font-bold text-slate-900">{logoText}</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Vos signalements aident toute la communauté à rester en sécurité en ligne.
              Une initiative de l&apos;association <strong>Biscuits IA</strong> (loi 1901).
            </p>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Aucune donnée revendue
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Hébergé en Europe
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Code source public
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Conforme RGPD
              </li>
            </ul>
          </div>

          {(
            [
              { title: 'Navigation', links: FOOTER_NAV.main },
              { title: 'Légal',      links: FOOTER_NAV.legal },
              { title: 'Communauté', links: FOOTER_NAV.community },
            ] as const
          ).map((column) => (
            <div key={column.title}>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-900">
                {column.title}
              </h3>
              <ul className="space-y-2.5">
                {column.links.map((link) => {
                  const external = link.href.startsWith('http');
                  return (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        target={external ? '_blank' : undefined}
                        rel={external ? 'noopener noreferrer' : undefined}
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
      {/*
        Un seul bouton flottant (aide humaine), ancré en bas à droite.
        Le bouton « Signaler » est déjà dans le header + accessible en page
        — doublonner nuit à la lisibilité sur mobile.
      */}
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
  align = 'center',
}: SectionHeaderProps): React.JSX.Element {
  return (
    <div
      id={id}
      className={[
        'mb-10 px-4',
        align === 'center' ? 'text-center' : 'text-left',
      ].join(' ')}
    >
      <h2 className="relative inline-block text-3xl font-bold text-slate-900 sm:text-4xl">
        {title}
        <span
          aria-hidden="true"
          className="absolute -bottom-2 left-0 h-1 w-16 rounded bg-brand-500"
        />
      </h2>
      {subtitle != null && subtitle !== '' ? (
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">{subtitle}</p>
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
