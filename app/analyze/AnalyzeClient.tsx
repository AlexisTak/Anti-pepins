"use client";

/**
 * Formulaire d'analyse et affichage du verdict.
 *
 * L'état du formulaire passe par `useReducer` : les champs sont
 * interdépendants (changer de type d'analyse réinitialise la valeur, le
 * contexte et l'image), et une cascade de `setState` produisait des rendus
 * intermédiaires incohérents.
 *
 * Compatible Edge Runtime : aucune API Node.js. Les images sont converties en
 * data URL base64 côté client avant l'envoi à /api/analyze.
 */

import React, {
  useReducer,
  useCallback,
  useRef,
  useEffect,
  useMemo,
  useState,
  memo,
} from "react";
import {
  AlertTriangle,
  Ban,
  Bot,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCopy,
  FileText,
  Gavel,
  HelpCircle,
  Info,
  Lightbulb,
  Link2,
  Mail,
  MessageSquare,
  Phone,
  Ruler,
  Scale,
  ScanSearch,
  Search,
  Shield,
  Siren,
  Smartphone,
  Split,
  Target,
  Users,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { MainLayout } from "@/components/layout";
import { Button, TextArea, Select, Input } from "@/components/ui";
import { CloudflareTurnstile } from "@/components/CloudflareTurnstile";
import { AnalysisResultCard as AnalysisResultCardV2 } from "@/components/ds/AnalysisResultCard";
import type {
  AnalysisResult,
  AnalyzableType,
  AnalysisContextFields,
} from "@/lib/analyzer";

// ─── Types stricts ────────────────────────────────────────────────────────────

type AnalysisStatus = "idle" | "loading" | "success" | "error";

/** Union discriminée exhaustive des niveaux de risque */
type RiskLevel = "safe" | "low" | "suspicious" | "dangerous" | "critical";

/** Union discriminée des niveaux de correspondance de nom */
type NameMatchLevel = "exact" | "close" | "partial" | "mismatch" | "unchecked";

/** Mode de scoring IA */
type ScoringMode = "ai-led" | "mixed" | "regex-led";

interface LinkEntry {
  readonly id: string;
  readonly value: string;
}

interface EnrichedFields {
  readonly claimedIdentity?: string;
  readonly actionRequested?: string;
  readonly urgencyLevel?: string;
  readonly howReceived?: string;
  readonly mentionsMoney?: boolean;
  readonly asksForSecrecy?: boolean;
  readonly userComment?: string;
}

interface NameMatchData {
  readonly level: NameMatchLevel;
  readonly officialName: string;
  readonly claimedName: string;
  readonly similarity: number;
  readonly message: string;
}

interface LinkAnalysisItem {
  readonly url: string;
  readonly risk: string;
  readonly scamTypes: readonly string[];
  readonly recommendation: string;
}

type ExtendedResult = AnalysisResult & {
  readonly linkAnalysis?: readonly LinkAnalysisItem[];
};

interface SiretDetails {
  readonly luhnValid?: boolean;
  readonly siretExtracted?: string;
  readonly inseeChecked?: boolean;
  readonly inseeExists?: boolean;
  readonly inseeActive?: boolean;
  readonly companyName?: string;
  readonly companyAddress?: string;
  readonly creationDate?: string;
  readonly nameMatch?: NameMatchData;
}

/** Réponse API discriminée — succès */
interface ApiSuccessResponse {
  readonly success: true;
  readonly data: ExtendedResult;
}

/** Réponse API discriminée — erreur */
interface ApiErrorResponse {
  readonly success: false;
  readonly error?: string;
}

type ApiResponse = ApiSuccessResponse | ApiErrorResponse;

// ─── State formulaire avec useReducer ────────────────────────────────────────

interface FormState {
  readonly analysisType: AnalyzableType | "auto";
  readonly mainValue: string;
  readonly contextFields: AnalysisContextFields;
  readonly emailLinks: readonly LinkEntry[];
  readonly enrichedFields: EnrichedFields;
  readonly siretCompanyName: string;
  /** Data URL base64 de l'image sélectionnée (type "image" uniquement) */
  readonly imageBase64: string;
  /** Nom du fichier image sélectionné, pour affichage et comme valeur de secours */
  readonly imageFileName: string;
}

type FormAction =
  | { type: "SET_TYPE"; payload: AnalyzableType | "auto" }
  | { type: "SET_MAIN_VALUE"; payload: string }
  | {
      type: "SET_CONTEXT_FIELD";
      payload: { key: keyof AnalysisContextFields; value: string };
    }
  | { type: "SET_EMAIL_LINKS"; payload: readonly LinkEntry[] }
  | {
      type: "SET_ENRICHED_FIELD";
      payload: { key: keyof EnrichedFields; value: string | boolean };
    }
  | { type: "SET_SIRET_COMPANY"; payload: string }
  | { type: "SET_IMAGE"; payload: { base64: string; fileName: string } }
  | { type: "CLEAR_IMAGE" }
  | { type: "RESET" };

const FORM_INITIAL_STATE: FormState = {
  analysisType: "auto",
  mainValue: "",
  contextFields: {},
  emailLinks: [],
  enrichedFields: {},
  siretCompanyName: "",
  imageBase64: "",
  imageFileName: "",
};

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "SET_TYPE":
      return { ...FORM_INITIAL_STATE, analysisType: action.payload };
    case "SET_MAIN_VALUE":
      return { ...state, mainValue: action.payload };
    case "SET_CONTEXT_FIELD":
      return {
        ...state,
        contextFields: {
          ...state.contextFields,
          [action.payload.key]: action.payload.value,
        },
      };
    case "SET_EMAIL_LINKS":
      return { ...state, emailLinks: action.payload };
    case "SET_ENRICHED_FIELD":
      return {
        ...state,
        enrichedFields: {
          ...state.enrichedFields,
          [action.payload.key]: action.payload.value,
        },
      };
    case "SET_SIRET_COMPANY":
      return { ...state, siretCompanyName: action.payload };
    case "SET_IMAGE":
      return {
        ...state,
        imageBase64: action.payload.base64,
        imageFileName: action.payload.fileName,
      };
    case "CLEAR_IMAGE":
      return { ...state, imageBase64: "", imageFileName: "" };
    case "RESET":
      return FORM_INITIAL_STATE;
    default:
      // Exhaustivité garantie par TypeScript
      return state;
  }
}

// ─── Type Guards stricts ──────────────────────────────────────────────────────

/** Vérifie qu'une valeur est un objet non-null non-array */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Discrimine ApiSuccessResponse — évite les casts `as` */
function isApiSuccessResponse(value: unknown): value is ApiSuccessResponse {
  return (
    isRecord(value) && value["success"] === true && isRecord(value["data"])
  );
}

/** Vérifie qu'une valeur est bien une ApiResponse (succès ou erreur) */
function isApiResponse(value: unknown): value is ApiResponse {
  return isRecord(value) && typeof value["success"] === "boolean";
}

/** Vérifie qu'une string est un RiskLevel valide */
function isRiskLevel(value: string): value is RiskLevel {
  return (value as RiskLevel) in RISK_CONFIG;
}

/** Vérifie qu'une string est un NameMatchLevel valide */
function isNameMatchLevel(value: unknown): value is NameMatchLevel {
  return (
    value === "exact" ||
    value === "close" ||
    value === "partial" ||
    value === "mismatch" ||
    value === "unchecked"
  );
}

/** Vérifie qu'une valeur est un AnalyzableType valide */
function isAnalyzableType(value: unknown): value is AnalyzableType {
  return (
    value === "url" ||
    value === "email" ||
    value === "message" ||
    value === "phone" ||
    value === "text" ||
    value === "siret" ||
    value === "rna" ||
    value === "image"
  );
}

/** Vérifie la structure d'un NameMatchData */
function isNameMatchData(value: unknown): value is NameMatchData {
  if (!isRecord(value)) return false;
  return (
    isNameMatchLevel(value["level"]) &&
    typeof value["officialName"] === "string" &&
    typeof value["claimedName"] === "string" &&
    typeof value["similarity"] === "number" &&
    typeof value["message"] === "string"
  );
}

/** Vérifie la structure d'un SiretDetails */
function isSiretDetails(value: unknown): value is SiretDetails {
  return isRecord(value);
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const ANALYSIS_TYPES = [
  {
    value: "url" as const,
    icon: Link2,
    label: "Un lien internet",
    description: "http://, https://…",
  },
  {
    value: "email" as const,
    icon: Mail,
    label: "Un email",
    description: "Message reçu par email",
  },
  {
    value: "message" as const,
    icon: MessageSquare,
    label: "Un message",
    description: "Facebook, WhatsApp, SMS…",
  },
  {
    value: "phone" as const,
    icon: Phone,
    label: "Un numéro",
    description: "Numéro de téléphone suspect",
  },
  {
    value: "siret" as const,
    icon: Building2,
    label: "Un SIRET",
    description: "Numéro d'entreprise français",
  },
  {
    value: "rna" as const,
    icon: Users,
    label: "Une association",
    description: "Numéro RNA (répertoire des associations)",
  },
  {
    value: "image" as const,
    icon: Camera,
    label: "Une image",
    description: "Capture d'écran, photo…",
  },
  {
    value: "text" as const,
    icon: FileText,
    label: "Autre chose",
    description: "Texte, pub, courrier…",
  },
] as const satisfies ReadonlyArray<{
  value: AnalyzableType;
  icon: LucideIcon;
  label: string;
  description: string;
}>;

const SCAM_TYPE_LABELS = {
  phishing: "Tentative de vol de mot de passe",
  "fake-website": "Faux site internet",
  "scam-call": "Appel frauduleux",
  investment: "Escroquerie à l'investissement",
  romance: "Escroquerie sentimentale",
  "social-engineering": "Manipulation psychologique",
  "tech-support": "Faux support informatique",
  "fake-delivery": "Faux avis de colis",
  brouteur: "Escroquerie africaine",
  lottery: "Fausse loterie",
  "crypto-scam": "Escroquerie cryptomonnaie",
  impersonation: "Usurpation d'identité ou fausse entreprise",
} as const satisfies Record<string, string>;

type ScamTypeKey = keyof typeof SCAM_TYPE_LABELS;

function getScamLabel(type: string): string {
  return Object.hasOwn(SCAM_TYPE_LABELS, type)
    ? SCAM_TYPE_LABELS[type as ScamTypeKey]
    : type;
}

const PLATFORM_OPTIONS = [
  { value: "", label: "-- Choisir --" },
  { value: "Facebook", label: "Facebook" },
  { value: "Instagram", label: "Instagram" },
  { value: "WhatsApp", label: "WhatsApp" },
  { value: "Telegram", label: "Telegram" },
  { value: "Snapchat", label: "Snapchat"},
  { value: "SMS", label: "SMS (texto)" },
  { value: "Email", label: "Email" },
  { value: "Tinder", label: "Tinder / site de rencontre" },
  { value: "Leboncoin", label: "Leboncoin" },
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "Autre", label: "Autre" },
] as const satisfies ReadonlyArray<{ value: string; label: string }>;

const URGENCY_OPTIONS = [
  { value: "", label: "-- Choisir --" },
  { value: "urgent", label: 'Oui, très urgent ("faites vite !")' },
  { value: "moderate", label: "Un peu pressé" },
  { value: "none", label: "Pas d'urgence mentionnée" },
] as const satisfies ReadonlyArray<{ value: string; label: string }>;

