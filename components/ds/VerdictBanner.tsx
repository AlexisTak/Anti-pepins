// components/ds/VerdictBanner.tsx
// Bandeau de verdict pleine largeur — le bloc le plus visible du résultat d'analyse.
// Couleur + icône + verbe d'action à l'impératif. Lisible sans lire.

import * as React from "react";
import { RISK_CONFIG, type RiskLevel } from "@/components/ds/primitives";

interface VerdictBannerProps {
  level: RiskLevel;
  /** Score 0-100 — affiché en grand à droite. */
  score: number;
  /** Verbe d'action à l'impératif (ex: "Ne cliquez pas"). */
  imperative: string;
  /** Sous-titre court (ex: "Cette arnaque imite un transporteur"). */
  subline?: string;
  className?: string;
}

export function VerdictBanner({
  level,
  score,
  imperative,
  subline,
  className = "",
}: VerdictBannerProps): React.JSX.Element {
  const config = RISK_CONFIG[level];
  const Icon = config.icon;

  // En critical seulement, le bandeau passe en négatif : fond plein de l'encre
  // du niveau, texte blanc. Les autres niveaux restent en encre foncée sur
  // teinte claire. L'inversion vit ici, pas dans RISK_CONFIG, sinon les autres
  // consommateurs (la jauge) peignent du blanc sur du blanc.
  const isInverted = level === "critical";

  return (
    <div
      role={level === "critical" || level === "dangerous" ? "alert" : "status"}
      aria-live={level === "critical" ? "assertive" : "polite"}
      className={[
        "flex flex-col gap-4 rounded-2xl border-2 p-6 sm:flex-row sm:items-center sm:gap-6 sm:p-8",
        isInverted
          ? "border-danger-700 shadow-lg"
          : "shadow-sm",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        backgroundColor: isInverted ? config.fg : config.bg,
        borderColor: isInverted ? config.fg : config.border,
        color: isInverted ? "#FFFFFF" : config.fg,
      }}
    >
      {/* Icône */}
      <div
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full"
        style={{
          backgroundColor: isInverted ? "rgba(255,255,255,0.12)" : config.bg,
          color: isInverted ? "#FFFFFF" : config.fg,
        }}
        aria-hidden="true"
      >
        <Icon className="h-8 w-8" />
      </div>

      {/* Texte */}
      <div className="flex-1 min-w-0">
        <p
          className="text-xs font-bold uppercase tracking-wider opacity-80"
          aria-hidden="true"
        >
          {config.shortLabel} — Score {score}/100
        </p>
        <h2 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">
          {imperative}
        </h2>
        {subline ? (
          <p className="mt-2 text-base opacity-90">{subline}</p>
        ) : null}
      </div>
    </div>
  );
}
