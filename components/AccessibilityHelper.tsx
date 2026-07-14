'use client';

import React, { ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info as InfoIcon,
  Lightbulb,
  MessageCircle,
  Sparkles,
  Target,
  type LucideIcon,
} from 'lucide-react';

interface InfoBoxProps {
  readonly variant?: 'info' | 'warning' | 'success' | 'help';
  readonly icon?: LucideIcon;
  readonly title: string;
  readonly children: ReactNode;
}

/**
 * Boîte d'info simple et claire pour aider les non-techniciens
 */
export function InfoBox({ variant = 'info', icon, title, children }: InfoBoxProps): React.JSX.Element {
  const variantConfig: Record<NonNullable<InfoBoxProps['variant']>, { bg: string; border: string; DefaultIcon: LucideIcon }> = {
    info:    { bg: 'bg-blue-50',    border: 'border-blue-200',    DefaultIcon: InfoIcon },
    warning: { bg: 'bg-orange-50',  border: 'border-orange-200',  DefaultIcon: AlertTriangle },
    success: { bg: 'bg-green-50',   border: 'border-green-200',   DefaultIcon: CheckCircle2 },
    help:    { bg: 'bg-emerald-50', border: 'border-emerald-200', DefaultIcon: Lightbulb },
  };

  const config = variantConfig[variant];
  const Icon = icon ?? config.DefaultIcon;

  return (
    <div className={`${config.bg} border-l-4 ${config.border} mb-4 rounded-r-lg p-4`}>
      <div className="flex gap-3">
        <Icon className="mt-0.5 h-6 w-6 shrink-0 text-slate-700" aria-hidden="true" />
        <div className="flex-1">
          <h3 className="mb-1 font-semibold text-slate-900">{title}</h3>
          <div className="text-sm leading-relaxed text-slate-700">{children}</div>
        </div>
      </div>
    </div>
  );
}

interface ExampleCardProps {
  readonly title: string;
  readonly description: string;
  readonly example: string;
  readonly icon?: LucideIcon;
  readonly bgColor?: string;
}

/**
 * Carte d'exemple concret pour montrer des cas réels
 */
export function ExampleCard({ title, description, example, icon: Icon, bgColor = 'bg-slate-50' }: ExampleCardProps): React.JSX.Element {
  return (
    <div className={`${bgColor} mb-3 rounded-lg border border-slate-200 p-4`}>
      <h4 className="mb-1 flex items-center gap-2 font-bold text-slate-900">
        {Icon ? <Icon className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" /> : null}
        {title}
      </h4>
      <p className="mb-2 text-sm text-slate-600">{description}</p>
      <div className="rounded border border-slate-300 bg-white p-2 font-mono text-xs text-slate-700">
        &laquo;&nbsp;{example}&nbsp;&raquo;
      </div>
    </div>
  );
}

interface ContextualHintProps {
  readonly children: ReactNode;
}

/**
 * Hint contextuel pour expliquer un champ sans surcharger
 */
export function ContextualHint({ children }: ContextualHintProps): React.JSX.Element {
  return (
    <p className="mt-1 flex items-start gap-1.5 text-sm leading-relaxed text-slate-600">
      <MessageCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
      {children}
    </p>
  );
}

interface ModeToggleProps {
  readonly isAdvanced: boolean;
  readonly onChange: (advanced: boolean) => void;
}

/**
 * Toggle pour passer en mode Débutant/Avancé
 */
export function ModeToggle({ isAdvanced, onChange }: ModeToggleProps): React.JSX.Element {
  return (
    <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 p-3">
      <div className="flex items-center gap-2">
        <Target className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
        <span className="font-semibold text-slate-900">
          Mode {isAdvanced ? 'Avancé' : 'Débutant'}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onChange(!isAdvanced)}
        className="shrink-0 rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
      >
        Passer au mode {isAdvanced ? 'Débutant' : 'Avancé'}
      </button>
    </div>
  );
}

interface TipProps {
  readonly children: ReactNode;
}

/**
 * Petit conseil pour guider l'utilisateur
 */
export function Tip({ children }: TipProps): React.JSX.Element {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2 py-1 text-xs text-brand-700">
      <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {children}
    </div>
  );
}
