// components/ds/RiskGauge.tsx
// Jauge de risque 0-100, animée, accessible, lisible aux lecteurs d'écran.
//
// Pourquoi un composant client : animation CSS via @keyframes (pas de JS,
// pas de Framer Motion, pas de useEffect) + reveal une seule fois. Mais on
// veut aussi `useReducedMotion` pour respecter la préférence système.
// → 'use client' minimal.

"use client";

import * as React from "react";
import { scoreToRisk, RISK_CONFIG, type RiskLevel } from "@/components/ds/primitives";

interface RiskGaugeProps {
  /** Score 0-100. Au-delà de 100, on clampe. */
  score: number;
  /** Niveau override (sinon calculé depuis score). */
  level?: RiskLevel;
  /** Délai d'animation en ms (utile pour la cascade). */
  delay?: number;
  className?: string;
}

const RADIUS = 56;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function RiskGauge({
  score,
  level,
  delay = 0,
  className = "",
}: RiskGaugeProps): React.JSX.Element {
  const safe = Math.max(0, Math.min(100, Math.round(score)));
  const config = RISK_CONFIG[level ?? scoreToRisk(safe)];
  const Icon = config.icon;
  const offset = CIRCUMFERENCE * (1 - safe / 100);

  return (
    <div
      role="img"
      aria-label={`Score de risque : ${safe} sur 100, niveau ${config.label.toLowerCase()}`}
      className={`inline-flex flex-col items-center gap-3 ${className}`}
    >
      <div className="relative h-40 w-40">
        <svg
          viewBox="0 0 140 140"
          className="h-full w-full -rotate-90"
          aria-hidden="true"
        >
          {/* Piste */}
          <circle
            cx="70"
            cy="70"
            r={RADIUS}
            fill="none"
            stroke="var(--border)"
            strokeWidth="12"
          />
          {/* Arc coloré — anime via stroke-dashoffset */}
          <circle
            className="risk-gauge-arc"
            cx="70"
            cy="70"
            r={RADIUS}
            fill="none"
            stroke={config.fg}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE}
            style={
              {
                "--risk-gauge-circumference": `${CIRCUMFERENCE}`,
                "--risk-gauge-offset": `${offset}`,
                "--risk-gauge-delay": `${delay}ms`,
              } as React.CSSProperties
            }
          />
        </svg>

        {/* Centre : icône + chiffre */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <Icon
            className="h-7 w-7"
            style={{ color: config.fg }}
            aria-hidden="true"
          />
          <span
            className="mt-1 text-3xl font-bold tabular-nums"
            style={{ color: config.fg }}
            aria-hidden="true"
          >
            {safe}
          </span>
          <span className="text-xs font-medium text-slate-500" aria-hidden="true">
            / 100
          </span>
        </div>
      </div>

      {/* Niveau — sous la jauge, lisible */}
      <div
        className="rounded-full border px-3 py-1 text-sm font-semibold"
        style={{
          backgroundColor: config.bg,
          borderColor: config.border,
          color: config.fg,
        }}
      >
        {config.label}
      </div>

      {/* Texte pour les lecteurs d'écran */}
      <span className="sr-only">
        Score {safe} sur 100, niveau {config.label}.
      </span>
    </div>
  );
}
