"use client";

// Partie interactive de /analyze — état du formulaire, appel API, résultat.
// Isolée du reste de la page (sections SEO statiques dans sections.tsx) pour
// que le JS expédié au client se limite à ce qui a réellement besoin
// d'hydratation : les sections marketing/SEO restent des Server Components.

import { useCallback, useEffect, useId, useReducer, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2, Camera, ChevronDown, Link2, Mail, MessageSquare,
  RefreshCw, Search, Target, XCircle,
} from "lucide-react";
import { Button, TextArea, Select, Input } from "@/components/ui";
import { AnalysisResultCard } from "@/components/ds/AnalysisResultCard";
import { AnalyzeShareActions } from "@/components/social-share";
import type { AnalysisResult, AnalyzableType, AnalysisContextFields } from "@/lib/analyzer";
import { getEmailInput } from "./email-input";

// ─── Types ────────────────────────────────────────────────────────────────────

type AnalysisStatus = "idle" | "loading" | "success";

interface LinkEntry { readonly id: string; readonly value: string; }

interface EnrichedFields {
  readonly claimedIdentity?: string;
  readonly actionRequested?: string;
  readonly urgencyLevel?: string;
  readonly howReceived?: string;
  readonly mentionsMoney?: boolean;
  readonly asksForSecrecy?: boolean;
  readonly userComment?: string;
}

interface LinkAnalysisItem {
  readonly url: string;
  readonly risk: string;
  readonly scamTypes: readonly string[];
  readonly recommendation: string;
}

interface ImageAnalysisItem {
  readonly risk: string;
  readonly scamTypes: readonly string[];
  readonly extractedText: string;
  readonly score: number;
}

type ExtendedResult = AnalysisResult & {
  readonly linkAnalysis?: readonly LinkAnalysisItem[];
  readonly imageAnalysis?: ImageAnalysisItem;
};

interface ApiSuccessResponse { readonly success: true; readonly data: ExtendedResult; }

// ─── State formulaire ─────────────────────────────────────────────────────────

interface FormState {
  readonly analysisType: AnalyzableType | "auto";
  readonly mainValue: string;
  readonly contextFields: AnalysisContextFields;
  readonly emailLinks: readonly LinkEntry[];
  readonly enrichedFields: EnrichedFields;
  readonly siretCompanyName: string;
  readonly imageBase64: string;
  readonly imageFileName: string;
}

type FormAction =
  | { type: "SET_TYPE"; payload: AnalyzableType | "auto" }
  | { type: "SET_MAIN_VALUE"; payload: string }
  | { type: "SET_CONTEXT_FIELD"; payload: { key: keyof AnalysisContextFields; value: string } }
  | { type: "SET_EMAIL_LINKS"; payload: readonly LinkEntry[] }
  | { type: "SET_ENRICHED_FIELD"; payload: { key: keyof EnrichedFields; value: string | boolean } }
  | { type: "SET_SIRET_COMPANY"; payload: string }
  | { type: "SET_IMAGE"; payload: { base64: string; fileName: string } }
  | { type: "CLEAR_IMAGE" }
  | { type: "RESET" };

const FORM_INITIAL_STATE: FormState = {
  analysisType: "auto", mainValue: "", contextFields: {}, emailLinks: [],
  enrichedFields: {}, siretCompanyName: "", imageBase64: "", imageFileName: "",
};

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "SET_TYPE": {
      const textModes = ["auto", "email", "message", "text", "url"];
      const keepText = textModes.includes(state.analysisType) && textModes.includes(action.payload);
      return { ...FORM_INITIAL_STATE, analysisType: action.payload, mainValue: keepText ? state.mainValue : "" };
    }
    case "SET_MAIN_VALUE": return { ...state, mainValue: action.payload };
    case "SET_CONTEXT_FIELD": return { ...state, contextFields: { ...state.contextFields, [action.payload.key]: action.payload.value } };
    case "SET_EMAIL_LINKS": return { ...state, emailLinks: action.payload };
    case "SET_ENRICHED_FIELD": return { ...state, enrichedFields: { ...state.enrichedFields, [action.payload.key]: action.payload.value } };
    case "SET_SIRET_COMPANY": return { ...state, siretCompanyName: action.payload };
    case "SET_IMAGE": return { ...state, imageBase64: action.payload.base64, imageFileName: action.payload.fileName };
    case "CLEAR_IMAGE": return { ...state, imageBase64: "", imageFileName: "" };
    case "RESET": return FORM_INITIAL_STATE;
    default: return state;
  }
}

