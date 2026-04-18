'use client';

import React, { ReactNode } from 'react';

interface InfoBoxProps {
  readonly variant?: 'info' | 'warning' | 'success' | 'help';
  readonly icon?: string;
  readonly title: string;
  readonly children: ReactNode;
}

/**
 * Boîte d'info simple et claire pour aider les non-techniciens
 */
export function InfoBox({ variant = 'info', icon, title, children }: InfoBoxProps): React.JSX.Element {
  const variantConfig = {
    info:    { bg: 'bg-blue-50',    border: 'border-blue-200',    icon: 'ℹ️' },
    warning: { bg: 'bg-orange-50',  border: 'border-orange-200',  icon: '⚠️' },
    success: { bg: 'bg-green-50',   border: 'border-green-200',   icon: '✅' },
    help:    { bg: 'bg-emerald-50', border: 'border-emerald-200', icon: '💡' },
  };

  const config = variantConfig[variant];

  return (
    <div className={`${config.bg} border-l-4 ${config.border} p-4 rounded-r-lg mb-4`}>
      <div className="flex gap-3">
        <div className="text-2xl flex-shrink-0">{icon ?? config.icon}</div>
        <div className="flex-1">
          <h3 className="font-semibold text-slate-900 mb-1">{title}</h3>
          <div className="text-sm text-slate-700 leading-relaxed">{children}</div>
        </div>
      </div>
    </div>
  );
}

interface ExampleCardProps {
  readonly title: string;
  readonly description: string;
  readonly example: string;
  readonly bgColor?: string;
}

/**
 * Carte d'exemple concret pour montrer des cas réels
 */
export function ExampleCard({ title, description, example, bgColor = 'bg-slate-50' }: ExampleCardProps): React.JSX.Element {
  return (
    <div className={`${bgColor} border border-slate-200 rounded-lg p-4 mb-3`}>
      <h4 className="font-bold text-slate-900 mb-1">{title}</h4>
      <p className="text-sm text-slate-600 mb-2">{description}</p>
      <div className="bg-white border border-slate-300 rounded p-2 text-xs font-mono text-slate-700">
        "{example}"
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
    <p className="text-sm text-slate-600 italic leading-relaxed mt-1">
      💭 {children}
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
    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 mb-6 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="text-lg">🎯</span>
        <span className="font-semibold text-slate-900">
          Mode {isAdvanced ? 'Avancé' : 'Débutant'}
        </span>
      </div>
      <button
        onClick={() => onChange(!isAdvanced)}
        className="text-sm px-3 py-1 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition"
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
    <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-1 inline-block">
      ✨ {children}
    </div>
  );
}
