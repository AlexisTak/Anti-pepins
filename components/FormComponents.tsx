// Module partagé, volontairement sans 'use client'.
//
// Ces composants sont présentationnels et prennent une icône Lucide en prop.
// Marquer le fichier 'use client' en ferait une frontière serveur/client : un
// Server Component comme /about ne pourrait plus leur passer `icon={Shield}`,
// car un composant n'est pas sérialisable (« Functions cannot be passed
// directly to Client Components »).
//
// Sans la directive, les consommateurs clients (FAQClient…)
// l'embarquent dans leur bundle, et /about le rend côté serveur. Les seuls
// composants à prendre des callbacks (FormWizard, SuccessMessage) ne sont
// appelés que depuis des Client Components — ne pas les utiliser depuis un
// Server Component.
import React, { ReactNode } from 'react';
import { Check, type LucideIcon } from 'lucide-react';

interface FormWizardProps {
  readonly currentStep: number;
  readonly totalSteps: number;
  readonly stepTitle: string;
  readonly stepDescription?: string;
  readonly headingRef?: React.Ref<HTMLHeadingElement>;
  readonly children: ReactNode;
  readonly onPrevious?: () => void;
  readonly onNext?: () => void;
  readonly nextDisabled?: boolean;
  readonly isLastStep?: boolean;
}

/**
 * Assistant visuel avec progression (wizard form)
 */
export function FormWizard({
  currentStep,
  totalSteps,
  stepTitle,
  stepDescription,
  headingRef,
  children,
  onPrevious,
  onNext,
  nextDisabled,
  isLastStep,
}: FormWizardProps): React.JSX.Element {
  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="space-y-6">
      {/* Barre de progression */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Étape {currentStep} sur {totalSteps}
          </h2>
          <span className="text-sm text-slate-500 font-medium">{Math.round(progress)}%</span>
        </div>
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full w-full origin-left bg-emerald-500 transition-transform duration-300"
            style={{ transform: `scaleX(${progress / 100})` }}
            role="progressbar"
            aria-label="Progression du formulaire"
            aria-valuenow={currentStep}
            aria-valuemin={1}
            aria-valuemax={totalSteps}
          />
        </div>
      </div>

      {/* Contenu étape */}
      <div className="space-y-2">
        <h3 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-slate-900">{stepTitle}</h3>
        {stepDescription && (
          <p className="text-base text-slate-600">{stepDescription}</p>
        )}
      </div>

      {/* Formulaire */}
      <div className="space-y-6 bg-white p-6 rounded-xl border-2 border-slate-200">
        {children}
      </div>

      {/* Boutons navigation */}
      <div className="flex justify-between items-center pt-6 border-t-2 border-slate-200">
        <button
          type="button"
          onClick={onPrevious}
          disabled={currentStep === 1}
          className="px-6 py-3 text-base font-bold rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          ← Retour
        </button>
        <div className="flex gap-2">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={`w-2.5 h-2.5 rounded-full transition-all ${
                i < currentStep
                  ? 'bg-emerald-500'
                  : i === currentStep - 1
                    ? 'bg-emerald-500 scale-125'
                    : 'bg-slate-300'
              }`}
            />
          ))}
        </div>
        {onNext && <button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          className="px-6 py-3 text-base font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {isLastStep ? 'Terminer' : 'Suivant'} →
        </button>}
      </div>
    </div>
  );
}

interface FieldGroupProps {
  readonly label: string;
  readonly htmlFor?: string;
  readonly hint?: string;
  readonly required?: boolean;
  readonly icon?: LucideIcon;
  readonly children: ReactNode;
}

/**
 * Groupe de champs avec icône et description
 */
export function FieldGroup({
  label,
  htmlFor,
  hint,
  required,
  icon: Icon,
  children,
}: FieldGroupProps): React.JSX.Element {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {Icon ? <Icon className="h-5 w-5 shrink-0 text-slate-700" aria-hidden="true" /> : null}
        <label htmlFor={htmlFor} className="text-lg font-bold text-slate-900">
          {label}
          {required ? <span className="ml-1 text-red-600">*</span> : null}
        </label>
      </div>
      {hint ? <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="ml-7 text-sm text-slate-600">{hint}</p> : null}
      <div className="ml-7">{children}</div>
    </div>
  );
}

interface StepIndicatorProps {
  readonly steps: readonly { icon: LucideIcon; label: string; description: string }[];
  readonly currentStep: number;
}

/**
 * Indicateur d'étapes horizontal
 */
