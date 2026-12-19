// components/ds/primitives.tsx
// Design System V2 — Primitives (Server Components par défaut)
//
// Button, Input, Card, Badge, Alert — tous les variants + tous les états.
// Pas de dépendance externe, pas de shadcn CLI, pas de JS inutile.
// Style "Institutional Tech" : bleu profond, focus ring 3px, cibles 44px+.

import * as React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  OctagonAlert,
  Sparkles,
  CircleAlert,
  CircleCheck,
  Info as InfoIcon,
  Binary,
  type LucideIcon,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────
// BUTTON
// ─────────────────────────────────────────────────────────────────────────

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  // Variants pour les CTA posés sur un fond sombre (bandeaux, hero).
  // Ne surchargez pas `outline`/`secondary` avec `text-white` en className :
  // ces variants portent `bg-white`, et Tailwind n'annule pas le fond pour
  // autant — on obtient du blanc sur blanc.
  | "inverse"
  | "outline-inverse";
export type ButtonSize = "sm" | "md" | "lg" | "xl";

const baseButton =
  "inline-flex items-center justify-center gap-2 font-semibold rounded-md " +
  "transition-colors duration-150 " +
  "focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:ring-brand-600 " +
  "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none " +
  "active:translate-y-px";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-700 text-white shadow-sm hover:bg-brand-800 active:bg-brand-900",
  secondary:
    "bg-brand-100 text-brand-900 border border-brand-200 hover:bg-brand-200 active:bg-brand-300",
  outline:
    "border-2 border-brand-700 text-brand-700 bg-white hover:bg-brand-50 hover:border-brand-800 active:bg-brand-100 focus-visible:border-brand-700 focus-visible:ring-2 focus-visible:ring-brand-700/50",
  ghost:
    "text-slate-900 hover:bg-slate-100 active:bg-slate-200 focus-visible:text-slate-900",
  danger:
    "bg-danger-600 text-white shadow-sm hover:bg-danger-700 active:bg-danger-700",
  inverse:
    "bg-white text-brand-700 shadow-sm hover:bg-brand-50 active:bg-brand-100 focus-visible:ring-white",
  "outline-inverse":
    "border-2 border-white/70 bg-transparent text-white hover:bg-white/10 hover:border-white active:bg-white/20 focus-visible:ring-white",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9  px-3  text-sm  min-w-[64px]",
  md: "h-11 px-4  text-base min-w-[80px]",
  lg: "h-12 px-6  text-base min-w-[96px]",
  xl: "h-14 px-8  text-lg  min-w-[120px]",
};

interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
  className?: string;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon: LeftIcon,
      rightIcon: RightIcon,
      className = "",
      children,
      disabled,
      type = "button",
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={`${baseButton} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...rest}
      >
        {isLoading ? (
          <>
            <svg
              className="h-4 w-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeOpacity="0.25"
                strokeWidth="4"
              />
              <path
                d="M22 12a10 10 0 0 1-10 10"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
            <span>{children}</span>
          </>
        ) : (
          <>
            {LeftIcon ? <LeftIcon className="h-4 w-4" aria-hidden="true" /> : null}
            <span>{children}</span>
            {RightIcon ? <RightIcon className="h-4 w-4" aria-hidden="true" /> : null}
          </>
        )}
      </button>
    );
  },
);

// Bouton-lien (variants identiques, rendu en <Link> ou <a>)
interface LinkButtonProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className"> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  external?: boolean;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
  className?: string;
  children: React.ReactNode;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  external = false,
  leftIcon: LeftIcon,
  rightIcon: RightIcon,
  className = "",
  children,
  ...rest
}: LinkButtonProps): React.JSX.Element {
  const classes = `${baseButton} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  const content = (
    <>
      {LeftIcon ? <LeftIcon className="h-4 w-4" aria-hidden="true" /> : null}
      <span>{children}</span>
      {RightIcon ? <RightIcon className="h-4 w-4" aria-hidden="true" /> : null}
    </>
  );

  if (external || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return (
      <a
        href={href}
        className={classes}
        target={href.startsWith("mailto:") || href.startsWith("tel:") ? undefined : "_blank"}
        rel="noopener noreferrer"
        {...rest}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={classes} {...rest}>
      {content}
    </Link>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// INPUT / TEXTAREA
// ─────────────────────────────────────────────────────────────────────────

interface FieldShellProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
  readonly required?: boolean;
  readonly optional?: boolean;
  readonly children: React.ReactNode;
  readonly leftAdornment?: React.ReactNode;
}

export function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  optional,
  children,
  leftAdornment,
}: FieldShellProps): React.JSX.Element {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="flex items-center justify-between text-sm font-semibold text-slate-800"
      >
        <span>
          {label}
          {required ? <span className="text-danger-600 ml-0.5" aria-hidden="true">*</span> : null}
        </span>
        {optional ? (
          <span className="text-xs font-normal text-slate-500">Facultatif</span>
        ) : null}
      </label>
      <div className="relative">
        {leftAdornment ? (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            {leftAdornment}
          </div>
        ) : null}
        {React.isValidElement(children)
          ? React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
              id,
              "aria-describedby": describedBy,
              "aria-invalid": error ? true : undefined,
            })
          : children}
      </div>
      {hint ? (
        <p id={hintId} className="text-sm text-slate-600">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          className="flex items-center gap-1.5 text-sm font-medium text-danger-700"
          role="alert"
        >
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "className" | "size"> {
  hasError?: boolean;
  leftIcon?: LucideIcon;
  className?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { hasError, leftIcon: LeftIcon, className = "", type = "text", ...rest },
  ref,
) {
  return (
    <div className="relative">
      {LeftIcon ? (
        <LeftIcon
          className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
      ) : null}
      <input
        ref={ref}
        type={type}
        className={[
          "block h-12 w-full rounded-md border bg-white px-4 text-base text-slate-900 placeholder-slate-400 shadow-sm",
          "transition-colors duration-150",
          "focus:outline-none focus:ring-3 focus:ring-offset-0",
          LeftIcon ? "pl-11" : "",
          hasError
            ? "border-danger-500 focus:border-danger-600 focus:ring-danger-200"
            : "border-slate-300 focus:border-brand-600 focus:ring-brand-200",
          "disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      />
    </div>
  );
});

// ─────────────────────────────────────────────────────────────────────────
// SELECT
// ─────────────────────────────────────────────────────────────────────────

interface TextAreaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> {
  hasError?: boolean;
  className?: string;
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea({ hasError, className = "", rows = 4, ...rest }, ref) {
    return (
      <textarea
        ref={ref}
        rows={rows}
        className={[
          "block w-full rounded-md border bg-white px-4 py-3 text-base text-slate-900 placeholder-slate-400 shadow-sm resize-y",
          "transition-colors duration-150",
          "focus:outline-none focus:ring-3 focus:ring-offset-0",
          hasError
            ? "border-danger-500 focus:border-danger-600 focus:ring-danger-200"
            : "border-slate-300 focus:border-brand-600 focus:ring-brand-200",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      />
    );
  },
);

export interface SelectOption<V extends string = string> {
  readonly value: V;
  readonly label: string;
}

interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "className" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  hasError?: boolean;
  className?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ hasError, className = "", options, value, onChange, ...rest }, ref) {
    return (
      <select
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={[
          "block h-12 w-full rounded-md border bg-white px-4 text-base text-slate-900 shadow-sm",
          "focus:outline-none focus:ring-3 focus:ring-offset-0",
          hasError
            ? "border-danger-500 focus:border-danger-600 focus:ring-danger-200"
            : "border-slate-300 focus:border-brand-600 focus:ring-brand-200",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  },
);

// ─────────────────────────────────────────────────────────────────────────
// CHECKBOX
// ─────────────────────────────────────────────────────────────────────────

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: React.ReactNode;
  id?: string;
  required?: boolean;
  className?: string;
  disabled?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ checked, onChange, label, id, required, className = "", disabled }, ref) {
    return (
      <label className={`flex items-start gap-3 ${className}`}>
        <input
          ref={ref}
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          required={required}
          disabled={disabled}
          className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-brand-600 focus:ring-3 focus:ring-brand-200 disabled:opacity-50"
        />
        <span className="text-sm text-slate-700">{label}</span>
      </label>
    );
  },
);

// Shim rétrocompatibilité — accepte le contrat des anciens composants
// (value/onChange avec string) ET le contrat natif DOM (e.target.value).
function unwrapValue<T>(arg: T | React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>): T {
  if (
    arg != null &&
    typeof arg === "object" &&
    "target" in arg &&
    (arg as { target?: unknown }).target instanceof HTMLElement
  ) {
    return ((arg as React.ChangeEvent<HTMLInputElement>).target.value as unknown) as T;
  }
  return arg as T;
}

// ─────────────────────────────────────────────────────────────────────────
// RETROCOMPAT — alias de signature pour les anciens appels
// `value=""` / `onChange={(v) => ...}` du code legacy.
// Le code appelle `<Input value={x} onChange={(v) => setX(v)} />`.
// On expose donc des versions qui acceptent ce contrat.
// ─────────────────────────────────────────────────────────────────────────

interface LegacyInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "className"> {
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
  className?: string;
  leftIcon?: LucideIcon;
}

export const LegacyInput = React.forwardRef<HTMLInputElement, LegacyInputProps>(
  function LegacyInput(
    { hasError, leftIcon: LeftIcon, className = "", type = "text", value, onChange, ...rest },
    ref,
  ) {
    return (
      <Input
        ref={ref}
        type={type}
        value={value}
        onChange={(e) => onChange(unwrapValue<string>(e))}
        hasError={hasError}
        leftIcon={LeftIcon}
        className={className}
        {...rest}
      />
    );
  },
);

interface LegacyTextAreaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value" | "className"> {
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
  className?: string;
}

export const LegacyTextArea = React.forwardRef<HTMLTextAreaElement, LegacyTextAreaProps>(
  function LegacyTextArea({ hasError, className = "", rows = 4, value, onChange, ...rest }, ref) {
    return (
      <TextArea
        ref={ref}
        rows={rows}
        value={value}
        onChange={(e) => onChange(unwrapValue<string>(e))}
        hasError={hasError}
        className={className}
        {...rest}
      />
    );
  },
);

interface LegacyCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  id?: string;
  required?: boolean;
  className?: string;
}