// ─── Type Guards ──────────────────────────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isApiSuccessResponse(value: unknown): value is ApiSuccessResponse {
  return isRecord(value) && value["success"] === true && isRecord(value["data"]);
}

function isAnalyzableType(value: unknown): value is AnalyzableType {
  return ["url", "email", "message", "phone", "text", "siret", "rna", "image"].includes(value as string);
}

// ─── Constantes ───────────────────────────────────────────────────────────────

// Téléphone et Association (RNA) ont été retirés du sélecteur. Le moteur et
// l'API continuent de les traiter : un numéro collé en mode « Auto » reste
// donc analysé comme tel (`detectType`), seul le choix explicite disparaît.
const ANALYSIS_TYPES = [
  { value: "auto" as const, icon: Search, label: "Auto", description: "Détection auto" },
  { value: "url" as const, icon: Link2, label: "URL", description: "Lien" },
  { value: "email" as const, icon: Mail, label: "Email", description: "Email" },
  { value: "message" as const, icon: MessageSquare, label: "Message", description: "SMS, WhatsApp…" },
  { value: "siret" as const, icon: Building2, label: "SIRET", description: "Entreprise" },
  { value: "image" as const, icon: Camera, label: "Image", description: "Capture" },
] as const;

const URGENCY_OPTIONS = [
  { value: "", label: "-- Choisir --" }, { value: "urgent", label: "Très urgent" },
  { value: "moderate", label: "Un peu pressé" }, { value: "none", label: "Pas d'urgence" },
] as const;

const ACTION_REQUESTED_OPTIONS = [
  { value: "", label: "-- Choisir --" }, { value: "click-link", label: "Cliquer sur un lien" },
  { value: "call-back", label: "Rappeler" }, { value: "pay-money", label: "Payer" },
  { value: "give-info", label: "Donner infos" }, { value: "install-app", label: "Installer app" },
  { value: "send-code", label: "Envoyer code" }, { value: "other", label: "Autre" }, { value: "none", label: "Aucune" },
] as const;

const CLAIMED_IDENTITY_OPTIONS = [
  { value: "", label: "-- Choisir --" }, { value: "bank", label: "Ma banque" },
  { value: "government", label: "Administration" }, { value: "police", label: "Police" },
  { value: "laposte", label: "La Poste" }, { value: "tech-company", label: "Microsoft, Apple…" },
  { value: "edf-utilities", label: "EDF, opérateur" }, { value: "health", label: "Sécu sociale" },
  { value: "amazon", label: "Amazon" }, { value: "unknown-person", label: "Inconnu" },
  { value: "known-person", label: "Connaissance" }, { value: "other", label: "Autre" }, { value: "none", label: "Aucune" },
] as const;

const HOW_RECEIVED_OPTIONS = [
  { value: "", label: "-- Choisir --" }, { value: "unsolicited", label: "Spontané" },
  { value: "after-action", label: "Après action" }, { value: "expected", label: "Attendu" },
] as const;

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE_BYTES = 2_500_000;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildEnrichedContext(enrichedFields: EnrichedFields): string {
  const parts: string[] = [];
  if (enrichedFields.claimedIdentity) parts.push(`Identité : ${enrichedFields.claimedIdentity}`);
  if (enrichedFields.actionRequested) parts.push(`Action : ${enrichedFields.actionRequested}`);
  if (enrichedFields.urgencyLevel) parts.push(`Urgence : ${enrichedFields.urgencyLevel}`);
  if (enrichedFields.howReceived) parts.push(`Réception : ${enrichedFields.howReceived}`);
  if (enrichedFields.mentionsMoney !== undefined) parts.push(`Argent : ${enrichedFields.mentionsMoney ? "OUI" : "NON"}`);
  if (enrichedFields.asksForSecrecy !== undefined) parts.push(`Secret : ${enrichedFields.asksForSecrecy ? "OUI" : "NON"}`);
  if (enrichedFields.userComment?.trim()) parts.push(`Note : ${enrichedFields.userComment.trim()}`);
  return parts.join("\n\n");
}