export function StepIndicator({ steps, currentStep }: StepIndicatorProps): React.JSX.Element {
  return (
    <div className="space-y-8">
      <div className="relative flex justify-between">
        {/* Ligne de progression */}
        <div className="absolute top-8 right-0 left-0 -z-10 h-1 bg-slate-200" />
        <div
          className="absolute top-8 left-0 -z-10 h-1 w-full origin-left bg-emerald-500 transition-transform duration-300"
          style={{ transform: `scaleX(${(currentStep - 1) / (steps.length - 1)})` }}
        />

        {/* Étapes */}
        {steps.map((step, index) => {
          const stepNum = index + 1;
          const isActive = stepNum === currentStep;
          const isCompleted = stepNum < currentStep;
          const Icon = step.icon;

          return (
            <div key={index} className="flex flex-col items-center">
              <div
                className={`flex h-16 w-16 items-center justify-center rounded-full border-4 text-2xl font-bold transition-transform transition-colors transition-shadow ${
                  isCompleted
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-700'
                    : isActive
                      ? 'scale-110 border-emerald-600 bg-emerald-500 text-white shadow-lg'
                      : 'border-slate-300 bg-slate-100 text-slate-600'
                }`}
              >
                {isCompleted ? <Check className="h-7 w-7" aria-hidden="true" /> : <Icon className="h-7 w-7" aria-hidden="true" />}
              </div>
              <p className="mt-3 max-w-24 text-center text-sm font-bold text-slate-900">
                {step.label}
              </p>
              <p className="mt-1 max-w-24 text-center text-xs text-slate-500">
                {step.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SuccessMessageProps {
  readonly title: string;
  readonly description: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly icon?: LucideIcon;
}

/**
 * Message de succès avec CTA
 */
export function SuccessMessage({
  title,
  description,
  actionLabel,
  onAction,
  icon: Icon,
}: SuccessMessageProps): React.JSX.Element {
  return (
    <div className="space-y-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-8 text-center">
      {Icon ? (
        <span
          aria-hidden="true"
          className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
        >
          <Icon className="h-9 w-9" />
        </span>
      ) : null}
      <h2 className="text-3xl font-bold text-emerald-900">{title}</h2>
      <p className="mx-auto max-w-2xl text-lg leading-relaxed text-emerald-800">
        {description}
      </p>
      {actionLabel && onAction ? (
        <button
          onClick={onAction}
          className="mt-6 inline-block rounded-xl bg-emerald-600 px-8 py-3 font-bold text-white transition hover:bg-emerald-700"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

interface HelpBoxProps {
  readonly title: string;
  readonly icon?: LucideIcon;
  readonly children: ReactNode;
  readonly variant?: 'info' | 'tip' | 'warning';
}

/**
 * Boîte d'aide contextuelle
 */
export function HelpBox({
  title,
  icon: Icon,
  children,
  variant = 'info',
}: HelpBoxProps): React.JSX.Element {
  const variantStyles = {
    info: 'bg-blue-50 border-blue-200 text-blue-900',
    tip: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
  };

  return (
    <div className={`border-l-4 border-l-offset-2 p-4 rounded-lg space-y-2 ${variantStyles[variant]}`}>
      <div className="flex items-center gap-2">
        {Icon ? <Icon className="h-5 w-5 shrink-0" aria-hidden="true" /> : null}
        {/* h3 et non h4 : ces encarts suivent toujours un titre de section h2,
            un h4 créerait un saut de niveau dans le plan du document. */}
        <h3 className="font-bold">{title}</h3>
      </div>
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  );
}

interface CounterProps {
  readonly current: number;
  readonly max: number;
  readonly label?: string;
}

/**
 * Compteur de caractères / éléments
 */
export function Counter({ current, max, label }: CounterProps): React.JSX.Element {
  const percentage = (current / max) * 100;
  const color =
    percentage < 50 ? 'text-green-600' : percentage < 80 ? 'text-amber-600' : 'text-red-600';

  return (
    <div className="flex items-center gap-2">
      <span className={`text-sm font-semibold ${color}`}>
        {current} {label ? `${label}` : ''} / {max}
      </span>
      <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${
            percentage < 50
              ? 'bg-green-500'
              : percentage < 80
                ? 'bg-amber-500'
                : 'bg-red-500'
          }`}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}

interface TimelineItem {
  readonly icon: LucideIcon;
  readonly title: string;
  readonly description: string;
}

interface TimelineProps {
  readonly items: readonly TimelineItem[];
}

/**
 * Timeline verticale
 */
export function Timeline({ items }: TimelineProps): React.JSX.Element {
  return (
    <div className="space-y-6">
      {items.map((item, index) => {
        const Icon = item.icon;
        return (
          <div key={index} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-300 bg-emerald-100">
                <Icon className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              </div>
              {index < items.length - 1 ? (
                <div className="mt-2 h-12 w-1 bg-emerald-200" />
              ) : null}
            </div>
            <div className="pt-2 pb-6">
              <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{item.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