export function LegacyCheckbox(props: LegacyCheckboxProps): React.JSX.Element {
  return <Checkbox {...props} label={props.label} />;
}

// ─────────────────────────────────────────────────────────────────────────
// BADGE
// ─────────────────────────────────────────────────────────────────────────

export type BadgeTone =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "signal"; // pour tout ce qui vient de l'IA

const badgeTone: Record<BadgeTone, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  brand:   "bg-brand-50 text-brand-700 border-brand-200",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  danger:  "bg-red-50 text-red-700 border-red-200",
  signal:  "bg-signal-500/10 text-signal-600 border-signal-500/30", // cyan
};

interface BadgeProps {
  tone?: BadgeTone;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}

export function Badge({
  tone = "neutral",
  icon: Icon,
  children,
  className = "",
}: BadgeProps): React.JSX.Element {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeTone[tone]} ${className}`}
    >
      {Icon ? <Icon className="h-3 w-3" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// ALERT
// ─────────────────────────────────────────────────────────────────────────

export type AlertTone = "info" | "success" | "warning" | "danger";

const alertTone: Record<AlertTone, { container: string; icon: LucideIcon }> = {
  info:    { container: "bg-brand-50 border-brand-200 text-brand-900",     icon: InfoIcon },
  success: { container: "bg-emerald-50 border-emerald-200 text-emerald-900", icon: CircleCheck },
  warning: { container: "bg-amber-50 border-amber-200 text-amber-900",     icon: CircleAlert },
  danger:  { container: "bg-red-50 border-red-200 text-red-900",            icon: CircleAlert },
};

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Alert({
  tone = "info",
  title,
  children,
  className = "",
}: AlertProps): React.JSX.Element {
  const config = alertTone[tone];
  const Icon = config.icon;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex gap-3 rounded-lg border p-4 ${config.container} ${className}`}
    >
      <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 text-sm">
        {title ? <p className="font-semibold mb-1">{title}</p> : null}
        <div className="text-current/90">{children}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// CARD