const ACTION_REQUESTED_OPTIONS = [
  { value: "", label: "-- Choisir --" },
  { value: "click-link", label: "Cliquer sur un lien" },
  { value: "call-back", label: "Rappeler un numéro" },
  { value: "pay-money", label: "Payer de l'argent" },
  { value: "give-info", label: "Donner des informations personnelles" },
  { value: "install-app", label: "Installer une application" },
  { value: "send-code", label: "Envoyer un code reçu par SMS" },
  { value: "other", label: "Autre action demandée" },
  { value: "none", label: "Aucune action demandée" },
] as const satisfies ReadonlyArray<{ value: string; label: string }>;

const CLAIMED_IDENTITY_OPTIONS = [
  { value: "", label: "-- Choisir --" },
  { value: "bank", label: "Ma banque" },
  { value: "government", label: "Administration / gouvernement" },
  { value: "police", label: "Police / gendarmerie" },
  { value: "laposte", label: "La Poste / livreur" },
  { value: "tech-company", label: "Microsoft, Apple, Google…" },
  { value: "edf-utilities", label: "EDF, opérateur téléphonique…" },
  { value: "health", label: "Sécurité sociale / assurance" },
  { value: "amazon", label: "Amazon / e-commerce" },
  { value: "unknown-person", label: "Une personne inconnue" },
  { value: "known-person", label: "Quelqu'un que je connais" },
  { value: "other", label: "Autre" },
  { value: "none", label: "Pas d'identité revendiquée" },
] as const satisfies ReadonlyArray<{ value: string; label: string }>;

const HOW_RECEIVED_OPTIONS = [
  { value: "", label: "-- Choisir --" },
  { value: "unsolicited", label: "Sans rien demander (spontané)" },
  { value: "after-action", label: "Après une action de ma part" },
  { value: "expected", label: "Je l'attendais (commande, rdv…)" },
] as const satisfies ReadonlyArray<{ value: string; label: string }>;

const URL_SOURCE_OPTIONS = [
  { value: "", label: "-- Choisir --" },
  { value: "email", label: "Dans un email" },
  { value: "sms", label: "Dans un SMS" },
  { value: "social", label: "Sur les réseaux sociaux" },
  { value: "qr-code", label: "Via un QR code" },
  { value: "found-online", label: "Trouvé en naviguant" },
  { value: "ad", label: "Dans une publicité" },
  { value: "other", label: "Autre" },
] as const satisfies ReadonlyArray<{ value: string; label: string }>;

/** Niveaux de risque qui déclenchent l'encart 33700 */
const RISKY_LEVELS = new Set<RiskLevel>([
  "suspicious",
  "dangerous",
  "critical",
]);

/** Types d'arnaque liés SMS/appels */
const SMS_RELATED_SCAM_TYPES = new Set<string>([
  "scam-call",
  "fake-delivery",
  "social-engineering",
  "impersonation",
]);

/** Formats d'image acceptés pour l'upload */
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Taille maximale d'image acceptée côté client (doit rester cohérente avec ai.ts) */
const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024; // 8 Mo

// ─── Config d'affichage ───────────────────────────────────────────────────────

interface DisplayConfig {
  readonly icon: LucideIcon;
  readonly cls: string;
  readonly label: string;
}

const RISK_CONFIG = {
  safe: {
    label: "Semble sûr",
    icon: CheckCircle2,
    cls: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  low: {
    label: "Risque faible",
    icon: Info,
    cls: "bg-amber-100 text-amber-900 border-amber-200",
  },
  suspicious: {
    label: "Suspect",
    icon: AlertTriangle,
    cls: "bg-orange-100 text-orange-900 border-orange-200",
  },
  dangerous: {
    label: "Dangereux",
    icon: Ban,
    cls: "bg-red-100 text-red-900 border-red-200",
  },
  critical: {
    label: "Très dangereux",
    icon: Siren,
    cls: "bg-red-100 text-red-900 border-red-300",
  },
} as const satisfies Record<RiskLevel, DisplayConfig>;

const RISK_LINK_COLORS: Record<string, string> = {
  safe: "bg-emerald-50 border-emerald-200 text-emerald-900",
  low: "bg-amber-50 border-amber-200 text-amber-900",
  suspicious: "bg-orange-50 border-orange-200 text-orange-900",
  dangerous: "bg-red-50 border-red-200 text-red-900",
  critical: "bg-red-50 border-red-300 text-red-900",
};

const RISK_LINK_ICONS: Record<string, LucideIcon> = {
  safe: CheckCircle2,
  low: AlertTriangle,
  suspicious: AlertTriangle,
  dangerous: Ban,
  critical: Ban,
};

const NAME_MATCH_CONFIG = {
  exact: {
    icon: CheckCircle2,
    cls: "bg-emerald-50 border-emerald-300 text-emerald-900",
    label: "Correspondance exacte",
  },
  close: {
    icon: CheckCircle2,
    cls: "bg-emerald-50 border-emerald-200 text-emerald-800",
    label: "Très proche",
  },
  partial: {
    icon: AlertTriangle,
    cls: "bg-orange-50 border-orange-300 text-orange-900",
    label: "Correspondance partielle — à vérifier",
  },
  mismatch: {
    icon: Siren,
    cls: "bg-red-50 border-red-400 text-red-900",
    label: "Nom différent — usurpation probable",
  },
  unchecked: {
    icon: Info,
    cls: "bg-slate-50 border-slate-200 text-slate-700",
    label: "Non vérifié",
  },
} as const satisfies Record<NameMatchLevel, DisplayConfig>;

const NAME_MATCH_BAR_COLOR = {
  exact: "bg-emerald-500",
  close: "bg-emerald-500",
  partial: "bg-orange-400",
  mismatch: "bg-red-500",
  unchecked: "bg-slate-300",
} as const satisfies Record<NameMatchLevel, string>;

const CONTEXT_FIELD_LABELS: Readonly<
  Partial<Record<keyof AnalysisContextFields, string>>
> = {
  senderName: "Expéditeur",
  senderEmail: "Email expéditeur",
  recipientEmail: "Email destinataire",
  senderPhone: "Numéro",
  platform: "Application",
  subject: "Objet",
};

// ─── Helpers métier ───────────────────────────────────────────────────────────

function shouldShow33700(result: ExtendedResult): boolean {
  if (!isRiskLevel(result.risk)) return false;
  if (!RISKY_LEVELS.has(result.risk)) return false;
  if (result.inputType === "phone" || result.inputType === "message")
    return true;
  return result.scamTypes.some((t) => SMS_RELATED_SCAM_TYPES.has(t));
}

function getScoringMode(result: ExtendedResult): ScoringMode {
  const confidence = result.ai?.confidence ?? 0;
  if (confidence >= 70) return "ai-led";
  if (confidence >= 30) return "mixed";
  return "regex-led";
}

/**
 * Lit le texte extrait par la vision (champ `extractedText` renvoyé par
 * analyzeImageWithAI côté serveur). Ce champ n'existe pas dans le type
 * AIResult "générique" partagé avec l'analyse texte, d'où la lecture prudente
 * via un cast local plutôt que d'étendre le type partagé.
 */
function getExtractedText(result: ExtendedResult): string | undefined {
  const ai = result.ai as unknown as { extractedText?: string } | undefined;
  const text = ai?.extractedText?.trim();
  return text ? text : undefined;
}

function buildEnrichedContext(params: {
  readonly analysisType: AnalyzableType | "auto";
  readonly enrichedFields: EnrichedFields;
  readonly mainValue: string;
}): string {
  const { analysisType, enrichedFields, mainValue } = params;
  const parts: string[] = [];

  if (enrichedFields.claimedIdentity) {
    const label = CLAIMED_IDENTITY_OPTIONS.find(
      (o) => o.value === enrichedFields.claimedIdentity,
    )?.label;
    parts.push(
      `L'expéditeur prétend être : ${label ?? enrichedFields.claimedIdentity}`,
    );
  }
  if (enrichedFields.actionRequested) {
    const label = ACTION_REQUESTED_OPTIONS.find(
      (o) => o.value === enrichedFields.actionRequested,
    )?.label;
    parts.push(
      `Action demandée à la victime : ${label ?? enrichedFields.actionRequested}`,
    );
  }
  if (enrichedFields.urgencyLevel) {
    const label = URGENCY_OPTIONS.find(
      (o) => o.value === enrichedFields.urgencyLevel,
    )?.label;
    parts.push(`Sentiment d'urgence : ${label ?? enrichedFields.urgencyLevel}`);
  }
  if (enrichedFields.howReceived) {
    const label = HOW_RECEIVED_OPTIONS.find(
      (o) => o.value === enrichedFields.howReceived,
    )?.label;
    parts.push(
      `Comment le message a été reçu : ${label ?? enrichedFields.howReceived}`,
    );
  }
  if (enrichedFields.mentionsMoney !== undefined) {
    parts.push(
      `Mention d'argent / gain : ${enrichedFields.mentionsMoney ? "OUI" : "NON"}`,
    );
  }
  if (enrichedFields.asksForSecrecy !== undefined) {
    parts.push(
      `Demande de garder le secret : ${enrichedFields.asksForSecrecy ? "OUI" : "NON"}`,
    );
  }
  if (analysisType === "phone" && mainValue.trim()) {
    parts.push(`Texte du SMS accompagnant l'appel :\n${mainValue.trim()}`);
  }
  if (enrichedFields.userComment?.trim()) {
    parts.push(`Note de l'utilisateur :\n${enrichedFields.userComment.trim()}`);
  }

  return parts.join("\n\n");
}

// ─── Hook useClipboard ────────────────────────────────────────────────────────

function useClipboard(timeoutMs = 2_000): {
  readonly copied: boolean;
  copy: (text: string) => void;
} {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(
    (text: string) => {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopied(true);
          setTimeout(() => {
            setCopied(false);
          }, timeoutMs);
        })
        .catch(() => {
          /* ignore */
        });
    },
    [timeoutMs],
  );
  return { copied, copy };
}

// ─── Composants UI partagés ───────────────────────────────────────────────────

interface FormFieldProps {
  readonly label: string;
  readonly htmlFor: string;
  readonly hint?: string;
  readonly required?: boolean;
  readonly badge?: string;
  readonly children: React.ReactNode;
}

const FormField = memo(function FormField({
  label,
  htmlFor,
  hint,
  required,
  badge,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={htmlFor}
        className="block text-lg font-semibold text-slate-900"
      >
        {label}
        {required === true && (
          <span className="ml-2 text-base font-normal text-slate-500">
            (obligatoire)
          </span>
        )}
        {badge !== undefined && (
          <span className="ml-2 inline-flex items-center px-2 py-0.5 text-xs font-bold text-orange-700 bg-orange-100 border border-orange-200 rounded-full">
            {badge}
          </span>
        )}
      </label>
      {hint !== undefined && (
        <p className="text-base text-slate-500 leading-snug">{hint}</p>
      )}
      {children}
    </div>
  );
});

