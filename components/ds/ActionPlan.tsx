// components/ds/ActionPlan.tsx
// Plan d'action numéroté après un résultat d'analyse. Permet le parcours
// de rattrapage ("J'ai déjà cliqué, que faire ?") absent du produit actuel.

import * as React from "react";
import { ArrowRight, Phone, type LucideIcon } from "lucide-react";
import Link from "next/link";

export interface ActionStep {
  text: React.ReactNode;
  /** CTA optionnel attaché à l'étape. */
  cta?: { label: string; href: string; external?: boolean; icon?: LucideIcon };
}

interface ActionPlanProps {
  steps: readonly ActionStep[];
  /** Titre du bloc. */
  title?: string;
  className?: string;
}

export function ActionPlan({
  steps,
  title = "Que faire maintenant",
  className = "",
}: ActionPlanProps): React.JSX.Element {
  return (
    <section
      aria-labelledby="action-plan-title"
      className={`rounded-xl border border-slate-200 bg-slate-50 p-6 ${className}`}
    >
      <h3
        id="action-plan-title"
        className="mb-4 text-lg font-bold text-slate-900"
      >
        {title}
      </h3>
      <ol className="space-y-3">
        {steps.map((step, i) => (
          <li key={i} className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white"
            >
              {i + 1}
            </span>
            <div className="flex-1 pt-0.5">
              <p className="text-base text-slate-800">{step.text}</p>
              {step.cta ? (
                <Link
                  href={step.cta.href}
                  target={step.cta.external ? "_blank" : undefined}
                  rel={step.cta.external ? "noopener noreferrer" : undefined}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 rounded"
                >
                  {step.cta.icon ? (
                    <step.cta.icon className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  )}
                  {step.cta.label}
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// Helper pour les CTA téléphoniques (numéro français pré-formaté).
export const PHONE_33700 = "33700";
export const PHONE_17 = "17";
export const PHONE_3919 = "3919";