// ─────────────────────────────────────────────────────────────────────────

interface CardProps {
  readonly children: React.ReactNode;
  readonly className?: string;
  readonly as?: "div" | "article" | "section";
}

export function Card({
  children,
  className = "",
  as: As = "div",
}: CardProps): React.JSX.Element {
  return (
    <As
      className={`rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow duration-150 hover:shadow-md ${className}`}
    >
      {children}
    </As>
  );
}

export function CardHeader({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-6 border-b border-slate-200 ${className}`}>{children}</div>;
}

export function CardBody({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-6 border-t border-slate-200 ${className}`}>{children}</div>;
}

// ─────────────────────────────────────────────────────────────────────────
// RISK INDICATOR — jauge + icône + label
// ─────────────────────────────────────────────────────────────────────────

export type RiskLevel = "uncertain" | "safe" | "low" | "suspicious" | "dangerous" | "critical";

export interface RiskConfig {
  label: string;
  shortLabel: string;
  /** Icône Lucide. */
  icon: LucideIcon;
  /** HEX pour la couleur sémantique. */
  fg: string;
  bg: string;
  border: string;
  /** Valeur min/max pour la jauge (0-100). */
  range: [number, number];
}

export const RISK_CONFIG: Record<RiskLevel, RiskConfig> = {
  uncertain: {
    label: "Impossible de conclure",
    shortLabel: "Analyse incomplète",
    icon: ShieldAlert,
    fg: "#854D0E",
    bg: "#FEFCE8",
    border: "#FDE68A",
    range: [0, 100],
  },
  safe: {
    label: "Aucun signal détecté",
    shortLabel: "Aucun signal",
    icon: ShieldCheck,
    fg: "#065F46",
    bg: "#ECFDF5",
    border: "#A7F3D0",
    range: [0, 15],
  },
  low: {
    label: "Risque faible",
    shortLabel: "Faible",
    icon: ShieldCheck,
    fg: "#854D0E",
    bg: "#FEFCE8",
    border: "#FDE68A",
    range: [16, 29],
  },
  suspicious: {
    label: "Suspect — soyez prudent",
    shortLabel: "Suspect",
    icon: ShieldAlert,
    fg: "#9A3412",
    bg: "#FFF7ED",
    border: "#FDBA74",
    range: [30, 50],
  },
  dangerous: {
    label: "Dangereux — ne cliquez pas",
    shortLabel: "Dangereux",
    icon: ShieldX,
    fg: "#991B1B",
    bg: "#FEF2F2",
    border: "#FCA5A5",
    range: [51, 75],
  },
  // Même convention que les autres niveaux : `fg` est une encre foncée, `bg` une
  // teinte claire. Le rendu « bandeau plein rouge » du critical est produit par
  // VerdictBanner, qui inverse lui-même ces deux valeurs. L'inverser ici rendait
  // la jauge blanche sur fond blanc.
  critical: {
    label: "Très dangereux — bloquez et signalez",
    shortLabel: "Critique",
    icon: OctagonAlert,
    fg: "#7F1D1D",
    bg: "#FEF2F2",
    border: "#991B1B",
    range: [76, 100],
  },
};

/** Détermine le niveau de risque à partir d'un score 0-100. */
export function scoreToRisk(score: number): RiskLevel {
  if (score >= 76) return "critical";
  if (score >= 51) return "dangerous";
  if (score >= 30) return "suspicious";
  if (score >= 16) return "low";
  return "safe";
}

// ─────────────────────────────────────────────────────────────────────────
// PROVENANCE BADGE — distingue règle déterministe vs IA probabiliste
// Différenciateur clé du produit V2.
// ─────────────────────────────────────────────────────────────────────────

export function ProvenanceBadge({ kind }: { kind: "rule" | "ai" | "community" }): React.JSX.Element {
  if (kind === "ai") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-signal-500/30 bg-signal-500/10 px-2 py-0.5 text-[11px] font-semibold text-signal-600">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        IA
      </span>
    );
  }
  if (kind === "community") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
        <Binary className="h-3 w-3" aria-hidden="true" />
        Communauté
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
      <Binary className="h-3 w-3" aria-hidden="true" />
      Règle
    </span>
  );
}