function useClipboard(timeoutMs = 2000) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), timeoutMs); });
  }, [timeoutMs]);
  return { copied, copy };
}

// ─── Composant ────────────────────────────────────────────────────────────────

export function AnalyzeForm({
  variant = "advanced",
  imageAvailable = false,
}: {
  readonly variant?: "advanced" | "embedded";
  readonly imageAvailable?: boolean;
}): React.JSX.Element {
  const embedded = variant === "embedded";
  const instance = useId();
  const inputId = embedded ? `${instance}-input` : "main-input";
  const privacyId = embedded ? `${instance}-privacy` : "analyze-privacy";
  const errorId = embedded ? `${instance}-error` : "analysis-error";
  const emailFieldsId = `${instance}-email-fields`;
  const [form, dispatchForm] = useReducer(formReducer, FORM_INITIAL_STATE);
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<ExtendedResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { copied, copy } = useClipboard();
  const resultRef = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const imageReader = useRef<FileReader | null>(null);
  const [readingImage, setReadingImage] = useState(false);
  const [fieldError, setFieldError] = useState<"main" | "image" | null>(null);


  useEffect(() => () => {
    const currentRequest = request.current;
    request.current = null;
    currentRequest?.abort();
    const currentReader = imageReader.current;
    imageReader.current = null;
    currentReader?.abort();
  }, []);

  useEffect(() => {
    const node = resultRef.current;
    if (status !== "success" || !node) return;
    node.focus({ preventScroll: true });
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView?.({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
  }, [status]);

  const invalidateAnalysis = useCallback(() => {
    const current = request.current;
    request.current = null;
    if (current) {
      current.abort();
    }
    setResult(null);
    setError(null);
    setFieldError(null);
    setStatus("idle");
  }, []);

  const cancelImageRead = useCallback(() => {
    const current = imageReader.current;
    imageReader.current = null;
    current?.abort();
    setReadingImage(false);
  }, []);

  // Toutes les modifications du formulaire invalident le résultat précédent.
  const dispatch = useCallback((action: FormAction) => {
    invalidateAnalysis();
    dispatchForm(action);
  }, [invalidateAnalysis]);

  const handleTypeChange = useCallback((type: AnalyzableType | "auto") => {
    if (type === form.analysisType) return;
    cancelImageRead();
    dispatch({ type: "SET_TYPE", payload: type });
  }, [cancelImageRead, dispatch, form.analysisType]);

  const handleMainValueChange = useCallback((v: string) => dispatch({ type: "SET_MAIN_VALUE", payload: v }), [dispatch]);
  const handleSiretCompanyChange = useCallback((v: string) => dispatch({ type: "SET_SIRET_COMPANY", payload: v }), [dispatch]);
  const handleImageChange = useCallback((base64: string, fileName: string) => dispatch({ type: "SET_IMAGE", payload: { base64, fileName } }), [dispatch]);
  const handleImageClear = useCallback(() => {
    cancelImageRead();
    dispatch({ type: "CLEAR_IMAGE" });
  }, [cancelImageRead, dispatch]);

  // Liens joints à un email : certaines Escroqueries se logent dans un lien
  // (bouton, image cliquable) que le texte collé ne transporte pas toujours.
  const handleAddEmailLink = useCallback(() => {
    dispatch({ type: "SET_EMAIL_LINKS", payload: [...form.emailLinks, { id: crypto.randomUUID(), value: "" }] });
  }, [dispatch, form.emailLinks]);
  const handleEmailLinkChange = useCallback((id: string, value: string) => {
    dispatch({ type: "SET_EMAIL_LINKS", payload: form.emailLinks.map((l) => (l.id === id ? { ...l, value } : l)) });
  }, [dispatch, form.emailLinks]);
  const handleRemoveEmailLink = useCallback((id: string) => {
    dispatch({ type: "SET_EMAIL_LINKS", payload: form.emailLinks.filter((l) => l.id !== id) });
  }, [dispatch, form.emailLinks]);
  const setEnrichedField = useCallback((key: keyof EnrichedFields, value: string | boolean) => dispatch({ type: "SET_ENRICHED_FIELD", payload: { key, value } }), [dispatch]);
  const setContextField = useCallback(<K extends keyof AnalysisContextFields>(key: K, value: string) => dispatch({ type: "SET_CONTEXT_FIELD", payload: { key, value } }), [dispatch]);

  const getPrimaryValue = useCallback((): string => {
    const { analysisType, mainValue, imageFileName } = form;
    if (analysisType === "email") return getEmailInput(form).value;
    if (embedded) return mainValue.trim() || (form.imageBase64 ? "capture-ecran" : "");
    if (analysisType === "image") return imageFileName.trim() || "capture-ecran";
    return mainValue.trim();
  }, [embedded, form]);

  const buildRequestBody = useCallback((primaryValue: string): Record<string, unknown> => {
    const { analysisType, contextFields, enrichedFields, emailLinks, siretCompanyName, imageBase64 } = form;
    const body: Record<string, unknown> = { value: primaryValue };
    if (embedded && analysisType !== "email") {
      if (imageBase64) {
        body["imageBase64"] = imageBase64;
        if (!form.mainValue.trim()) body["type"] = "image";
      }
      return body;
    }
    if (isAnalyzableType(analysisType)) body["type"] = analysisType;
    const hasContext = Object.values(contextFields).some(v => typeof v === "string" && v.trim());
    if (hasContext) body["contextFields"] = contextFields;
    if (analysisType === "email" && emailLinks.length > 0) {
      const validLinks = emailLinks.map(l => l.value.trim()).filter(Boolean).map(url => /^https?:\/\//i.test(url) ? url : `https://${url}`);
      if (validLinks.length > 0) body["emailLinks"] = validLinks;
    }
    if (analysisType === "siret" && siretCompanyName.trim()) body["claimedCompanyName"] = siretCompanyName.trim();
    if ((analysisType === "image" || analysisType === "email") && imageBase64) body["imageBase64"] = imageBase64;
    const enrichedContext = buildEnrichedContext(enrichedFields);
    if (enrichedContext.trim()) body["context"] = enrichedContext;
    return body;
  }, [embedded, form]);

  const handleAnalyze = useCallback(async () => {
    const { analysisType, imageBase64 } = form;
    const primaryValue = getPrimaryValue();
    const hasEmailContent = analysisType === "email" && getEmailInput(form).hasContent;

    if (request.current || imageReader.current) return;
    setError(null);
    setFieldError(null);
    setResult(null);
    setStatus("idle");
    if (analysisType === "image" && !imageBase64) {
      setFieldError("image");
      setError("Veuillez ajouter une image.");
      return;
    }
    if (!primaryValue && !hasEmailContent) {
      if (analysisType !== "email") setFieldError("main");
      const emptyMessage = analysisType === "email"
        ? (imageAvailable ? "Ajoutez du texte, une image ou un lien à analyser." : "Ajoutez du texte ou un lien à analyser.")
        : embedded
          ? (imageAvailable ? "Collez un message ou ajoutez une capture à vérifier." : "Collez un message ou un lien à vérifier.")
          : "Veuillez remplir le champ principal.";
      setError(emptyMessage);
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setStatus("loading");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildRequestBody(primaryValue)),
        signal: controller.signal,
      });
      const rawData: unknown = await response.json().catch(() => null);
      if (request.current !== controller) return;
      if (!response.ok) {
        const message = isRecord(rawData) && typeof rawData.error === "string" && rawData.error.trim();
        throw new Error(message || `L’analyse n’a pas abouti (erreur ${response.status}). Réessayez.`);
      }
      if (!isApiSuccessResponse(rawData)) throw new Error("Réponse inattendue. Réessayez.");

      setResult(rawData.data);
      setStatus("success");
    } catch (e) {
      if (request.current !== controller) return;
      setError(e instanceof Error ? e.message : "Une erreur est survenue. Réessayez.");
      setStatus("idle");
    } finally {
      if (request.current === controller) {
        request.current = null;
      }
    }
  }, [embedded, form, getPrimaryValue, buildRequestBody, imageAvailable]);

  const handleCopyResult = useCallback(() => {
    if (!result) return;
    const verdict = result.risk === "uncertain"
      ? "Verdict : Impossible de conclure"
      : `Risque : ${result.risk}\nScore : ${result.score}/100`;
    copy(`Analyse Anti-Pépins\nType : ${result.inputType}\n${verdict}\nRecommandation : ${result.recommendation}`);
  }, [result, copy]);

  const handleFileSelect = useCallback((file: File | undefined) => {
    if (!file) return;
    cancelImageRead();
    invalidateAnalysis();
    const showImageError = (message: string) => {
      setFieldError("image");
      setError(message);
    };
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      showImageError("Format non supporté (JPEG, PNG, WEBP).");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      showImageError("Image trop volumineuse (2,5 Mo max).");
      return;
    }

    const reader = new FileReader();
    imageReader.current = reader;
    setReadingImage(true);
    function finishRead() {
      if (imageReader.current !== reader) return false;
      imageReader.current = null;
      setReadingImage(false);
      return true;
    }
    reader.onload = () => {
      if (!finishRead()) return;
      if (typeof reader.result === "string") handleImageChange(reader.result, file.name);
      else showImageError("Impossible de lire l’image.");
    };
    reader.onerror = () => {
      if (finishRead()) showImageError("Impossible de lire l’image.");
    };
    reader.readAsDataURL(file);
  }, [cancelImageRead, handleImageChange, invalidateAnalysis]);

  return (
    <div className={embedded ? "min-w-0 space-y-4" : "space-y-5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-5"}>
      {/* Sélecteur de type */}
      {!embedded && <div role="group" aria-label="Type de contenu" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {ANALYSIS_TYPES.filter((item) => imageAvailable || item.value !== "image").map((t) => {
          const isSelected = form.analysisType === t.value;
          const Icon = t.icon;
          return (
            <button key={t.value} type="button" onClick={() => handleTypeChange(t.value)}
              className={`flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-lg border px-1.5 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 sm:flex-col ${isSelected ? "border-brand-700 bg-brand-50" : "border-slate-300 bg-white hover:border-brand-600 hover:bg-slate-50"}`}
              aria-pressed={isSelected}>
              <Icon aria-hidden="true" className={`size-4 shrink-0 ${isSelected ? "text-brand-800" : "text-slate-700"}`} />
              <span className={`text-sm leading-tight ${isSelected ? "font-bold text-brand-800" : "font-medium text-slate-700"}`}>{t.label}</span>
            </button>
          );
        })}
      </div>}

      {embedded && (
        <div className="space-y-1">
          <button type="button" aria-pressed={form.analysisType === "email"}
            onClick={() => handleTypeChange(form.analysisType === "email" ? "auto" : "email")}
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold text-brand-800 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
            Analyser un e-mail
          </button>
          <p className="text-sm text-slate-700">Ajoutez l’expéditeur et le lien du message pour que le site puisse les comparer, sans les ouvrir.</p>
        </div>
      )}

      {/* Champ principal */}
      {form.analysisType !== "image" && (
        <div className="space-y-2">
          <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700">
            {form.analysisType === "email" ? "Texte de l’e-mail (facultatif si lien ou capture)" : embedded ? "Message ou lien à vérifier" : "Contenu à analyser"}
          </label>
          <TextArea id={inputId} value={form.mainValue} onChange={handleMainValueChange}
            placeholder={embedded ? "Collez ici un SMS, un e-mail ou un lien…" : form.analysisType === "url" ? "https://..." : form.analysisType === "email" ? "Copiez l'email..." : form.analysisType === "message" ? "Copiez le message..." : form.analysisType === "siret" ? "12345678901234" : "Collez un message ou un lien…"}
            rows={4} hasError={fieldError === "main"} aria-invalid={fieldError === "main" || undefined}
            aria-describedby={fieldError === "main" ? `${privacyId} ${errorId}` : privacyId} />
          <p id={privacyId} className="text-sm leading-relaxed text-slate-700">Ne collez pas de mot de passe ni de code de validation.</p>
          {form.analysisType === "email" && (
            <p className="text-sm text-slate-500">Votre email contient uniquement une image cliquable ? Laissez ce champ vide, ajoutez l’image et collez son lien ci-dessous.</p>
          )}
        </div>
      )}

      {/* Image upload : requis pour le type "image", optionnel en pièce jointe d'un email */}
      {imageAvailable && (embedded || form.analysisType === "image" || form.analysisType === "email") && (
        <div className="space-y-2">
          {!embedded && <p className="block text-sm font-semibold text-slate-700">
            {form.analysisType === "email" ? "Image jointe (optionnel)" : "Image à analyser"}
          </p>}
          <p className="text-sm leading-relaxed text-slate-700">Si l’analyse d’images est activée, le fournisseur d’IA traite votre capture. Masquez vos informations privées avant l’envoi.</p>
          {form.imageBase64 ? (
            <div className="relative rounded-xl border-2 border-slate-200 overflow-hidden">
              <img src={form.imageBase64} alt="Image à analyser" className="w-full max-h-96 object-contain bg-slate-50" />
              <button type="button" onClick={handleImageClear} className="absolute top-2 right-2 px-3 py-1.5 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700">Retirer</button>
            </div>
          ) : (
            <label className={embedded
              ? "flex min-h-12 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-dashed border-slate-400 px-3 py-2 hover:bg-brand-50 focus-within:ring-2 focus-within:ring-brand-700"
              : "flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed border-slate-200 hover:border-brand-300 hover:bg-brand-50 focus-within:ring-2 focus-within:ring-brand-600 cursor-pointer min-h-32"}>
              <Camera aria-hidden="true" className={embedded ? "size-5 shrink-0 text-brand-700" : "h-9 w-9 text-slate-600"} />
              <span className="text-base font-semibold text-slate-600">
                {embedded ? "Ajouter une capture" : form.analysisType === "email" ? "Joindre une capture d’écran (logo, formulaire...)" : "Choisir une image"}
              </span>
              <span className="text-sm text-slate-600">JPEG, PNG, WebP · 2,5 Mo max. Fonction disponible si l’analyse d’images est activée.</span>
              <input type="file" accept="image/jpeg,image/png,image/webp"
                aria-invalid={fieldError === "image" || undefined}
                aria-describedby={fieldError === "image" ? errorId : undefined}
                onChange={(e) => {
                  const input = e.currentTarget;
                  handleFileSelect(input.files?.[0]);
                  input.value = "";
                }} className="sr-only" />
            </label>
          )}
        </div>
      )}

      {/* Champs enrichis selon le type */}
      {form.analysisType === "email" && (
        <div className="space-y-4 rounded-lg border border-slate-200 p-3" role="group" aria-label="Détails de l’e-mail">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor={emailFieldsId + "-sender"} className="block text-sm font-medium text-slate-700">Expéditeur</label>
              <Input id={emailFieldsId + "-sender"} value={form.contextFields.senderName || ""} onChange={(v) => setContextField("senderName", v)} placeholder="Nom affiché" />
            </div>
            <div>
              <label htmlFor={emailFieldsId + "-address"} className="block text-sm font-medium text-slate-700">Email expéditeur</label>
              <Input id={emailFieldsId + "-address"} type="email" value={form.contextFields.senderEmail || ""} onChange={(v) => setContextField("senderEmail", v)} placeholder="expediteur@..." />
            </div>
          </div>
          <div>
            <label htmlFor={emailFieldsId + "-subject"} className="block text-sm font-medium text-slate-700">Objet</label>
            <Input id={emailFieldsId + "-subject"} value={form.contextFields.subject || ""} onChange={(v) => setContextField("subject", v)} placeholder="Objet de l'email" />
          </div>

          {/* Liens joints : un bouton "cliquez ici" ou une image cliquable ne
              transporte pas toujours son URL dans le texte collé. */}
          <div className="space-y-2">
            <p className="block text-sm font-medium text-slate-700">Liens joints (optionnel)</p>
            {form.emailLinks.map((link) => (
              <div key={link.id} className="flex items-center gap-2">
                <Input
                  value={link.value}
                  onChange={(v) => handleEmailLinkChange(link.id, v)}
                  placeholder="https://..."
                  aria-label="Lien joint à l'email"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveEmailLink(link.id)}
                  className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-red-50 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                  aria-label="Retirer ce lien"
                >
                  <XCircle aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={handleAddEmailLink}
              className="flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              <Link2 className="h-4 w-4" /> Ajouter un lien
            </button>
          </div>
        </div>
      )}

      {form.analysisType === "siret" && (
        <div>
          <label htmlFor="company-name" className="block text-sm font-medium text-slate-700">Nom de l&apos;entreprise</label>
          <Input id="company-name" value={form.siretCompanyName} onChange={handleSiretCompanyChange} placeholder="Nom indiqué par votre interlocuteur" />
        </div>
      )}

      {/* Panel enrichi */}
      {!embedded && <details className="group rounded-xl border border-slate-200 bg-slate-50">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-3 font-semibold text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 sm:px-4">
          <div className="flex items-center gap-3">
            <Target className="size-5 shrink-0 text-brand-700" aria-hidden="true" />
            <span>Ajouter du contexte <span className="font-normal text-slate-700">(facultatif)</span></span>
          </div>
          <ChevronDown aria-hidden="true" className="h-5 w-5 text-brand-700 motion-safe:transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t border-slate-200 bg-white p-3 sm:p-4">
          <div>
            <label htmlFor="analysis-claimed-identity" className="block text-sm font-medium text-slate-700">L&apos;expéditeur prétend être</label>
            <Select id="analysis-claimed-identity" value={form.enrichedFields.claimedIdentity || ""} onChange={(v) => setEnrichedField("claimedIdentity", v)} options={CLAIMED_IDENTITY_OPTIONS} />
          </div>
          <div>
            <label htmlFor="analysis-requested-action" className="block text-sm font-medium text-slate-700">Action demandée</label>
            <Select id="analysis-requested-action" value={form.enrichedFields.actionRequested || ""} onChange={(v) => setEnrichedField("actionRequested", v)} options={ACTION_REQUESTED_OPTIONS} />
          </div>
          <div>
            <label htmlFor="analysis-urgency" className="block text-sm font-medium text-slate-700">Urgence mentionnée</label>
            <Select id="analysis-urgency" value={form.enrichedFields.urgencyLevel || ""} onChange={(v) => setEnrichedField("urgencyLevel", v)} options={URGENCY_OPTIONS} />
          </div>
          <div>
            <label htmlFor="analysis-received" className="block text-sm font-medium text-slate-700">Comment reçu</label>
            <Select id="analysis-received" value={form.enrichedFields.howReceived || ""} onChange={(v) => setEnrichedField("howReceived", v)} options={HOW_RECEIVED_OPTIONS} />
          </div>
        </div>
      </details>}


      {/* Erreur */}
      {error && (
        <div id={errorId} role="alert" className="flex items-start gap-4 p-5 bg-red-50 border-2 border-red-300 rounded-2xl">
          <XCircle aria-hidden="true" className="h-7 w-7 text-red-700 shrink-0" />
          <div>
            <p className="font-bold text-red-900">Erreur</p>
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Bouton */}
      <div className="flex min-w-0 items-start">
        <Button onClick={handleAnalyze} variant="primary" size="lg" isLoading={status === "loading"} disabled={status === "loading" || readingImage} className="min-h-12 w-full px-5 text-base font-semibold sm:w-auto sm:min-w-56">
          {status === "loading" ? <span className="flex items-center gap-3"><RefreshCw className="size-5 motion-safe:animate-spin" aria-hidden="true" /> Analyse en cours...</span> : <span className="flex items-center gap-3"><Search className="size-5" aria-hidden="true" /> {embedded ? "Vérifier" : "Analyser maintenant"}</span>}
        </Button>
      </div>

      {/* Résultat */}
      {status === "success" && result && (
        <div ref={resultRef} tabIndex={-1} role="region" aria-label="Résultat de l’analyse" className="scroll-mt-24 border-t border-slate-200 pt-6">
          <AnalysisResultCard result={result} onCopy={handleCopyResult} copied={copied} />
          {result.risk === "uncertain" && (form.analysisType === "auto" || form.analysisType === "email") && (!form.contextFields.senderEmail?.trim() || !form.emailLinks.some(link => link.value.trim())) && (
            <p className="text-sm text-slate-700">C’est un e-mail ? Ajoutez son adresse d’envoi et le lien du message en mode Email. Un texte seul peut masquer les indices, et ce verdict ne veut pas dire que le contenu est sûr.</p>
          )}
          {copied && <p className="text-center text-emerald-700 font-semibold mt-2">Résultat copié !</p>}
          <p className="my-4 text-slate-700">
            <Link href="/deja-clique" prefetch={false} className="font-semibold text-brand-700 underline underline-offset-2">
              Vous avez déjà cliqué, payé ou communiqué un code ?
            </Link>
          </p>
          {!embedded && <AnalyzeShareActions risk={result.risk} />}
        </div>
      )}
    </div>
  );
}
