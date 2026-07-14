// components/ds/SignalTimeline.tsx
// Liste verticale des signaux détectés (règles + IA), avec badge de provenance.

import * as React from "react";
import { ProvenanceBadge } from "@/components/ds/primitives";
import { CheckCircle2, CircleAlert, Info, type LucideIcon } from "lucide-react";

export interface Signal {
  /** Texte court décrivant le signal. */
  label: string;
  /** "rule" = déterministe, "ai" = probabiliste, "community" = base partagée. */
  kind: "rule" | "ai" | "community";
  /** Tonalité — influe sur l'icône et la couleur. */
  severity: "ok" | "info" | "warn" | "danger";
}

interface SignalTimelineProps {
  signals: readonly Signal[];
  className?: string;
}

const severityIcon: Record<Signal["severity"], LucideIcon> = {
  ok: CheckCircle2,
  info: Info,
  warn: CircleAlert,
  danger: CircleAlert,
};

const severityColor: Record<Signal["severity"], string> = {
  ok: "text-emerald-600",
  info: "text-brand-600",
  warn: "text-amber-600",
  danger: "text-danger-600",
};

export function SignalTimeline({
  signals,
  className = "",
}: SignalTimelineProps): React.JSX.Element {
  if (signals.length === 0) {
    return (
      <p className="text-sm text-slate-500">Aucun signal particulier détecté.</p>
    );
  }

  return (
    <ol
      className={`space-y-3 ${className}`}
      aria-label="Signaux détectés"
    >
      {signals.map((s, i) => {
        const Icon = severityIcon[s.severity];
        return (
          <li
            key={i}
            className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4"
          >
            <Icon
              className={`mt-0.5 h-5 w-5 shrink-0 ${severityColor[s.severity]}`}
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="text-sm text-slate-800">{s.label}</p>
            </div>
            <ProvenanceBadge kind={s.kind} />
          </li>
        );
      })}
    </ol>
  );
}
