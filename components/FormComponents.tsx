'use client';

import React, { ReactNode } from 'react';

interface FormWizardProps {
  readonly currentStep: number;
  readonly totalSteps: number;
  readonly stepTitle: string;
  readonly stepDescription?: string;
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
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
            role="progressbar"
            aria-valuenow={currentStep}
            aria-valuemin={1}
            aria-valuemax={totalSteps}
          />
        </div>
      </div>

      {/* Contenu étape */}
      <div className="space-y-2">
        <h3 className="text-2xl font-bold text-slate-900">{stepTitle}</h3>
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
        <button
          onClick={onNext}
          disabled={nextDisabled}
          className="px-6 py-3 text-base font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {isLastStep ? 'Terminer' : 'Suivant'} →
        </button>
      </div>
    </div>
  );
}

interface FieldGroupProps {
  readonly label: string;
  readonly hint?: string;
  readonly required?: boolean;
  readonly icon?: string;
  readonly children: ReactNode;
}

/**
 * Groupe de champs avec icône et description
 */
export function FieldGroup({
  label,
  hint,
  required,
  icon,
  children,
}: FieldGroupProps): React.JSX.Element {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {icon && <span className="text-2xl">{icon}</span>}
        <label className="text-lg font-bold text-slate-900">
          {label}
          {required && <span className="text-red-600 ml-1">*</span>}
        </label>
      </div>
      {hint && <p className="text-sm text-slate-600 ml-8">{hint}</p>}
      <div className="ml-8">{children}</div>
    </div>
  );
}

interface StepIndicatorProps {
  readonly steps: readonly { icon: string; label: string; description: string }[];
  readonly currentStep: number;
}

/**
 * Indicateur d'étapes horizontal
 */
export function StepIndicator({ steps, currentStep }: StepIndicatorProps): React.JSX.Element {
  return (
    <div className="space-y-8">
      <div className="flex justify-between relative">
        {/* Ligne de progression */}
        <div className="absolute top-8 left-0 right-0 h-1 bg-slate-200 -z-10" />
        <div
          className="absolute top-8 left-0 h-1 bg-emerald-500 -z-10 transition-all duration-300"
          style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
        />

        {/* Étapes */}
        {steps.map((step, index) => {
          const stepNum = index + 1;
          const isActive = stepNum === currentStep;
          const isCompleted = stepNum < currentStep;

          return (
            <div key={index} className="flex flex-col items-center">
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold border-4 transition-all ${
                  isCompleted
                    ? 'bg-emerald-100 border-emerald-500 text-emerald-700'
                    : isActive
                      ? 'bg-emerald-500 border-emerald-600 text-white scale-110 shadow-lg'
                      : 'bg-slate-100 border-slate-300 text-slate-600'
                }`}
              >
                {isCompleted ? '✓' : step.icon}
              </div>
              <p className="mt-3 text-sm font-bold text-center text-slate-900 max-w-24">
                {step.label}
              </p>
              <p className="mt-1 text-xs text-slate-500 text-center max-w-24">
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
  readonly icon?: string;
}

/**
 * Message de succès avec CTA
 */
export function SuccessMessage({
  title,
  description,
  actionLabel,
  onAction,
  icon = '✅',
}: SuccessMessageProps): React.JSX.Element {
  return (
    <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-4 border-green-300 rounded-2xl p-8 text-center space-y-4">
      <div className="text-6xl inline-block">{icon}</div>
      <h2 className="text-3xl font-black text-green-900">{title}</h2>
      <p className="text-lg text-green-800 leading-relaxed max-w-2xl mx-auto">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-xl transition inline-block"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

interface HelpBoxProps {
  readonly title: string;
  readonly icon?: string;
  readonly children: ReactNode;
  readonly variant?: 'info' | 'tip' | 'warning';
}

/**
 * Boîte d'aide contextuelle
 */
export function HelpBox({
  title,
  icon = '💡',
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
        <span className="text-xl">{icon}</span>
        <h4 className="font-bold">{title}</h4>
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

interface TimelineProps {
  readonly items: readonly { icon: string; title: string; description: string }[];
}

/**
 * Timeline verticale
 */
export function Timeline({ items }: TimelineProps): React.JSX.Element {
  return (
    <div className="space-y-6">
      {items.map((item, index) => (
        <div key={index} className="flex gap-4">
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-xl font-bold border-2 border-emerald-300">
              {item.icon}
            </div>
            {index < items.length - 1 && (
              <div className="w-1 h-12 bg-emerald-200 mt-2" />
            )}
          </div>
          <div className="pt-2 pb-6">
            <h4 className="font-bold text-slate-900 text-lg">{item.title}</h4>
            <p className="text-slate-600 text-sm mt-1">{item.description}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