const PrecisionPanel = memo(function PrecisionPanel({
  children,
  defaultOpen = false,
}: Readonly<{ children: React.ReactNode; defaultOpen?: boolean }>) {
  const [open, setOpen] = useState(defaultOpen);
  const toggle = useCallback(() => {
    setOpen((o) => !o);
  }, []);

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-brand-200">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between bg-brand-50 px-5 py-4 text-left transition-colors hover:bg-brand-100"
      >
        <div className="flex items-center gap-3">
          <Target className="h-6 w-6 shrink-0 text-brand-600" aria-hidden="true" />
          <div>
            <p className="text-base font-bold text-brand-900">
              Améliorer la précision de l&apos;analyse
            </p>
            <p className="text-sm text-brand-600">
              Quelques questions rapides pour un meilleur résultat
            </p>
          </div>
        </div>
        <span
          className={`text-orange-600 text-xl font-bold transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        >
          ▾
        </span>
      </button>
      {open && <div className="p-5 bg-white space-y-5">{children}</div>}
    </div>
  );
});

interface BooleanToggleProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly value: boolean | undefined;
  readonly onChange: (v: boolean) => void;
}

const BooleanToggle = memo(function BooleanToggle({
  id,
  label,
  hint,
  value,
  onChange,
}: BooleanToggleProps) {
  return (
    <div className="flex items-start gap-4">
      <fieldset className="flex gap-2 shrink-0 pt-0.5" aria-label={label}>
        {([true, false] as const).map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={value === v}
            onClick={() => {
              onChange(v);
            }}
            className={[
              "px-4 py-2 text-sm font-bold rounded-xl border-2 transition-all",
              value === v
                ? "bg-orange-500 border-orange-500 text-white shadow-sm"
                : "bg-white border-slate-200 text-slate-600 hover:border-orange-300",
            ].join(" ")}
          >
            {v ? "Oui" : "Non"}
          </button>
        ))}
      </fieldset>
      <div>
        <label
          htmlFor={id}
          className="block text-base font-semibold text-slate-800"
        >
          {label}
        </label>
        {hint !== undefined && (
          <p className="text-sm text-slate-500 mt-0.5">{hint}</p>
        )}
      </div>
    </div>
  );
});

// ─── Champs enrichis communs ──────────────────────────────────────────────────

interface CommonEnrichedFieldsProps {
  readonly fields: EnrichedFields;
  readonly onChange: (k: keyof EnrichedFields, v: string | boolean) => void;
}

const CommonEnrichedFields = memo(function CommonEnrichedFields({
  fields,
  onChange,
}: CommonEnrichedFieldsProps) {
  return (
    <>
      <FormField
        label="L'expéditeur prétend être…"
        htmlFor="claimed-identity"
        hint="Qui dit-il être ? Cela aide beaucoup l'analyse."
      >
        <Select
          id="claimed-identity"
          value={fields.claimedIdentity ?? ""}
          onChange={(v) => {
            onChange("claimedIdentity", v);
          }}
          options={CLAIMED_IDENTITY_OPTIONS}
        />
      </FormField>
      <FormField
        label="Que vous demande-t-on de faire ?"
        htmlFor="action-requested"
      >
        <Select
          id="action-requested"
          value={fields.actionRequested ?? ""}
          onChange={(v) => {
            onChange("actionRequested", v);
          }}
          options={ACTION_REQUESTED_OPTIONS}
        />
      </FormField>
      <FormField
        label="Y a-t-il un sentiment d'urgence ?"
        htmlFor="urgency-level"
      >
        <Select
          id="urgency-level"
          value={fields.urgencyLevel ?? ""}
          onChange={(v) => {
            onChange("urgencyLevel", v);
          }}
          options={URGENCY_OPTIONS}
        />
      </FormField>
      <div className="space-y-4 pt-1">
        <BooleanToggle
          id="mentions-money"
          label="Il est question d'argent, de gain ou d'une récompense"
          hint='Ex : "vous avez gagné", "remboursement de", "frais de dossier"…'
          value={fields.mentionsMoney}
          onChange={(v) => {
            onChange("mentionsMoney", v);
          }}
        />
        <BooleanToggle
          id="asks-secrecy"
          label="On vous demande de garder ça secret ou de faire vite"
          hint="Ex : «n'en parlez à personne», «offre valable 24h»…"
          value={fields.asksForSecrecy}
          onChange={(v) => {
            onChange("asksForSecrecy", v);
          }}
        />
      </div>
      <FormField
        label="Avez-vous autre chose à ajouter ?"
        htmlFor="user-comment"
        hint="Tout détail qui vous semble important : contexte, sentiment, circonstances…"
      >
        <TextArea
          id="user-comment"
          value={fields.userComment ?? ""}
          onChange={(v) => {
            onChange("userComment", v);
          }}
          rows={3}
          placeholder="Ex : J'avais passé une commande la semaine dernière…"
          hasError={false}
        />
      </FormField>
    </>
  );
});

// ─── Formulaires spécialisés ──────────────────────────────────────────────────

interface BaseFormProps {
  readonly enriched: EnrichedFields;
  readonly onEnrichedChange: (
    k: keyof EnrichedFields,
    v: string | boolean,
  ) => void;
  readonly hasError: boolean;
}

interface UrlFormProps extends BaseFormProps {
  readonly value: string;
  readonly onChange: (v: string) => void;
}

const UrlForm = memo(function UrlForm({
  value,
  onChange,
  hasError,
  enriched,
  onEnrichedChange,
}: UrlFormProps) {
  return (
    <div className="space-y-6">
      <FormField
        label="Collez le lien ici"
        htmlFor="input-url"
        hint="Copiez l'adresse internet que vous avez reçue (commence souvent par http:// ou https://)"
        required
      >
        <Input
          id="input-url"
          value={value}
          onChange={onChange}
          placeholder="Exemple : https://www.site-suspect.com/offre"
          hasError={hasError}
        />
      </FormField>
      <FormField
        label="Où avez-vous trouvé ce lien ?"
        htmlFor="url-source"
        hint="Savoir d'où vient ce lien améliore considérablement l'analyse"
      >
        <Select
          id="url-source"
          value={enriched.claimedIdentity ?? ""}
          onChange={(v) => {
            onEnrichedChange("claimedIdentity", v);
          }}
          options={URL_SOURCE_OPTIONS}
        />
      </FormField>
      <PrecisionPanel>
        <FormField
          label="Que vous demande ce lien de faire ?"
          htmlFor="url-action-requested"
        >
          <Select
            id="url-action-requested"
            value={enriched.actionRequested ?? ""}
            onChange={(v) => {
              onEnrichedChange("actionRequested", v);
            }}
            options={ACTION_REQUESTED_OPTIONS}
          />
        </FormField>
        <BooleanToggle
          id="url-mentions-money"
          label="Il est question d'argent, de gain ou d'une récompense"
          value={enriched.mentionsMoney}
          onChange={(v) => {
            onEnrichedChange("mentionsMoney", v);
          }}
        />
        <FormField
          label="Remarque ou contexte supplémentaire"
          htmlFor="url-comment"
        >
          <TextArea
            id="url-comment"
            value={enriched.userComment ?? ""}
            onChange={(v) => {
              onEnrichedChange("userComment", v);
            }}
            rows={2}
            placeholder="Tout détail utile…"
            hasError={false}
          />
        </FormField>
      </PrecisionPanel>
    </div>
  );
});

interface EmailLinksFieldProps {
  readonly links: readonly LinkEntry[];
  readonly onChange: (links: readonly LinkEntry[]) => void;
}

const EmailLinksField = memo(function EmailLinksField({
  links,
  onChange,
}: EmailLinksFieldProps) {
  const addLink = useCallback(() => {
    onChange([...links, { id: crypto.randomUUID(), value: "" }]);
  }, [links, onChange]);

  const updateLink = useCallback(
    (id: string, v: string) => {
      onChange(links.map((l) => (l.id === id ? { ...l, value: v } : l)));
    },
    [links, onChange],
  );

  const removeLink = useCallback(
    (id: string) => {
      onChange(links.filter((l) => l.id !== id));
    },
    [links, onChange],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-lg font-semibold text-slate-900">
          Liens trouvés dans l&apos;email{" "}
          <span className="ml-2 text-base font-normal text-slate-500">
            (optionnel)
          </span>
        </label>
        <button
          type="button"
          onClick={addLink}
          className="inline-flex items-center gap-2 px-4 py-2 text-base font-semibold text-orange-700 bg-orange-50 border-2 border-orange-300 rounded-xl hover:bg-orange-100 transition-colors"
        >
          <span aria-hidden="true">+</span> Ajouter un lien
        </button>
      </div>
      <p className="text-base text-slate-500">
        Si l&apos;email contient des boutons ou des liens cliquables, copiez-les
        ici. C&apos;est souvent là que se cache l&apos;arnaque.
      </p>
      {links.length === 0 ? (
        <button
          type="button"
          onClick={addLink}
          className="flex min-h-20 w-full items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 p-5 text-lg text-slate-400 transition-colors hover:border-brand-300 hover:text-brand-600"
        >
          <Link2 className="h-6 w-6" aria-hidden="true" />
          Appuyez ici pour ajouter un lien suspect
        </button>
      ) : (
        <ul className="space-y-3">
          {links.map((link) => (
            <li key={link.id} className="flex items-center gap-3">
              <Link2 className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
              <Input
                id={`email-link-${link.id}`}
                value={link.value}
                onChange={(v) => {
                  updateLink(link.id, v);
                }}
                placeholder="https://lien-suspect.com/action"
              />
              <button
                type="button"
                onClick={() => {
                  removeLink(link.id);
                }}
                className="shrink-0 p-3 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors rounded-xl border-2 border-slate-200 min-w-12 min-h-12 flex items-center justify-center"
                aria-label="Supprimer le lien"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

interface EmailFormProps extends BaseFormProps {
  readonly fields: AnalysisContextFields;
  readonly body: string;
  readonly links: readonly LinkEntry[];
  readonly onFieldChange: <K extends keyof AnalysisContextFields>(
    k: K,
    v: string,
  ) => void;
  readonly onBodyChange: (v: string) => void;
  readonly onLinksChange: (links: readonly LinkEntry[]) => void;
}

const EmailForm = memo(function EmailForm({
  fields,
  body,
  links,
  onFieldChange,
  onBodyChange,
  onLinksChange,
  enriched,
  onEnrichedChange,
  hasError,
}: EmailFormProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <FormField
          label="Nom de l'expéditeur"
          htmlFor="email-sender-name"
          hint="La personne ou société qui vous a écrit"
        >
          <Input
            id="email-sender-name"
            value={fields.senderName ?? ""}
            onChange={(v) => {
              onFieldChange("senderName", v);
            }}
            placeholder="Ex : Service Client La Poste"
          />
        </FormField>
        <FormField
          label="Son adresse email"
          htmlFor="email-sender-email"
          hint="L'adresse email de l'expéditeur"
        >
          <Input
            id="email-sender-email"
            type="email"
            value={fields.senderEmail ?? ""}
            onChange={(v) => {
              onFieldChange("senderEmail", v);
            }}
            placeholder="Ex : support@laposte-colis.net"
          />
        </FormField>
      </div>
      <FormField
        label="L'objet de l'email"
        htmlFor="email-subject"
        hint="Ce qui est écrit dans la ligne « Objet » ou « Sujet »"
      >
        <Input
          id="email-subject"
          value={fields.subject ?? ""}
          onChange={(v) => {
            onFieldChange("subject", v);
          }}
          placeholder="Ex : Votre colis est bloqué — action requise"
        />
      </FormField>
      <FormField
        label="Le texte de l'email"
        htmlFor="email-body"
        hint="Copiez tout le texte du message, même si c'est long"
        required
      >
        <TextArea
          id="email-body"
          value={body}
          onChange={onBodyChange}
          rows={7}
          placeholder="Cher client, nous avons détecté une activité suspecte sur votre compte…"
          hasError={hasError}
        />
      </FormField>
      <EmailLinksField links={links} onChange={onLinksChange} />
      <PrecisionPanel>
        <FormField
          label="Comment avez-vous reçu cet email ?"
          htmlFor="email-how-received"
        >
          <Select
            id="email-how-received"
            value={enriched.howReceived ?? ""}
            onChange={(v) => {
              onEnrichedChange("howReceived", v);
            }}
            options={HOW_RECEIVED_OPTIONS}
          />
        </FormField>
        <FormField
          label="Qui prétend vous envoyer cet email ?"
          htmlFor="email-claimed-identity"
        >
          <Select
            id="email-claimed-identity"
            value={enriched.claimedIdentity ?? ""}
            onChange={(v) => {
              onEnrichedChange("claimedIdentity", v);
            }}
            options={CLAIMED_IDENTITY_OPTIONS}
          />
        </FormField>
        <FormField
          label="Que vous demande-t-on ?"
          htmlFor="email-action-requested"
        >
          <Select
            id="email-action-requested"
            value={enriched.actionRequested ?? ""}
            onChange={(v) => {
              onEnrichedChange("actionRequested", v);
            }}
            options={ACTION_REQUESTED_OPTIONS}
          />
        </FormField>
        <BooleanToggle
          id="email-mentions-money"
          label="Il est question d'argent ou d'une récompense"
          value={enriched.mentionsMoney}
          onChange={(v) => {
            onEnrichedChange("mentionsMoney", v);
          }}
        />
        <BooleanToggle
          id="email-asks-secrecy"
          label="On vous demande d'agir vite ou en secret"
          value={enriched.asksForSecrecy}
          onChange={(v) => {
            onEnrichedChange("asksForSecrecy", v);
          }}
        />
        <FormField label="Remarque supplémentaire" htmlFor="email-comment">
          <TextArea
            id="email-comment"
            value={enriched.userComment ?? ""}
            onChange={(v) => {
              onEnrichedChange("userComment", v);
            }}
            rows={2}
            placeholder="Tout détail utile…"
            hasError={false}
          />
        </FormField>
      </PrecisionPanel>
    </div>
  );
});

interface MessageFormProps extends BaseFormProps {
  readonly fields: AnalysisContextFields;
  readonly body: string;
  readonly onFieldChange: <K extends keyof AnalysisContextFields>(
    k: K,
    v: string,
  ) => void;
  readonly onBodyChange: (v: string) => void;
}

const MessageForm = memo(function MessageForm({
  fields,
  body,
  onFieldChange,
  onBodyChange,
  enriched,
  onEnrichedChange,
  hasError,
}: MessageFormProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <FormField
          label="Qui vous a écrit ?"
          htmlFor="msg-sender-name"
          hint="Le nom affiché de la personne"
        >
          <Input
            id="msg-sender-name"
            value={fields.senderName ?? ""}
            onChange={(v) => {
              onFieldChange("senderName", v);
            }}
            placeholder="Ex : Jean Dupont, inconnu…"
          />
        </FormField>
        <FormField
          label="Sur quelle application ?"
          htmlFor="msg-platform"
          hint="D'où vient ce message ?"
        >
          <Select
            id="msg-platform"
            value={fields.platform ?? ""}
            onChange={(v) => {
              onFieldChange("platform", v);
            }}
            options={PLATFORM_OPTIONS}
          />
        </FormField>
      </div>
      <FormField
        label="Le texte du message"
        htmlFor="msg-body"
        hint="Copiez le message tel quel, même avec les fautes"
        required
      >
        <TextArea
          id="msg-body"
          value={body}
          onChange={onBodyChange}
          rows={6}
          placeholder="Bonjour ! J'ai vu votre annonce. Pouvez-vous me contacter au plus vite…"
          hasError={hasError}
        />
      </FormField>
      <PrecisionPanel>
        <FormField
          label="Cette personne prétend être…"
          htmlFor="msg-claimed-identity"
        >
          <Select
            id="msg-claimed-identity"
            value={enriched.claimedIdentity ?? ""}
            onChange={(v) => {
              onEnrichedChange("claimedIdentity", v);
            }}
            options={CLAIMED_IDENTITY_OPTIONS}
          />
        </FormField>
        <FormField
          label="Que vous demande-t-on ?"
          htmlFor="msg-action-requested"
        >
          <Select
            id="msg-action-requested"
            value={enriched.actionRequested ?? ""}
            onChange={(v) => {
              onEnrichedChange("actionRequested", v);
            }}
            options={ACTION_REQUESTED_OPTIONS}
          />
        </FormField>
        <FormField
          label="Y a-t-il un sentiment d'urgence ?"
          htmlFor="msg-urgency"
        >
          <Select
            id="msg-urgency"
            value={enriched.urgencyLevel ?? ""}
            onChange={(v) => {
              onEnrichedChange("urgencyLevel", v);
            }}
            options={URGENCY_OPTIONS}
          />
        </FormField>
        <FormField
          label="Comment ce contact a-t-il commencé ?"
          htmlFor="msg-how-received"
        >
          <Select
            id="msg-how-received"
            value={enriched.howReceived ?? ""}
            onChange={(v) => {
              onEnrichedChange("howReceived", v);
            }}
            options={HOW_RECEIVED_OPTIONS}
          />
        </FormField>
        <BooleanToggle
          id="msg-mentions-money"
          label="Il est question d'argent, d'un gain ou d'une opportunité"
          value={enriched.mentionsMoney}
          onChange={(v) => {
            onEnrichedChange("mentionsMoney", v);
          }}
        />
        <BooleanToggle
          id="msg-asks-secrecy"
          label="On vous demande de garder ça secret ou d'agir vite"
          value={enriched.asksForSecrecy}
          onChange={(v) => {
            onEnrichedChange("asksForSecrecy", v);
          }}
        />
        <FormField label="Contexte ou remarques" htmlFor="msg-comment">
          <TextArea
            id="msg-comment"
            value={enriched.userComment ?? ""}
            onChange={(v) => {
              onEnrichedChange("userComment", v);
            }}
            rows={2}
            placeholder="Tout détail utile…"
            hasError={false}
          />
        </FormField>
      </PrecisionPanel>
    </div>
  );
});

interface PhoneFormProps extends BaseFormProps {
  readonly fields: AnalysisContextFields;
  readonly body: string;
  readonly onFieldChange: <K extends keyof AnalysisContextFields>(
    k: K,
    v: string,
  ) => void;
  readonly onBodyChange: (v: string) => void;
}

const PhoneForm = memo(function PhoneForm({
  fields,
  body,
  onFieldChange,
  onBodyChange,
  enriched,
  onEnrichedChange,
  hasError,
}: PhoneFormProps) {
  return (
    <div className="space-y-6">
      <FormField
        label="Le numéro de téléphone suspect"
        htmlFor="phone-number"
        hint="Le numéro qui vous a appelé ou envoyé un message texte (SMS)"
        required
      >
        <Input
          id="phone-number"
          type="tel"
          value={fields.senderPhone ?? ""}
          onChange={(v) => {
            onFieldChange("senderPhone", v);
          }}
          placeholder="Ex : +33 6 12 34 56 78 ou 0607080905"
          hasError={hasError && !fields.senderPhone}
        />
      </FormField>
      <FormField
        label="Le texte du SMS reçu"
        htmlFor="phone-sms-body"
        hint="Si vous avez reçu un message texte (SMS) en plus, copiez-le ici"
      >
        <TextArea
          id="phone-sms-body"
          value={body}
          onChange={onBodyChange}
          rows={5}
          placeholder="Votre colis n°FR456789 est bloqué. Validez la livraison ici : http://…"
          hasError={false}
        />
      </FormField>
      <PrecisionPanel>
        <FormField
          label="L'appelant prétend être…"
          htmlFor="phone-claimed-identity"
        >
          <Select
            id="phone-claimed-identity"
            value={enriched.claimedIdentity ?? ""}
            onChange={(v) => {
              onEnrichedChange("claimedIdentity", v);
            }}
            options={CLAIMED_IDENTITY_OPTIONS}
          />
        </FormField>
        <FormField
          label="Que vous a-t-on demandé ?"
          htmlFor="phone-action-requested"
        >
          <Select
            id="phone-action-requested"
            value={enriched.actionRequested ?? ""}
            onChange={(v) => {
              onEnrichedChange("actionRequested", v);
            }}
            options={ACTION_REQUESTED_OPTIONS}
          />
        </FormField>
        <FormField
          label="Y avait-il un sentiment d'urgence ?"
          htmlFor="phone-urgency"
        >
          <Select
            id="phone-urgency"
            value={enriched.urgencyLevel ?? ""}
            onChange={(v) => {
              onEnrichedChange("urgencyLevel", v);
            }}
            options={URGENCY_OPTIONS}
          />
        </FormField>
        <BooleanToggle
          id="phone-mentions-money"
          label="Il a été question d'argent ou d'une récompense"
          value={enriched.mentionsMoney}
          onChange={(v) => {
            onEnrichedChange("mentionsMoney", v);
          }}
        />
        <BooleanToggle
          id="phone-asks-secrecy"
          label="On vous a demandé de garder ça secret ou d'agir vite"
          value={enriched.asksForSecrecy}
          onChange={(v) => {
            onEnrichedChange("asksForSecrecy", v);
          }}
        />
        <FormField
          label="Que s'est-il passé / vos impressions ?"
          htmlFor="phone-comment"
        >
          <TextArea
            id="phone-comment"
            value={enriched.userComment ?? ""}
            onChange={(v) => {
              onEnrichedChange("userComment", v);
            }}
            rows={3}
            placeholder="Ex : La personne parlait avec un accent étranger, elle connaissait mon nom…"
            hasError={false}
          />
        </FormField>
      </PrecisionPanel>
    </div>
  );
});

interface SiretFormProps {
  readonly value: string;
  readonly onChange: (v: string) => void;
  readonly hasError: boolean;
  readonly companyName: string;
  readonly onCompanyNameChange: (v: string) => void;
}

const SiretForm = memo(function SiretForm({
  value,
  onChange,
  hasError,
  companyName,
  onCompanyNameChange,
}: SiretFormProps) {
  return (
    <div className="space-y-6">
      <FormField
        label="Numéro SIRET ou SIREN à vérifier"
        htmlFor="siret-input"
        hint="14 chiffres pour un SIRET (établissement) ou 9 chiffres pour un SIREN (entreprise)"
        required
      >
        <Input
          id="siret-input"
          type="text"
          pattern="[0-9\s]*"
          value={value}
          onChange={onChange}
          placeholder="Ex : 123 456 789 00012"
          hasError={hasError && !value}
        />
      </FormField>
      <FormField
        label="Nom de l'entreprise"
        htmlFor="siret-company-name"
        hint="Saisissez le nom que votre interlocuteur vous a indiqué. Nous vérifierons qu'il correspond bien à ce numéro SIRET dans le registre officiel."
        badge="Détecte les usurpations d'identité"
      >
        <Input
          id="siret-company-name"
          type="text"
          value={companyName}
          onChange={onCompanyNameChange}
          placeholder="Ex : La Poste, Carrefour France, Orange SA…"
        />
      </FormField>
      <div className="p-5 bg-brand-50 border-2 border-brand-200 rounded-xl">
        <h4 className="text-base font-bold text-brand-900 mb-2">
          ℹ️ Comment ça marche ?
        </h4>
        <ul className="text-sm text-brand-800 space-y-1.5">
          <li>
            • <strong>Format :</strong> vérification du numéro
          </li>
          <li>
            • <strong>Existence :</strong> contrôle dans l&apos;Annuaire des
            entreprises
          </li>
          <li>
            • <strong>Statut :</strong> l&apos;entreprise est-elle active ou
            fermée ?
          </li>
          <li>
            • <strong>Correspondance :</strong> si vous fournissez un nom, on
            vérifie qu&apos;il correspond bien au numéro
          </li>
        </ul>
      </div>
      <div className="p-5 bg-amber-50 border-2 border-amber-200 rounded-xl">
        <h4 className="mb-2 flex items-center gap-2 text-base font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          Pourquoi vérifier un SIRET ?
        </h4>
        <p className="text-sm text-amber-800">
          Les escrocs utilisent souvent de faux numéros SIREN/SIRET, ou pire,
          usurpent l&apos;identité d&apos;entreprises réelles en fournissant un
          vrai numéro mais un faux nom (ou inversement). En saisissant le nom,
          vous pouvez détecter cette technique d&apos;usurpation.
        </p>
      </div>
    </div>
  );
});

interface RnaFormProps {
  readonly value: string;
  readonly onChange: (v: string) => void;
  readonly hasError: boolean;
  readonly companyName: string;
  readonly onCompanyNameChange: (v: string) => void;
}

const RnaForm = memo(function RnaForm({
  value,
  onChange,
  hasError,
  companyName,
  onCompanyNameChange,
}: RnaFormProps) {
  return (
    <div className="space-y-6">
      <FormField
        label="Numéro RNA à vérifier"
        htmlFor="rna-input"
        hint="La lettre W suivie de 9 chiffres (ex : W751004076)"
        required
      >
        <Input
          id="rna-input"
          type="text"
          value={value}
          onChange={onChange}
          placeholder="Ex : W751004076"
          hasError={hasError && !value}
        />
      </FormField>
      <FormField
        label="Nom de l'association"
        htmlFor="rna-association-name"
        hint="Saisissez le nom que votre interlocuteur vous a indiqué. Nous vérifierons qu'il correspond bien à ce numéro RNA dans le registre officiel."
        badge="Détecte les usurpations d'identité"
      >
        <Input
          id="rna-association-name"
          type="text"
          value={companyName}
          onChange={onCompanyNameChange}
          placeholder="Ex : Croix-Rouge française, Les Restos du Cœur…"
        />
      </FormField>
      <div className="p-5 bg-brand-50 border-2 border-brand-200 rounded-xl">
        <h4 className="text-base font-bold text-brand-900 mb-2">
          ℹ️ Comment ça marche ?
        </h4>
        <ul className="text-sm text-brand-800 space-y-1.5">
          <li>
            • <strong>Existence :</strong> contrôle dans le Répertoire
            National des Associations
          </li>
          <li>
            • <strong>Statut :</strong> l&apos;association est-elle active ou
            dissoute ?
          </li>
          <li>
            • <strong>Correspondance :</strong> si vous fournissez un nom, on
            vérifie qu&apos;il correspond bien au numéro
          </li>
        </ul>
      </div>
      <div className="p-5 bg-amber-50 border-2 border-amber-200 rounded-xl">
        <h4 className="mb-2 flex items-center gap-2 text-base font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          Pourquoi vérifier un RNA ?
        </h4>
        <p className="text-sm text-amber-800">
          Les faux appels aux dons usurpent souvent l&apos;identité
          d&apos;associations reconnues (Croix-Rouge, Restos du Cœur…) en
          fournissant un vrai numéro RNA mais un faux nom, ou inversement. En
          saisissant le nom, vous pouvez détecter cette usurpation avant de
          faire un don.
        </p>
      </div>
    </div>
  );
});

interface ImageUploadFormProps {
  readonly imageBase64: string;
  readonly imageFileName: string;
  readonly onImageChange: (base64: string, fileName: string) => void;
  readonly onImageClear: () => void;
  readonly hasError: boolean;
}

const ImageUploadForm = memo(function ImageUploadForm({
  imageBase64,
  imageFileName,
  onImageChange,
  onImageClear,
  hasError,
}: ImageUploadFormProps) {
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File | undefined) => {
      setLocalError(null);
      if (!file) return;

      if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
        setLocalError("Format non supporté. Utilisez une image JPEG, PNG ou WEBP.");
        return;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        setLocalError("Image trop volumineuse (8 Mo maximum).");
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === "string") {
          onImageChange(result, file.name);
        } else {
          setLocalError("Impossible de lire cette image.");
        }
      };
      reader.onerror = () => {
        setLocalError("Impossible de lire cette image.");
      };
      reader.readAsDataURL(file);
    },
    [onImageChange],
  );

  return (
    <div className="space-y-4">
      <FormField
        label="Ajoutez une capture d'écran ou une photo"
        htmlFor="image-input"
        hint="Screenshot d'un SMS, d'un email, d'un site suspect… (JPEG, PNG ou WEBP, 8 Mo max)"
        required
      >
        {imageBase64 ? (
          <div className="relative rounded-2xl border-2 border-slate-200 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageBase64}
              alt={imageFileName || "Image à analyser"}
              className="w-full max-h-96 object-contain bg-slate-50"
            />
            <div className="flex items-center justify-between p-3 bg-slate-50 border-t-2 border-slate-200">
              <span className="text-sm text-slate-600 truncate">
                {imageFileName}
              </span>
              <button
                type="button"
                onClick={() => {
                  onImageClear();
                  if (inputRef.current) inputRef.current.value = "";
                }}
                className="shrink-0 px-4 py-2 text-sm font-bold text-red-700 bg-red-50 border-2 border-red-200 rounded-xl hover:bg-red-100 transition-colors"
              >
                Retirer l&apos;image
              </button>
            </div>
          </div>
        ) : (
          <label
            htmlFor="image-input"
            className={[
              "flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed cursor-pointer transition-colors min-h-40",
              hasError
                ? "border-red-300 bg-red-50"
                : "border-slate-200 hover:border-brand-300 hover:bg-brand-50",
            ].join(" ")}
          >
            <Camera className="h-9 w-9 text-slate-400" aria-hidden="true" />
            <span className="text-base font-semibold text-slate-600">
              Appuyez ici pour choisir une image
            </span>
            <span className="text-sm text-slate-400">
              JPEG, PNG ou WEBP — 8 Mo max
            </span>
          </label>
        )}
        <input
          ref={inputRef}
          id="image-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
          }}
          className="sr-only"
        />
      </FormField>
      {localError !== null && (
        <p role="alert" className="text-base text-red-700 font-semibold">
          {localError}
        </p>
      )}
      <div className="p-4 bg-brand-50 border-2 border-brand-200 rounded-xl">
        <p className="text-sm text-brand-800">
          Notre IA lit le texte visible dans l&apos;image et repère les
          éléments visuels suspects (faux logos, formulaires trompeurs, QR
          codes…). L&apos;image n&apos;est jamais conservée : seul le résultat
          de l&apos;analyse est enregistré.
        </p>
      </div>
    </div>
  );
});

interface TextFormProps extends BaseFormProps {
  readonly value: string;
  readonly onChange: (v: string) => void;
  readonly isAuto?: boolean;
}

const TextForm = memo(function TextForm({
  value,
  onChange,
  hasError,
  isAuto = false,
  enriched,
  onEnrichedChange,
}: TextFormProps) {
  return (
    <div className="space-y-6">
      <FormField
        label={
          isAuto ? "Collez ici ce qui vous semble suspect" : "Le texte suspect"
        }
        htmlFor="input-text"
        hint={
          isAuto
            ? "Copiez n'importe quoi : un lien, un email, un numéro, un texte… on s'occupe de tout"
            : "Copiez le texte suspect : publicité, courrier, formulaire, message…"
        }
        required
      >
        <TextArea
          id="input-text"
          value={value}
          onChange={onChange}
          rows={7}
          placeholder={
            isAuto
              ? "Collez ici ce qui vous paraît louche…"
              : "Collez ici le texte suspect à analyser…"
          }
          hasError={hasError}
        />
      </FormField>
      <PrecisionPanel>
        <CommonEnrichedFields fields={enriched} onChange={onEnrichedChange} />
      </PrecisionPanel>
    </div>
  );
});

// ─── Sélecteur de type ────────────────────────────────────────────────────────

interface TypeSelectorProps {
  readonly value: AnalyzableType | "auto";
  readonly onChange: (v: AnalyzableType | "auto") => void;
}

const TypeSelector = memo(function TypeSelector({
  value,
  onChange,
}: TypeSelectorProps) {
  return (
    <div className="space-y-3">
      <p className="text-xl font-bold text-slate-900">
        Qu&apos;est-ce que vous voulez vérifier ?
      </p>
      <p className="text-base text-slate-500">
        Choisissez le type de contenu suspect :
      </p>
      <div
        className="grid grid-cols-2 sm:grid-cols-3 gap-3"
        role="radiogroup"
        aria-label="Type d'analyse"
      >
        {ANALYSIS_TYPES.map((t) => {
          const isSelected = value === t.value;
          const Icon = t.icon;
          return (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => {
                onChange(t.value);
              }}
              className={[
                "flex min-h-25 flex-col items-center justify-center gap-2 rounded-2xl border-2 p-4 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2",
                isSelected
                  ? "border-brand-500 bg-brand-50 shadow-md"
                  : "border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50",
              ].join(" ")}
            >
              <Icon
                aria-hidden="true"
                className={`h-7 w-7 ${isSelected ? "text-brand-600" : "text-slate-400"}`}
              />
              <span
                className={`text-base font-bold leading-tight ${isSelected ? "text-brand-800" : "text-slate-700"}`}
              >
                {t.label}
              </span>
              <span
                className={`text-xs leading-tight ${isSelected ? "text-brand-600" : "text-slate-400"}`}
              >
                {t.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
});

// ─── Composants de résultat ───────────────────────────────────────────────────

const SCORING_MODE_CONFIG = {
  "ai-led": {
    label: "Analysé par IA",
    cls: "bg-cyan-100 text-cyan-800 border-cyan-200",
    icon: Bot,
  },
  mixed: {
    label: "IA + règles combinées",
    cls: "bg-brand-100 text-brand-800 border-brand-200",
    icon: Split,
  },
  "regex-led": {
    label: "Analyse par règles",
    cls: "bg-slate-100 text-slate-700 border-slate-200",
    icon: Ruler,
  },
} as const satisfies Record<ScoringMode, DisplayConfig>;

function ScoringModeBadge({ mode }: Readonly<{ mode: ScoringMode }>) {
  const cfg = SCORING_MODE_CONFIG[mode];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${cfg.cls}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

function ScamTypes({ scamTypes }: Readonly<{ scamTypes: readonly string[] }>) {
  const visible = scamTypes.filter((t) => t !== "unknown");
  if (visible.length === 0) return null;
  return (
    <div className="space-y-3">
      <h4 className="text-lg font-bold text-slate-900">
        Type d&apos;Escroquerie identifié
      </h4>
      <div className="flex flex-wrap gap-3">
        {visible.map((type) => (
          <span
            key={type}
            className="inline-flex items-center px-4 py-2 rounded-full text-base font-semibold bg-orange-100 text-orange-900 border-2 border-orange-200"
          >
            {getScamLabel(type)}
          </span>
        ))}
      </div>
    </div>
  );
}

function RegexTriggers({ result }: Readonly<{ result: AnalysisResult }>) {
  const { triggers } = result.regex;
  if (!triggers?.length) return null;
  return (
    <div className="space-y-3">
      <h4 className="text-lg font-bold text-slate-900">
        Éléments suspects détectés ({triggers.length})
      </h4>
      <ul className="space-y-2">
        {triggers.map((trigger, i) => (
          <li
            key={`${trigger.type}-${i}`}
            className="flex items-start gap-3 p-4 bg-amber-50 border-2 border-amber-200 rounded-xl"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-base font-bold text-amber-900">
                {trigger.type}
              </p>
              <p className="text-sm text-amber-800 truncate">{trigger.match}</p>
              {trigger.description && (
                <p className="text-sm text-amber-700 mt-1">
                  {trigger.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AIAnalysis({ result }: Readonly<{ result: AnalysisResult }>) {
  if (!result.ai) {
    return (
      <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
        <p className="text-base text-slate-500">
          Analyse IA non disponible pour ce contenu.
        </p>
      </div>
    );
  }

  const scoringMode = getScoringMode(result as ExtendedResult);
  const confidence = result.ai.confidence;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Bot className="h-6 w-6 shrink-0 text-cyan-600" aria-hidden="true" />
        <h4 className="text-lg font-bold text-slate-900">
          {scoringMode === "ai-led" ? "Verdict IA (prioritaire)" : "Analyse IA"}
        </h4>
        <div className="ml-auto flex items-center gap-2">
          <div
            role="progressbar"
            aria-valuenow={confidence}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Confiance de l'IA : ${confidence}%`}
            className="h-2 w-24 overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full rounded-full bg-cyan-500"
              style={{ width: `${Math.max(0, Math.min(100, confidence))}%` }}
            />
          </div>
          <span className="text-base text-slate-500 font-medium whitespace-nowrap">
            {confidence}%
          </span>
        </div>
      </div>

      {scoringMode === "ai-led" && (
        <p className="flex items-start gap-2 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-900">
          <Bot className="mt-px h-4 w-4 shrink-0 text-cyan-600" aria-hidden="true" />
          Le verdict est principalement guidé par l&apos;IA (confiance ≥ 70 %).
          Les règles servent à enrichir les détails.
        </p>
      )}
      {scoringMode === "mixed" && (
        <p className="flex items-start gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-900">
          <Split className="mt-px h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
          L&apos;IA et les règles collaborent : l&apos;IA est incertaine, les
          règles renforcent ou corrigent son verdict.
        </p>
      )}

      <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
        <p className="text-lg text-slate-800 leading-relaxed">
          {result.ai.explanation}
        </p>
      </div>

      {(result.ai.indicators?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <h5 className="text-base font-bold text-slate-700">
            Signaux d&apos;alerte repérés par l&apos;IA
          </h5>
          <div className="flex flex-wrap gap-2">
            {result.ai.indicators!.map((indicator) => (
              <span
                key={indicator}
                className="inline-flex items-center rounded-full border border-cyan-200 bg-cyan-100 px-3 py-1.5 text-sm font-semibold text-cyan-900"
              >
                {indicator}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ExtractedTextPanel({
  result,
}: Readonly<{ result: ExtendedResult }>) {
  const text = getExtractedText(result);
  if (!text) return null;
  return (
    <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl space-y-2">
      <h4 className="flex items-center gap-2 text-base font-bold text-slate-700">
        <ScanSearch className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        Texte détecté dans l&apos;image
      </h4>
      <p className="text-base text-slate-800 whitespace-pre-wrap leading-relaxed">
        {text}
      </p>
    </div>
  );
}

function Recommendation({ result }: Readonly<{ result: AnalysisResult }>) {
  const isDangerous = result.risk === "dangerous" || result.risk === "critical";
  return (
    <div
      className={`p-6 rounded-2xl border-4 space-y-4 ${isDangerous ? "bg-red-50 border-red-300" : "bg-orange-50 border-orange-200"}`}
    >
      <h4
        className={`flex items-center gap-2 text-xl font-black ${isDangerous ? "text-red-900" : "text-orange-900"}`}
      >
        <Lightbulb
          className={`h-5 w-5 shrink-0 ${isDangerous ? "text-red-600" : "text-orange-600"}`}
          aria-hidden="true"
        />
        Que faire ?
      </h4>
      <p
        className={`text-lg leading-relaxed font-medium ${isDangerous ? "text-red-800" : "text-orange-800"}`}
      >
        {result.recommendation}
      </p>
      {result.actions.length > 0 && (
        <ul className="space-y-3">
          {result.actions.map((action) => (
            <li
              key={action}
              className={`flex items-start gap-3 text-lg font-semibold ${isDangerous ? "text-red-800" : "text-orange-800"}`}
            >
              <span className="shrink-0 text-xl" aria-hidden="true">
                →
              </span>
              {action}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SmsScamReportNotice({ inputType }: Readonly<{ inputType: string }>) {
  const isSmsContext = inputType === "phone" || inputType === "message";
  return (
    <div
      role="note"
      aria-label="Signalement des SMS frauduleux"
      className="rounded-2xl border-2 border-brand-300 bg-brand-50 overflow-hidden"
    >
      <div className="bg-brand-600 px-5 py-4 flex items-center gap-3">
        <Smartphone className="h-8 w-8 shrink-0 text-white" aria-hidden="true" />
        <div>
          <p className="text-base font-black text-white">
            Signalez ce {isSmsContext ? "SMS / appel" : "message"} frauduleux au{" "}
            <span className="underline decoration-dotted">33700</span>
          </p>
          <p className="text-sm text-brand-100">
            Gratuit · Disponible depuis tous les opérateurs · Aide à bloquer ces
            numéros pour tous
          </p>
        </div>
      </div>
      <div className="p-5 space-y-4">
        <div className="space-y-3">
          <p className="text-sm font-bold text-brand-900 uppercase tracking-wide">
            Comment signaler en 2 étapes :
          </p>
          <ol className="space-y-2">
            <li className="flex items-start gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-black flex items-center justify-center mt-0.5">
                1
              </span>
              <p className="text-sm text-brand-900 leading-relaxed">
                <strong>Transférez le SMS</strong> reçu au numéro{" "}
                <strong className="text-brand-700">33700</strong>. Appuyez
                longuement sur le SMS → &quot;Transférer&quot; → saisissez
                33700.
              </p>
            </li>
            <li className="flex items-start gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-brand-600 text-white text-xs font-black flex items-center justify-center mt-0.5">
                2
              </span>
              <p className="text-sm text-brand-900 leading-relaxed">
                <strong>Répondez au SMS de confirmation</strong> que le 33700
                vous enverra, en indiquant le numéro de l&apos;expéditeur
                suspect.
              </p>
            </li>
          </ol>
        </div>
        <a
          href="sms:33700"
          className="flex items-center justify-center gap-3 w-full py-3 px-5 bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-bold text-base rounded-xl transition-colors"
          aria-label="Ouvrir l'application SMS pour transférer au 33700"
        >
          <MessageSquare className="h-5 w-5" aria-hidden="true" />
          Transférer au 33700 (ouvre votre SMS)
        </a>
        <div className="pt-2 border-t border-brand-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-start gap-2 text-sm text-brand-800">
            <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>0 805 805 817</strong> — Info Escroqueries
              <br />
              <span className="text-xs opacity-75">
                Gratuit, lun–ven 9h–18h30
              </span>
            </span>
          </div>
          <div className="flex items-start gap-2 text-sm text-brand-800">
            <Shield className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <a
                href="https://www.cybermalveillance.gouv.fr"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline"
              >
                cybermalveillance.gouv.fr
              </a>
              <br />
              <span className="text-xs opacity-75">
                Assistance aux victimes
              </span>
            </span>
          </div>
          <div className="flex items-start gap-2 text-sm text-brand-800">
            <Scale className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <a
                href="https://internet-signalement.gouv.fr/etape/contenu"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline"
              >
                Pharos
              </a>{" "}
              — signalement des contenus illicites en ligne
              <br />
              <span className="text-xs opacity-75">
                Ministère de l&apos;Intérieur
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function LinkAnalysis({
  linkAnalysis,
}: Readonly<{ linkAnalysis?: readonly LinkAnalysisItem[] }>) {
  if (!linkAnalysis?.length) return null;
  return (
    <div className="space-y-3">
      <h4 className="flex items-center gap-2 text-lg font-bold text-slate-900">
        <Link2 className="h-5 w-5 text-slate-500" aria-hidden="true" />
        Analyse des liens ({linkAnalysis.length})
      </h4>
      <ul className="space-y-3">
        {linkAnalysis.map((link) => {
          const LinkIcon = RISK_LINK_ICONS[link.risk] ?? HelpCircle;
          return (
          <li
            key={link.url}
            className={`p-4 border-2 rounded-xl ${RISK_LINK_COLORS[link.risk] ?? "bg-slate-50 border-slate-200"}`}
          >
            <div className="flex items-start gap-3">
              <LinkIcon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold truncate">{link.url}</p>
                <p className="text-sm font-semibold mt-1">
                  Risque : {link.risk}
                </p>
                {link.scamTypes.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {link.scamTypes
                      .filter((t) => t !== "unknown")
                      .map((type) => (
                        <span
                          key={type}
                          className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-white/50"
                        >
                          {getScamLabel(type)}
                        </span>
                      ))}
                  </div>
                )}
                <p className="text-sm mt-2 opacity-80">{link.recommendation}</p>
              </div>
            </div>
          </li>
          );
        })}
      </ul>
    </div>
  );
}

function ContextFieldsDisplay({
  contextFields,
}: Readonly<{ contextFields?: AnalysisContextFields }>) {
  if (!contextFields) return null;
  const entries = (
    Object.keys(contextFields) as Array<keyof AnalysisContextFields>
  )
    .filter((key) => Boolean(contextFields[key]))
    .map((key) => [key, contextFields[key]] as const);
  if (entries.length === 0) return null;
  return (
    <div className="p-5 bg-brand-50 border-2 border-brand-200 rounded-xl space-y-3">
      <h4 className="text-base font-bold text-brand-900">
        Informations que vous avez fournies
      </h4>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
        {entries.map(([key, value]) => (
          <div key={key} className="flex flex-col">
            <dt className="text-sm font-semibold text-brand-700">
              {CONTEXT_FIELD_LABELS[key] ?? key}
            </dt>
            <dd className="text-base text-brand-900 font-medium truncate">
              {String(value)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function NameMatchPanel({ nameMatch }: Readonly<{ nameMatch: NameMatchData }>) {
  const cfg = NAME_MATCH_CONFIG[nameMatch.level];
  const barColor = NAME_MATCH_BAR_COLOR[nameMatch.level];
  const Icon = cfg.icon;
  return (
    <div className={`p-5 border-2 rounded-xl space-y-4 ${cfg.cls}`}>
      <div className="flex items-center gap-2">
        <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
        <h4 className="text-base font-bold flex-1">
          Correspondance du nom —{" "}
          <span className="font-black">{cfg.label}</span>
        </h4>
        <span className="text-sm font-semibold opacity-70 shrink-0">
          {nameMatch.similarity}% de similarité
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={nameMatch.similarity}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Similarité : ${nameMatch.similarity}%`}
        className="h-2.5 w-full overflow-hidden rounded-full bg-white/50"
      >
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${Math.max(0, Math.min(100, nameMatch.similarity))}%` }}
        />
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="bg-white/50 rounded-lg p-3">
          <dt className="font-semibold opacity-70 mb-1">
            Nom que vous avez saisi
          </dt>
          <dd className="font-bold text-base wrap-break-word">
            {nameMatch.claimedName}
          </dd>
        </div>
        <div className="bg-white/50 rounded-lg p-3">
          <dt className="font-semibold opacity-70 mb-1">
            Nom officiel dans le registre SIRENE
          </dt>
          <dd className="font-bold text-base wrap-break-word">
            {nameMatch.officialName}
          </dd>
        </div>
      </dl>
      <p className="text-sm leading-relaxed font-medium">{nameMatch.message}</p>
      {nameMatch.level === "mismatch" && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-300 bg-red-100 p-3 text-xs font-semibold text-red-800">
          <ScanSearch className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
          Vérifiez l&apos;identité de votre interlocuteur sur{" "}
          <a
            href="https://annuaire-entreprises.data.gouv.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold"
          >
            annuaire-entreprises.data.gouv.fr
          </a>
          </span>
        </div>
      )}
    </div>
  );
}

function SiretResultDisplay({ result }: Readonly<{ result: AnalysisResult }>) {
  const raw = isSiretDetails(result.regex.details)
    ? result.regex.details
    : null;
  const luhnValid = raw?.luhnValid ?? null;
  const siretExtracted =
    typeof raw?.siretExtracted === "string" ? raw.siretExtracted : null;
  const inseeChecked =
    typeof raw?.inseeChecked === "boolean" ? raw.inseeChecked : undefined;
  const inseeExists =
    typeof raw?.inseeExists === "boolean" ? raw.inseeExists : undefined;
  const inseeActive =
    typeof raw?.inseeActive === "boolean" ? raw.inseeActive : undefined;
  const companyName =
    typeof raw?.companyName === "string" ? raw.companyName : undefined;
  const companyAddress =
    typeof raw?.companyAddress === "string" ? raw.companyAddress : undefined;
  const creationDate =
    typeof raw?.creationDate === "string" ? raw.creationDate : undefined;
  const nameMatch: NameMatchData | null = isNameMatchData(raw?.nameMatch)
    ? raw.nameMatch
    : null;

  // Extract siretLabel and formattedSiret with proper type checking
  let siretLabel: "SIREN" | "SIRET" | null = null;
  let formattedSiret: string | null = null;

  if (siretExtracted !== null) {
    siretLabel = siretExtracted.length === 9 ? "SIREN" : "SIRET";
    formattedSiret = siretExtracted.replace(
      /(\d{3})(\d{3})(\d{3})(\d{5})?/,
      (_, a: string, b: string, c: string, d: string) =>
        [a, b, c, d].filter(Boolean).join(" "),
    );
  }

  return (
    <div className="space-y-4">
      {siretExtracted !== null &&
        formattedSiret !== null &&
        siretLabel !== null && (
          <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
            <h4 className="text-base font-bold text-slate-700 mb-2">
              Numéro analysé
            </h4>
            <p className="text-lg font-mono font-bold text-slate-900">
              {siretLabel} : {formattedSiret}
            </p>
          </div>
        )}
      <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl space-y-3">
        <h4 className="text-base font-bold text-slate-700">
          Vérification du format
        </h4>
        {luhnValid === true && (
          <div className="flex items-center gap-3 text-emerald-700 bg-emerald-50 p-3 rounded-lg border-2 border-emerald-200">
            <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span className="font-semibold">Format valide</span>
          </div>
        )}
        {luhnValid === false && (
          <div className="flex items-start gap-3 text-red-700 bg-red-50 p-3 rounded-lg border-2 border-red-200">
            <XCircle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <span className="font-semibold">
              Format invalide — ce numéro ne passe pas la vérification. Il
              s&apos;agit très probablement d&apos;un faux numéro inventé de
              toutes pièces.
            </span>
          </div>
        )}
        {luhnValid === null && (
          <p className="text-slate-500 text-sm">
            Aucun numéro détecté dans la saisie.
          </p>
        )}
      </div>
      {inseeChecked !== undefined && (
        <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl space-y-4">
          <h4 className="text-base font-bold text-slate-700">
            Vérification dans le registre SIRENE officiel
          </h4>
          {inseeExists === false && (
            <div className="flex items-start gap-3 text-red-700 bg-red-50 p-3 rounded-lg border-2 border-red-200">
              <Siren className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              <span className="font-semibold">
                Ce numéro est <strong>introuvable</strong> dans le registre
                officiel SIRENE. Il s&apos;agit très probablement d&apos;un faux
                numéro ou d&apos;une usurpation d&apos;identité.
              </span>
            </div>
          )}
          {inseeExists === true && inseeActive === false && (
            <div className="flex items-start gap-3 text-orange-800 bg-orange-50 p-3 rounded-lg border-2 border-orange-300">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
              <span className="font-semibold">
                Ce numéro existe mais correspond à une entreprise{" "}
                <strong>inactive</strong> (fermée ou radiée). Un escroc pourrait
                l&apos;utiliser pour paraître légitime.
              </span>
            </div>
          )}
          {inseeExists === true && inseeActive === true && (
            <div className="flex items-center gap-3 text-emerald-700 bg-emerald-50 p-3 rounded-lg border-2 border-emerald-200">
              <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span className="font-semibold">Entreprise active</span>
            </div>
          )}
          {inseeExists === true && companyName !== undefined && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                  Nom officiel
                </dt>
                <dd className="font-bold text-slate-900 text-base wrap-break-word">
                  {companyName}
                </dd>
              </div>
              {companyAddress !== undefined && (
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                    Siège social
                  </dt>
                  <dd className="font-semibold text-slate-800 text-sm wrap-break-word">
                    {companyAddress}
                  </dd>
                </div>
              )}
              {creationDate !== undefined && (
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                    Date de création
                  </dt>
                  <dd className="font-semibold text-slate-800 text-sm">
                    {new Date(creationDate).toLocaleDateString("fr-FR", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </dd>
                </div>
              )}
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                  Statut
                </dt>
                <dd
                  className={`flex items-center gap-1.5 text-sm font-bold ${inseeActive === true ? "text-emerald-700" : "text-red-700"}`}
                >
                  {inseeActive === true ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Active
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Inactive
                    </>
                  )}
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}
      {nameMatch !== null && <NameMatchPanel nameMatch={nameMatch} />}
    </div>
  );
}

// ─── Carte de résultat ────────────────────────────────────────────────────────

interface AnalysisResultCardProps {
  readonly result: ExtendedResult;
  readonly onCopy: () => void;
}

function AnalysisResultCard({ result, onCopy }: AnalysisResultCardProps) {
  const scoringMode = getScoringMode(result);
  const show33700 = shouldShow33700(result);

  return (
    <div className="rounded-2xl border-2 border-slate-200 bg-white shadow-lg overflow-hidden">
      <div className="bg-slate-800 px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-xl font-black text-white">
            Résultat de l&apos;analyse
          </h3>
          <ScoringModeBadge mode={scoringMode} />
        </div>
        <button
          onClick={onCopy}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-base font-bold text-slate-200 bg-slate-700 border-2 border-slate-600 rounded-xl hover:bg-slate-600 transition-colors min-h-12"
        >
          <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
          Copier
        </button>
      </div>
      <div className="p-6 space-y-6">
        <ContextFieldsDisplay contextFields={result.contextFields} />
        <LinkAnalysis linkAnalysis={result.linkAnalysis} />
        {result.inputType === "siret" ? (
          <SiretResultDisplay result={result} />
        ) : (
          <>
            {result.inputType === "image" && <ExtractedTextPanel result={result} />}
            <ScamTypes scamTypes={result.scamTypes} />
            <RegexTriggers result={result} />
            <AIAnalysis result={result} />
            <Recommendation result={result} />
          </>
        )}
        {show33700 && <SmsScamReportNotice inputType={result.inputType} />}
        <div className="pt-4 border-t-2 border-slate-100 flex flex-wrap gap-4 text-sm text-slate-400 font-medium">
          <span>Référence : {result.analysisId}</span>
          <span>Type : {result.inputType}</span>
          <time dateTime={result.timestamp}>
            Date : {new Date(result.timestamp).toLocaleString("fr-FR")}
          </time>
        </div>
      </div>
    </div>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function AnalyzeClient(): React.JSX.Element {
  const [form, dispatch] = useReducer(formReducer, FORM_INITIAL_STATE);
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<ExtendedResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileWidgetKey, setTurnstileWidgetKey] = useState(0);

  const resultRef = useRef<HTMLDivElement>(null);
  const { copied, copy } = useClipboard();

  // Scroll vers le résultat dès qu'il apparaît
  useEffect(() => {
    if (status !== "success" || !resultRef.current) return;
    const timer = setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
    return () => {
      clearTimeout(timer);
    };
  }, [status]);

  // ─── Dispatchers mémoïsés ───────────────────────────────────────────────────

  const setField = useCallback(
    <K extends keyof AnalysisContextFields>(key: K, value: string) => {
      dispatch({ type: "SET_CONTEXT_FIELD", payload: { key, value } });
    },
    [],
  );

  const setEnrichedField = useCallback(
    (key: keyof EnrichedFields, value: string | boolean) => {
      dispatch({ type: "SET_ENRICHED_FIELD", payload: { key, value } });
    },
    [],
  );

  const handleTypeChange = useCallback((type: AnalyzableType | "auto") => {
    dispatch({ type: "SET_TYPE", payload: type });
    setError(null);
    setResult(null);
    setStatus("idle");
  }, []);

  const handleMainValueChange = useCallback((v: string) => {
    dispatch({ type: "SET_MAIN_VALUE", payload: v });
  }, []);

  const handleEmailLinksChange = useCallback((links: readonly LinkEntry[]) => {
    dispatch({ type: "SET_EMAIL_LINKS", payload: links });
  }, []);

  const handleSiretCompanyChange = useCallback((v: string) => {
    dispatch({ type: "SET_SIRET_COMPANY", payload: v });
  }, []);

  const handleImageChange = useCallback((base64: string, fileName: string) => {
    dispatch({ type: "SET_IMAGE", payload: { base64, fileName } });
    setError(null);
  }, []);

  const handleImageClear = useCallback(() => {
    dispatch({ type: "CLEAR_IMAGE" });
  }, []);

  const resetTurnstile = useCallback(() => {
    setTurnstileToken("");
    setTurnstileWidgetKey((currentKey) => currentKey + 1);
  }, []);

  // ─── Construction du corps de requête ──────────────────────────────────────

  const buildRequestBody = useCallback(
    (primaryValue: string): Record<string, unknown> => {
      const {
        analysisType,
        contextFields,
        enrichedFields,
        mainValue,
        emailLinks,
        siretCompanyName,
        imageBase64,
      } = form;
      const body: Record<string, unknown> = { value: primaryValue };

      // On n'envoie 'type' que si c'est un type connu — pas 'auto'
      if (isAnalyzableType(analysisType)) body["type"] = analysisType;

      const hasContext = Object.values(contextFields).some(
        (v) => typeof v === "string" && v.trim().length > 0,
      );
      if (hasContext) body["contextFields"] = contextFields;

      if (analysisType === "email" && emailLinks.length > 0) {
        const validLinks = emailLinks
          .map((l) => l.value.trim())
          .filter(Boolean)
          .map((url) => (/^https?:\/\//i.test(url) ? url : `https://${url}`));
        if (validLinks.length > 0) body["emailLinks"] = validLinks;
      }

      if (
        (analysisType === "siret" || analysisType === "rna") &&
        siretCompanyName.trim().length > 0
      ) {
        body["claimedCompanyName"] = siretCompanyName.trim();
      }

      if (analysisType === "image" && imageBase64) {
        body["imageBase64"] = imageBase64;
      }

      const enrichedContext = buildEnrichedContext({
        analysisType,
        enrichedFields,
        mainValue,
      });

      if (analysisType === "email" && mainValue.trim()) {
        const emailBodySection = `Corps de l'email :\n${mainValue.trim()}`;
        body["context"] = enrichedContext.trim()
          ? `${emailBodySection}\n\n${enrichedContext}`
          : emailBodySection;
      } else if (enrichedContext.trim()) {
        body["context"] = enrichedContext;
      }

      return body;
    },
    [form],
  );

  const getPrimaryValue = useCallback((): string => {
    const { analysisType, contextFields, mainValue, imageFileName } = form;
    if (analysisType === "email") {
      return (
        contextFields.senderEmail?.trim() ??
        contextFields.senderName?.trim() ??
        contextFields.subject?.trim() ??
        mainValue.trim().substring(0, 200)
      );
    }
    if (analysisType === "phone")
      return (contextFields.senderPhone ?? "").trim();
    if (analysisType === "image")
      return imageFileName.trim() || "capture-ecran";
    return mainValue.trim();
  }, [form]);

  const getErrorMessage = useCallback((): string => {
    const { analysisType } = form;
    if (analysisType === "phone")
      return "Veuillez entrer un numéro de téléphone";
    if (analysisType === "email")
      return "Veuillez remplir au moins l'adresse de l'expéditeur ou le corps de l'email";
    if (analysisType === "image")
      return "Veuillez ajouter une image à analyser";
    return "Veuillez remplir le champ principal avant de continuer";
  }, [form]);

  const getAnalyzeHttpErrorMessage = useCallback(
    (statusCode: number, rawData: unknown): string => {
      let message =
        isApiResponse(rawData) && !rawData.success
          ? (rawData.error ?? `Erreur HTTP ${statusCode}`)
          : `Erreur HTTP ${statusCode}`;

      if (statusCode === 403 && /captcha/i.test(message)) {
        message = `${message} Merci de valider le captcha a nouveau.`;
      }

      return message;
    },
    [],
  );

  // ─── Analyse ────────────────────────────────────────────────────────────────

  const handleAnalyze = useCallback(async () => {
    const { analysisType, mainValue, imageBase64 } = form;
    const primaryValue = getPrimaryValue();
    const hasEmailBody =
      analysisType === "email" && mainValue.trim().length > 0;

    if (analysisType === "image" && !imageBase64) {
      setError(getErrorMessage());
      return;
    }

    if (!primaryValue && !hasEmailBody) {
      setError(getErrorMessage());
      return;
    }

    const finalValue =
      primaryValue || (hasEmailBody ? mainValue.trim().substring(0, 200) : "");
    if (!turnstileToken) {
      setError(
        "Veuillez valider le captcha anti-robot avant de lancer l'analyse.",
      );
      return;
    }

    setStatus("loading");
    setError(null);
    setResult(null);

    let shouldResetTurnstile = false;

    try {
      const requestBody = buildRequestBody(finalValue);
      requestBody.turnstileToken = turnstileToken;
      shouldResetTurnstile = true;

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const rawData: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getAnalyzeHttpErrorMessage(response.status, rawData));
      }

      // isApiSuccessResponse — aucun cast `as` requis
      if (!isApiSuccessResponse(rawData)) {
        throw new Error("Réponse inattendue du serveur");
      }

      setResult(rawData.data);
      setStatus("success");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue");
      setStatus("error");
    } finally {
      if (shouldResetTurnstile) {
        resetTurnstile();
      }
    }
  }, [
    form,
    buildRequestBody,
    getPrimaryValue,
    getErrorMessage,
    getAnalyzeHttpErrorMessage,
    resetTurnstile,
    turnstileToken,
  ]);

  const handleCopyResult = useCallback(() => {
    if (!result) return;
    copy(
      [
        "Analyse Anti-Pépins",
        "==================",
        `Type : ${result.inputType}`,
        `Risque : ${result.risk}`,
        `Contenu : ${result.inputValue}`,
        `Recommandation : ${result.recommendation}`,
        result.actions.length > 0
          ? "\nActions conseillées :\n" +
            result.actions.map((a) => `  → ${a}`).join("\n")
          : "",
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }, [result, copy]);

  // ─── Props partagées mémoïsées ──────────────────────────────────────────────

  const sharedFormProps = useMemo(
    () => ({
      enriched: form.enrichedFields,
      onEnrichedChange: setEnrichedField,
    }),
    [form.enrichedFields, setEnrichedField],
  );

  const isError = status === "error";

  // ─── Rendu du formulaire ────────────────────────────────────────────────────

  const renderedForm = useMemo((): React.ReactNode => {
    const {
      analysisType,
      mainValue,
      contextFields,
      emailLinks,
      siretCompanyName,
      imageBase64,
      imageFileName,
    } = form;

    switch (analysisType) {
      case "url":
        return (
          <UrlForm
            value={mainValue}
            onChange={handleMainValueChange}
            hasError={isError}
            {...sharedFormProps}
          />
        );
      case "email":
        return (
          <EmailForm
            fields={contextFields}
            body={mainValue}
            links={emailLinks}
            onFieldChange={setField}
            onBodyChange={handleMainValueChange}
            onLinksChange={handleEmailLinksChange}
            hasError={isError}
            {...sharedFormProps}
          />
        );
      case "message":
        return (
          <MessageForm
            fields={contextFields}
            body={mainValue}
            onFieldChange={setField}
            onBodyChange={handleMainValueChange}
            hasError={isError}
            {...sharedFormProps}
          />
        );
      case "phone":
        return (
          <PhoneForm
            fields={contextFields}
            body={mainValue}
            onFieldChange={setField}
            onBodyChange={handleMainValueChange}
            hasError={isError}
            {...sharedFormProps}
          />
        );
      case "siret":
        return (
          <SiretForm
            value={mainValue}
            onChange={handleMainValueChange}
            hasError={isError}
            companyName={siretCompanyName}
            onCompanyNameChange={handleSiretCompanyChange}
          />
        );
      case "rna":
        return (
          <RnaForm
            value={mainValue}
            onChange={handleMainValueChange}
            hasError={isError}
            companyName={siretCompanyName}
            onCompanyNameChange={handleSiretCompanyChange}
          />
        );
      case "image":
        return (
          <ImageUploadForm
            imageBase64={imageBase64}
            imageFileName={imageFileName}
            onImageChange={handleImageChange}
            onImageClear={handleImageClear}
            hasError={isError}
          />
        );
      case "text":
        return (
          <TextForm
            value={mainValue}
            onChange={handleMainValueChange}
            hasError={isError}
            {...sharedFormProps}
          />
        );
      default:
        return (
          <TextForm
            value={mainValue}
            onChange={handleMainValueChange}
            hasError={isError}
            isAuto
            {...sharedFormProps}
          />
        );
    }
  }, [
    form,
    isError,
    sharedFormProps,
    setField,
    handleMainValueChange,
    handleEmailLinksChange,
    handleSiretCompanyChange,
    handleImageChange,
    handleImageClear,
  ]);

  // ─── Rendu ──────────────────────────────────────────────────────────────────

  return (
    <MainLayout>
      <div className="bg-slate-100 min-h-screen">
        {/* Hero */}
        <section className="bg-white border-b-4 border-slate-200 py-10">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
              Vérifier un contenu suspect
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Notre IA analyse en priorité votre contenu, renforcée par des
              règles de détection spécialisées. Les numéros SIRET/SIREN sont
              vérifiés en temps réel dans le répertoire SIRENE officiel, et les
              images (captures d&apos;écran, photos) sont lues et analysées
              directement par notre IA.
            </p>
            <p className="text-base text-slate-400">
              Gratuit · Confidentiel · Sans inscription
            </p>
          </div>
        </section>

        {/* Formulaire */}
        <section className="py-10" aria-label="Formulaire d'analyse">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white border-2 border-slate-200 overflow-hidden rounded-2xl shadow-sm">
              <div className="p-6 bg-slate-50 border-b-2 border-slate-200">
                <TypeSelector
                  value={form.analysisType}
                  onChange={handleTypeChange}
                />
              </div>

              <div className="p-6 space-y-6">
                {renderedForm}

                {error !== null && (
                  <div
                    role="alert"
                    className="flex items-start gap-4 p-5 bg-red-50 border-2 border-red-300 rounded-2xl"
                  >
                    <XCircle className="mt-0.5 h-7 w-7 shrink-0 text-red-600" aria-hidden="true" />
                    <div>
                      <p className="text-lg font-bold text-red-900">
                        Une erreur s&apos;est produite
                      </p>
                      <p className="text-base text-red-700 mt-1">{error}</p>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <CloudflareTurnstile
                    key={turnstileWidgetKey}
                    onSuccess={(token) => setTurnstileToken(token)}
                    onExpire={() => setTurnstileToken("")}
                  />
                </div>

                <div className="flex justify-center pt-2">
                  <Button
                    onClick={handleAnalyze}
                    variant="primary"
                    size="lg"
                    isLoading={status === "loading"}
                    disabled={status === "loading"}
                    aria-busy={status === "loading"}
                  >
                    {status === "loading" ? (
                      <span className="flex items-center gap-3 text-xl font-black py-1">
                        <svg
                          className="animate-spin h-6 w-6"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        Analyse en cours… Patientez
                      </span>
                    ) : (
                      <span className="flex items-center gap-3 py-1 text-xl font-black">
                        <Search className="h-5 w-5" aria-hidden="true" />
                        Analyser maintenant
                      </span>
                    )}
                  </Button>
                </div>
              </div>

              <p className="p-4 text-sm text-slate-500 border-t text-center border-slate-200 bg-slate-50">
                Toutes les recherches sont anonymes et confidentielles. Nous ne
                stockons aucune donnée personnelle identifiable (les images
                envoyées ne sont jamais conservées). Les analyses utilisent
                également des données publiques fournies par le gouvernement
                (ex. : données SIREN / SIRET) ainsi que des listes de menaces
                connues (ex. : URL de phishing référencées par les autorités).
              </p>
            </div>

            {/* Résultat */}
            {status === "success" && result !== null && (
              <div ref={resultRef} className="mt-6 space-y-6">
                <AnalysisResultCardV2
                  result={result}
                  onCopy={handleCopyResult}
                  copied={copied}
                />
                {copied && (
                  <output className="flex items-center justify-center gap-2 text-base font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Résultat copié dans le presse-papiers
                  </output>
                )}
              </div>
            )}

            {/* API SDK Promo */}
            <div className="mt-10">
              <div className="bg-gradient-to-r from-brand-600 to-brand-700 rounded-2xl p-8 text-white shadow-lg">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-3">
                    <h3 className="text-2xl font-bold">
                      Intégrez Anti-Pépins à votre site
                    </h3>
                    <p className="text-brand-100 text-base max-w-xl">
                      Développeurs, associations, professionnels : utilisez notre API pour protéger
                      vos utilisateurs. SDK JavaScript simple, documentation complète, tarifs adaptés.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/30 border border-brand-400/30">
                        <CheckCircle2 className="h-3 w-3 mr-1" aria-hidden="true" />
                        Analyse URL, email, phone, SMS
                      </span>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/30 border border-brand-400/30">
                        <CheckCircle2 className="h-3 w-3 mr-1" aria-hidden="true" />
                        SDK JavaScript open source
                      </span>
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/30 border border-brand-400/30">
                        <CheckCircle2 className="h-3 w-3 mr-1" aria-hidden="true" />
                        Rate limiting & quotas
                      </span>
                    </div>
                  </div>
                  <a
                    href="/api-sdk/demande"
                    className="shrink-0 inline-flex items-center gap-2 px-6 py-4 bg-white text-brand-700 font-bold rounded-xl hover:bg-brand-50 transition-colors shadow-lg"
                  >
                    Demander une clé API
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </MainLayout>
  );
}