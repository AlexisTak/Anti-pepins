'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { LinkButton } from '@/components/ui';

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
  readonly icon?: string;
}

export interface SectionHeaderProps {
  readonly id?: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly align?: 'left' | 'center';
}


const NAV_LINKS: readonly NavLink[] = [
  { href: '/',           label: 'Accueil' },
  { href: '/analyze',    label: '🔍 Analyse' },
  { href: '/quiz',       label: 'Quiz' },
  { href: '/support',    label: 'Soutien' },
  { href: '/temoignage', label: 'Témoignage' },
  { href: '/about',      label: 'À propos' },
  { href: 'https://biscuits-ia.com/blog',     label: 'blog' },
  { href: '/contact',    label: 'Contact' },
] as const;

const FOOTER_NAV = {
  main: [
    { name: 'Accueil',              href: '/' },
    { name: 'Quiz',              href: '/quiz' },
    { name: 'Signaler une Escroquerie', href: '/report' },
  ],
  legal: [
    { name: 'Contact',              href: '/contact' },
    { name: 'Mentions légales',     href: '/mentions-legales' },
    { name: 'RGPD',                 href: '/rgpd' },
    { name: 'CGU',                  href: '/cgu' },
    { name: 'Politique de cookies', href: '/politique-cookies' },
    { name: 'Accessibilité',        href: '/accessibilite' },
  ],
  community: [
    { name: 'Biscuits IA',  href: 'https://biscuits-ia.com/' },
  ],
} as const;

const BISCUITS_IA_URL = 'https://biscuits-ia.com/';

export function Header({ logoText = 'Anti Pepins' }: HeaderProps): React.JSX.Element {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
      <header className="bg-white border-b-4 border-slate-300 sticky top-0 z-50 shadow-[0_4px_0_0_#d1d5db]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-center items-center h-16 gap-3 w-full">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group shrink-0">
            <span className="font-black text-lg text-primary-600 group-hover:text-primary-700 transition-colors uppercase tracking-wider whitespace-nowrap">
              {logoText}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-3 shrink-0" aria-label="Navigation principale">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'px-2 py-2 text-base font-bold uppercase tracking-tight transition-all border-2 border-transparent',
                    'max-w-fit',
                    isActive
                      ? 'bg-primary-50 text-primary-700 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 hover:shadow-[2px_2px_0_0_#d1d5db] hover:-translate-x-px hover:-translate-y-px',
                  ].join(' ')}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden lg:flex items-center gap-6 shrink-0">
            <LinkButton href="/report" variant="primary" className="text-base px-3 py-2 min-w-[unset] h-auto">
              Signaler une Escroquerie
            </LinkButton>
            <LinkButton href="/volunteer/login" variant="outline" className="text-base px-3 py-2 min-w-[unset] h-auto">
              Espace bénévole
            </LinkButton>
          </div>

          {/* Mobile menu button */}
          <button
            className="lg:hidden p-2 border-2 border-slate-300 shadow-[2px_2px_0_0_#d1d5db] text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-400"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label="Menu de navigation"
          >
            <span className="text-2xl" aria-hidden="true">☰</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <nav id="mobile-menu" className="lg:hidden border-t-4 border-slate-300 bg-white shadow-[0_4px_0_0_#d1d5db]" aria-label="Navigation mobile">
          <div className="px-2 pt-2 pb-3 space-y-2 sm:px-4">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'block px-4 py-3 border-2 border-transparent text-lg font-bold uppercase tracking-wide',
                    isActive
                      ? 'bg-primary-50 text-primary-700 border-slate-300 shadow-[2px_2px_0_0_#d1d5db]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300 hover:shadow-[2px_2px_0_0_#d1d5db]',
                  ].join(' ')}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="pt-4 pb-2 border-t border-slate-200 flex flex-col gap-3">
              <LinkButton href="/report" className="w-full justify-center text-lg px-4 py-3">
                Signaler une Escroquerie
              </LinkButton>
              <LinkButton href="/volunteer/login" variant="outline" className="w-full justify-center text-lg px-4 py-3">
                Espace bénévole
              </LinkButton>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

export function Footer({ logoText = 'Anti Pepins' }: HeaderProps): React.JSX.Element {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-50 border-t-4 border-slate-300 shadow-[0_-4px_0_0_#d1d5db]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Image src="/logo.webp" alt="" width={32} height={32} />
              <span className="font-black text-xl text-primary-600 uppercase tracking-wider">{logoText}</span>
            </div>
            <p className="text-slate-600 text-sm">
              Vos signalements aident toute la communauté à rester en sécurité en ligne. Ce collectif est une initiative de l&apos;association Biscuits IA
            </p>
            <div className="flex gap-2 items-center">
              <a
                href={BISCUITS_IA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-primary-500 transition-colors"
                aria-label="Biscuits IA"
              >
                <Image src="/globe.svg" alt="Biscuits IA" width={32} height={32} />
              </a> 
            </div>
          </div>

          {/* Navigation columns */}
          {(
            [
              { title: 'Navigation', links: FOOTER_NAV.main },
              { title: 'Légal',      links: FOOTER_NAV.legal },
              { title: 'Communauté', links: FOOTER_NAV.community },
            ] as const
          ).map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold text-slate-900 tracking-wider uppercase mb-4">
                {column.title}
              </h3>
              <ul className="space-y-2">
                {column.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="text-slate-600 hover:text-primary-600 transition-all text-sm font-semibold border-l-2 border-transparent hover:border-primary-500 hover:pl-2 inline-block"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-slate-200 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-slate-500 text-sm">
            © {currentYear} {logoText}. Tous droits réservés.
          </p>
          <LinkButton href="/report" variant="outline" size="sm">
            Signaler une Escroquerie
          </LinkButton>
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
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      {/*
        Boutons flottants, visibles sur toutes les pages.

        Empilés dans un conteneur unique plutôt que positionnés en `fixed`
        chacun de son côté : le décalage horizontal codé en dur qu'exigeait
        l'ancienne disposition dépendait de la largeur du bouton voisin, et
        cassait dès que l'un des deux libellés changeait.
      */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 print:hidden">
        <Link
          href="/report"
          className="flex items-center gap-2 rounded-full bg-red-600 px-5 py-3.5 text-sm font-bold text-white shadow-xl transition-all hover:scale-105 hover:bg-red-700 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300"
          aria-label="Signaler une arnaque"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/>
            <line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          Signaler
        </Link>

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
      <h2 className="text-3xl font-black text-slate-900 mb-3 uppercase tracking-tight inline-block relative">
        {title}
        <span className="absolute -bottom-1.5 left-0 w-15 h-1 bg-primary-500 shadow-[2px_2px_0_0_#d1d5db]"></span>
      </h2>
      {subtitle != null && subtitle !== '' && (
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">{subtitle}</p>
      )}
    </div>
  );
}

interface StatsSectionProps {
  readonly stats: readonly StatItem[];
}

export function StatsSection({ stats }: StatsSectionProps): React.JSX.Element {
  return (
    <section className="bg-white py-12" aria-label="Chiffres clés">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center p-4 border-[3px] border-slate-300 shadow-[4px_4px_0_0_#d1d5db] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#d1d5db] transition-all">
              <div className="text-xl sm:text-3xl font-bold text-primary-500 mb-2 wrap-break-word">{stat.value}</div>
              <div className="text-sm font-medium text-slate-600 uppercase tracking-wide">
                {stat.icon != null && <span aria-hidden="true">{stat.icon} </span>}
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}