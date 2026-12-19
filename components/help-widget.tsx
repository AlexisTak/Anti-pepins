'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Banknote,
  HandHeart,
  LifeBuoy,
  Mail,
  MessageSquareWarning,
  Phone,
  ShieldCheck,
  X,
  type LucideIcon,
} from 'lucide-react';

/**
 * Widget d'orientation vers les associations et services spécialisés.
 *
 * Remplace l'ancien chat avec un bénévole. Anti-Pépins ne traite plus les
 * dossiers individuels : la plateforme analyse, informe et oriente. Une victime
 * en détresse a besoin d'un interlocuteur compétent et disponible — pas d'un
 * bénévole qui répondra peut-être dans quelques heures.
 *
 * Le widget reste au même endroit et garde la même affordance qu'un chat : une
 * personne qui vient de se faire escroquer cherche « le bouton pour parler à
 * quelqu'un ». Le supprimer sans rien mettre à la place la laisserait sans issue
 * visible au moment précis où elle en a le plus besoin.
 */

interface HelpResource {
  readonly name: string;
  readonly detail: string;
  /** Lien externe, ou `tel:` pour un numéro. */
  readonly href: string;
  readonly icon: LucideIcon;
  /** Mise en avant pour l'urgence (perte d'argent en cours). */
  readonly urgent?: boolean;
}

const HELP_RESOURCES: readonly HelpResource[] = [
  {
    name: 'Opposition bancaire',
    detail: 'Contactez d’abord votre banque. À défaut : 0 892 705 705, 24h/24 (appel payant)',
    href: 'tel:0892705705',
    icon: Banknote,
    urgent: true,
  },
  {
    // Nom officiel du service public — ne pas reformuler.
    name: 'Info Escroqueries',
    detail: '0 805 805 817 — gratuit, lun-ven 9h–18h30',
    href: 'tel:0805805817',
    icon: Phone,
    urgent: true,
  },
  {
    name: 'France Victimes',
    detail: '116 006 — aide aux victimes, gratuit, 7j/7',
    href: 'tel:116006',
    icon: HandHeart,
    urgent: true,
  },
  {
    name: 'Cybermalveillance.gouv.fr',
    detail: 'Assistance officielle aux victimes de cybercriminalité',
    href: 'https://www.cybermalveillance.gouv.fr',
    icon: ShieldCheck,
  },
  {
    name: 'SMS frauduleux : 33700',
    detail: 'Transférez le SMS suspect — gratuit, tous opérateurs',
    href: 'sms:33700',
    icon: MessageSquareWarning,
  },
  {
    name: 'Signal Spam',
    detail: 'Signaler un spam ou un e-mail frauduleux',
    href: 'https://www.signal-spam.fr',
    icon: Mail,
  },
];

export function HelpWidget(): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const titleId = useId();

  // Échap ferme le panneau, et le focus revient au bouton : une personne au
  // clavier ne doit pas se retrouver piégée dans le panneau.
  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && (panelRef.current?.contains(document.activeElement) || document.activeElement === buttonRef.current)) {
        e.preventDefault();
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    const onClickOutside = (e: MouseEvent): void => {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        !buttonRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [isOpen]);

  // Positionnement délégué au parent (`components/layout.tsx`), qui empile les
  // boutons flottants. Fixer le widget lui-même obligerait à décaler l'autre
  // bouton d'une valeur codée en dur, dépendante de la largeur de celui-ci.
  return (
    <div className="relative flex flex-col items-end">
      {isOpen && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          // Hors du flux : le panneau se déploie vers le haut en recouvrant la
          // page, sans repousser le bouton « Signaler » qui le surplombe.
          className="absolute bottom-full right-0 mb-3 max-h-[calc(100dvh-6rem)] w-[min(22rem,calc(100vw-2.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
            <div>
              <h2 id={titleId} className="font-bold text-slate-900">
                Besoin d&apos;aide ?
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                Anti-Pépins vous oriente vers les services d’aide. Certains appels sont payants.
              </p>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={() => {
                setIsOpen(false);
                buttonRef.current?.focus();
              }}
              aria-label="Fermer l’aide"
              className="grid size-11 shrink-0 place-items-center rounded-full text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>

          <ul className="divide-y divide-slate-100">
            {HELP_RESOURCES.map((resource) => {
              const isExternal = resource.href.startsWith('http');
              const Icon = resource.icon;

              return (
                <li key={resource.name}>
                  <a
                    href={resource.href}
                    {...(isExternal
                      ? { target: '_blank', rel: 'noopener noreferrer' }
                      : {})}
                    className={`flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-700 ${
                      resource.urgent ? 'bg-red-50/60' : ''
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        resource.urgent
                          ? 'bg-red-100 text-red-700'
                          : 'bg-brand-100 text-brand-700'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900">
                        {resource.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-600">
                        {resource.detail}
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-slate-100 bg-slate-50 px-5 py-3">
            <Link
              href="/support"
              onClick={() => setIsOpen(false)}
              className="block rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-slate-700"
            >
              Voir toutes les aides
            </Link>
            <p className="mt-2.5 text-center text-sm text-slate-700">
              Intervention urgente de la police&nbsp;: <a href="tel:17" className="font-bold underline">17</a>
            </p>
          </div>
        </div>
      )}

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        aria-haspopup="dialog"
        className="flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-xl transition-transform transition-colors motion-safe:hover:scale-105 hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-400"
      >
        <LifeBuoy className="h-[18px] w-[18px]" aria-hidden="true" />
        Besoin d&apos;aide ?
      </button>
    </div>
  );
}
