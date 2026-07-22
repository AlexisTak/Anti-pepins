import React from 'react';
import { Info, AlertTriangle, ShieldAlert } from 'lucide-react';

type Tone = 'info' | 'warning' | 'danger';

export type CalloutProps = {
  tone?: Tone;
  type?: Tone;
  title?: string;
  children: React.ReactNode;
};

const toneIcons: Record<Tone, React.ElementType> = {
  info: Info,
  warning: AlertTriangle,
  danger: ShieldAlert,
};

const toneStyles: Record<Tone, string> = {
  info: 'border-blue-600 bg-blue-50 text-blue-900',
  warning: 'border-amber-500 bg-amber-50 text-amber-900',
  danger: 'border-red-600 bg-red-50 text-red-900',
};

export function Callout({ tone, type, title, children }: CalloutProps) {
  const activeTone = tone ?? type ?? 'info';
  const Icon = toneIcons[activeTone];

  return (
    <aside
      role="note"
      className={`my-6 rounded-lg border-l-4 p-4 ${toneStyles[activeTone]}`}
    >
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="flex-1">
          {title && (
            <strong className="mb-1 block font-semibold">{title}</strong>
          )}
          <div className="text-sm leading-relaxed">{children}</div>
        </div>
      </div>
    </aside>
  );
}
