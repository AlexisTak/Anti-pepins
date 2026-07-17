'use client';

import React from 'react';
import { Target } from 'lucide-react';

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
