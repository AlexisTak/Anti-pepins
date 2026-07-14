"use client";
// components/ui.tsx
// Re-export rétrocompatibilité — redirige vers components/ds/primitives.tsx (V2).
// Les pages peuvent migrer progressivement vers `@/components/ds/primitives`.
//
// IMPORTANT : Input / TextArea / Select / Checkbox sont ici exposés en version
// "legacy" (contrat `value + onChange(value)`) pour ne PAS casser les 16+ pages
// qui utilisent ce contrat. Les nouvelles pages doivent importer
// directement depuis `@/components/ds/primitives` (contrat DOM standard).

export {
  Button,
  LinkButton,
  Badge,
  Alert,
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  FieldShell,
  RISK_CONFIG,
  scoreToRisk,
  ProvenanceBadge,
} from "@/components/ds/primitives";

export type {
  ButtonVariant,
  ButtonSize,
  BadgeTone,
  AlertTone,
  RiskLevel,
  RiskConfig,
} from "@/components/ds/primitives";

// Legacy : ancien contrat `value + onChange(value)` (pages existantes).
export { LegacyInput as Input } from "@/components/ds/primitives";
export { LegacyTextArea as TextArea } from "@/components/ds/primitives";
export { LegacyCheckbox as Checkbox } from "@/components/ds/primitives";

// Select — déjà en contrat legacy-friendly dans V2.
export { Select } from "@/components/ds/primitives";

// Section + CodeBlock + FAQItem + SearchBar — legacy, conservés pour rétrocompat.
import * as React from "react";
import { useState } from "react";

export function Section({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}): React.JSX.Element {
  return (
    <section className={`mb-8 ${className}`}>
      <h2 className="mb-4 text-2xl font-bold text-slate-900">{title}</h2>
      <div className="text-slate-700">{children}</div>
    </section>
  );
}

export function CodeBlock({
  language = "bash",
  children,
}: {
  language?: string;
  children: string;
}): React.JSX.Element {
  return (
    <div className="relative">
      <pre
        className={`language-${language} overflow-x-auto rounded-md bg-slate-900 p-4 text-slate-100`}
      >
        <code className="text-sm">{children}</code>
      </pre>
    </div>
  );
}

export function FAQItem({
  question,
  answer,
  defaultOpen = false,
}: {
  question: string;
  answer: React.ReactNode;
  defaultOpen?: boolean;
}): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-200 py-4">
      <button
        type="button"
        className="flex w-full items-center justify-between text-left font-semibold text-slate-900 hover:text-brand-700"
        onClick={() => setIsOpen((p) => !p)}
        aria-expanded={isOpen}
      >
        {question}
        <span aria-hidden="true" className="text-xl font-light">
          {isOpen ? "−" : "+"}
        </span>
      </button>
      {isOpen ? <div className="mt-2 text-slate-600">{answer}</div> : null}
    </div>
  );
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Rechercher...",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}): React.JSX.Element {
  return (
    <div className="mb-6">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-slate-300 px-4 py-2 text-slate-900 shadow-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-200"
      />
    </div>
  );
}

// TechBadge legacy — non exposé en V2 mais référencé potentiellement.
export function TechBadge({
  name,
  color = "bg-brand-100",
  textColor = "text-brand-800",
}: {
  name: string;
  color?: string;
  textColor?: string;
}): React.JSX.Element {
  return (
    <span
      className={`inline-block rounded-full border border-slate-200 px-3 py-1 text-sm font-bold uppercase tracking-wide ${color} ${textColor}`}
    >
      {name}
    </span>
  );
}

// CallToAction legacy — réexport rétrocompat pour FAQClient.
export function CallToAction({
  href,
  text,
  className = "",
}: {
  href: string;
  text: string;
  className?: string;
}): React.JSX.Element {
  const isMailto = href.startsWith("mailto:");
  return (
    <div className={`my-8 ${className}`}>
      <a
        href={href}
        target={isMailto ? undefined : "_blank"}
        rel={isMailto ? undefined : "noopener noreferrer"}
        className="inline-flex items-center justify-center rounded-md border border-brand-300 bg-brand-600 px-6 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
      >
        {text}
      </a>
    </div>
  );
}

// Ré-export rétrocompat des types
export type ButtonVariantLegacy = "primary" | "secondary" | "outline" | "ghost";
