"use client";

// Partie interactive de /analyze — état du formulaire, appel API, résultat.
// Isolée du reste de la page (sections SEO statiques dans sections.tsx) pour
// que le JS expédié au client se limite à ce qui a réellement besoin
// d'hydratation : les sections marketing/SEO restent des Server Components.

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  Building2, Camera, ChevronDown, Link2, Mail, MessageSquare,
  RefreshCw, Search, Target, XCircle,
} from "lucide-react";
import { Button, TextArea, Select, Input } from "@/components/ui";
import { CloudflareTurnstile } from "@/components/CloudflareTurnstile";
import { AnalysisResultCard } from "@/components/ds/AnalysisResultCard";
import { AnalyzeShareActions } from "@/components/social-share";
import type { AnalysisResult, AnalyzableType, AnalysisContextFields } from "@/lib/analyzer";
import { getEmailInput } from "./email-input";

// ─── Types ────────────────────────────────────────────────────────────────────

type AnalysisStatus = "idle" | "loading" | "success" | "error";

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
interface ApiErrorResponse { readonly success: false; readonly error?: string; }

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
    case "SET_TYPE": return { ...FORM_INITIAL_STATE, analysisType: action.payload };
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
const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024;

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

export function AnalyzeForm(): React.JSX.Element {
  const [form, dispatch] = useReducer(formReducer, FORM_INITIAL_STATE);
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [result, setResult] = useState<ExtendedResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileWidgetKey, setTurnstileWidgetKey] = useState(0);
  const { copied, copy } = useClipboard();
  const resultRef = useRef<HTMLDivElement>(null);

  // Scroll vers résultat
  useEffect(() => {
    if (status !== "success" || !resultRef.current) return;
    const timer = setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    return () => clearTimeout(timer);
  }, [status]);

  // Handlers
  const handleTypeChange = useCallback((type: AnalyzableType | "auto") => {
    dispatch({ type: "SET_TYPE", payload: type });
    setError(null); setResult(null); setStatus("idle");
  }, []);

  const handleMainValueChange = useCallback((v: string) => dispatch({ type: "SET_MAIN_VALUE", payload: v }), []);
  const handleSiretCompanyChange = useCallback((v: string) => dispatch({ type: "SET_SIRET_COMPANY", payload: v }), []);
  const handleImageChange = useCallback((base64: string, fileName: string) => dispatch({ type: "SET_IMAGE", payload: { base64, fileName } }), []);
  const handleImageClear = useCallback(() => dispatch({ type: "CLEAR_IMAGE" }), []);

  // Liens joints à un email : certaines Escroqueries se logent dans un lien
  // (bouton, image cliquable) que le texte collé ne transporte pas toujours.
  const handleAddEmailLink = useCallback(() => {
    dispatch({ type: "SET_EMAIL_LINKS", payload: [...form.emailLinks, { id: crypto.randomUUID(), value: "" }] });
  }, [form.emailLinks]);
  const handleEmailLinkChange = useCallback((id: string, value: string) => {
    dispatch({ type: "SET_EMAIL_LINKS", payload: form.emailLinks.map((l) => (l.id === id ? { ...l, value } : l)) });
  }, [form.emailLinks]);
  const handleRemoveEmailLink = useCallback((id: string) => {
    dispatch({ type: "SET_EMAIL_LINKS", payload: form.emailLinks.filter((l) => l.id !== id) });
  }, [form.emailLinks]);
  const setEnrichedField = useCallback((key: keyof EnrichedFields, value: string | boolean) => dispatch({ type: "SET_ENRICHED_FIELD", payload: { key, value } }), []);
  const setContextField = useCallback(<K extends keyof AnalysisContextFields>(key: K, value: string) => dispatch({ type: "SET_CONTEXT_FIELD", payload: { key, value } }), []);

  const resetTurnstile = useCallback(() => { setTurnstileToken(""); setTurnstileWidgetKey(k => k + 1); }, []);

  const getPrimaryValue = useCallback((): string => {
    const { analysisType, mainValue, imageFileName } = form;
    if (analysisType === "email") return getEmailInput(form).value;
    if (analysisType === "image") return imageFileName.trim() || "capture-ecran";
    return mainValue.trim();
  }, [form]);

  const buildRequestBody = useCallback((primaryValue: string): Record<string, unknown> => {
    const { analysisType, contextFields, enrichedFields, emailLinks, siretCompanyName, imageBase64 } = form;
    const body: Record<string, unknown> = { value: primaryValue };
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
    body["turnstileToken"] = turnstileToken;
    return body;
  }, [form, turnstileToken]);

  const handleAnalyze = useCallback(async () => {
    const { analysisType, imageBase64 } = form;
    const primaryValue = getPrimaryValue();
    const hasEmailContent = analysisType === "email" && getEmailInput(form).hasContent;

    if (analysisType === "image" && !imageBase64) { setError("Veuillez ajouter une image"); return; }
    if (!primaryValue && !hasEmailContent) { setError(analysisType === "email" ? "Ajoutez du texte, une image ou un lien à analyser." : "Veuillez remplir le champ principal"); return; }
    if (!turnstileToken) { setError("Veuillez valider le captcha"); return; }

    setStatus("loading"); setError(null); setResult(null);

    try {
      const requestBody = buildRequestBody(primaryValue);
      const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(requestBody) });
      const rawData: unknown = await response.json().catch(() => null);

      if (!response.ok) throw new Error(rawData as ApiErrorResponse ? (rawData as ApiErrorResponse).error || `Erreur ${response.status}` : `Erreur ${response.status}`);
      if (!isApiSuccessResponse(rawData)) throw new Error("Réponse inattendue");

      setResult(rawData.data); setStatus("success");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue");
      setStatus("error");
    } finally {
      resetTurnstile();
    }
  }, [form, getPrimaryValue, buildRequestBody, resetTurnstile, turnstileToken]);

  const handleCopyResult = useCallback(() => {
    if (!result) return;
    copy(`Analyse Anti-Pépins\nType : ${result.inputType}\nRisque : ${result.risk}\nScore : ${result.score}/100\nRecommandation : ${result.recommendation}`);
  }, [result, copy]);

  const isError = status === "error";

  const handleFileSelect = useCallback((file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) { setError("Format non supporté (JPEG, PNG, WEBP)"); return; }
    if (file.size > MAX_IMAGE_SIZE_BYTES) { setError("Image trop volumineuse (8 Mo max)"); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") handleImageChange(reader.result, file.name); };
    reader.onerror = () => setError("Impossible de lire l'image");
    reader.readAsDataURL(file);
  }, [handleImageChange]);

  return (
    <div className="p-6 space-y-6">
      {/* Sélecteur de type */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {ANALYSIS_TYPES.map((t) => {
          const isSelected = form.analysisType === t.value;
          const Icon = t.icon;
          return (
            <button key={t.value} type="button" onClick={() => handleTypeChange(t.value)}
              className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border-2 transition-colors ${isSelected ? "border-brand-500 bg-brand-50" : "border-slate-200 bg-white hover:border-brand-300"}`}
              aria-pressed={isSelected}>
              <Icon className={`h-5 w-5 ${isSelected ? "text-brand-600" : "text-slate-400"}`} />
              <span className={`text-xs font-medium ${isSelected ? "text-brand-700" : "text-slate-600"}`}>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Champ principal */}
      {form.analysisType !== "image" && (
        <div className="space-y-2">
          <label htmlFor="main-input" className="block text-sm font-semibold text-slate-700">
            {form.analysisType === "email" ? "Texte de l’email (facultatif si image ou lien joint)" : "Contenu à analyser"}
          </label>
          <TextArea id="main-input" value={form.mainValue} onChange={handleMainValueChange}
            placeholder={form.analysisType === "url" ? "https://..." : form.analysisType === "email" ? "Copiez l'email..." : form.analysisType === "message" ? "Copiez le message..." : form.analysisType === "siret" ? "12345678901234" : "Collez le contenu..."}
            rows={5} hasError={isError} />
          {form.analysisType === "email" && (
            <p className="text-sm text-slate-500">Votre email contient uniquement une image cliquable ? Laissez ce champ vide, ajoutez l’image et collez son lien ci-dessous.</p>
          )}
        </div>
      )}

      {/* Image upload : requis pour le type "image", optionnel en pièce jointe d'un email */}
      {(form.analysisType === "image" || form.analysisType === "email") && (
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">
            {form.analysisType === "email" ? "Image jointe (optionnel)" : "Image à analyser"}
          </label>
          {form.imageBase64 ? (
            <div className="relative rounded-xl border-2 border-slate-200 overflow-hidden">
              <img src={form.imageBase64} alt="Image à analyser" className="w-full max-h-96 object-contain bg-slate-50" />
              <button type="button" onClick={handleImageClear} className="absolute top-2 right-2 px-3 py-1.5 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700">Retirer</button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed border-slate-200 hover:border-brand-300 hover:bg-brand-50 cursor-pointer min-h-40">
              <Camera className="h-9 w-9 text-slate-400" />
              <span className="text-base font-semibold text-slate-600">
                {form.analysisType === "email" ? "Joindre une capture d'écran (logo, formulaire...)" : "Choisir une image"}
              </span>
              <span className="text-sm text-slate-400">JPEG, PNG, WEBP — 8 Mo max</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => handleFileSelect(e.target.files?.[0])} className="sr-only" />
            </label>
          )}
        </div>
      )}

      {/* Champs enrichis selon le type */}
      {form.analysisType === "email" && (
        <>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="email-sender" className="block text-sm font-medium text-slate-700">Expéditeur</label>
              <Input id="email-sender" value={form.contextFields.senderName || ""} onChange={(v) => setContextField("senderName", v)} placeholder="Nom affiché" />
            </div>
            <div>
              <label htmlFor="email-address" className="block text-sm font-medium text-slate-700">Email expéditeur</label>
              <Input id="email-address" type="email" value={form.contextFields.senderEmail || ""} onChange={(v) => setContextField("senderEmail", v)} placeholder="expediteur@..." />
            </div>
          </div>
          <div>
            <label htmlFor="email-subject" className="block text-sm font-medium text-slate-700">Objet</label>
            <Input id="email-subject" value={form.contextFields.subject || ""} onChange={(v) => setContextField("subject", v)} placeholder="Objet de l'email" />
          </div>

          {/* Liens joints : un bouton "cliquez ici" ou une image cliquable ne
              transporte pas toujours son URL dans le texte collé. */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Liens joints (optionnel)</label>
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
                  className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Retirer ce lien"
                >
                  <XCircle className="h-5 w-5" />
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
        </>
      )}

      {form.analysisType === "siret" && (
        <div>
          <label htmlFor="company-name" className="block text-sm font-medium text-slate-700">Nom de l&apos;entreprise</label>
          <Input id="company-name" value={form.siretCompanyName} onChange={handleSiretCompanyChange} placeholder="Nom indiqué par votre interlocuteur" />
        </div>
      )}

      {/* Panel enrichi */}
      <details className="group border-2 border-brand-200 rounded-2xl overflow-hidden">
        <summary className="flex items-center justify-between gap-4 bg-brand-50 px-5 py-4 cursor-pointer font-semibold text-brand-900">
          <div className="flex items-center gap-3">
            <Target className="h-5 w-5 text-brand-600" />
            <span>Améliorer la précision (optionnel)</span>
          </div>
          <ChevronDown className="h-5 w-5 text-brand-600 transition-transform group-open:rotate-180" />
        </summary>
        <div className="p-5 bg-white space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">L&apos;expéditeur prétend être</label>
            <Select value={form.enrichedFields.claimedIdentity || ""} onChange={(v) => setEnrichedField("claimedIdentity", v)} options={CLAIMED_IDENTITY_OPTIONS} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Action demandée</label>
            <Select value={form.enrichedFields.actionRequested || ""} onChange={(v) => setEnrichedField("actionRequested", v)} options={ACTION_REQUESTED_OPTIONS} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Urgence mentionnée</label>
            <Select value={form.enrichedFields.urgencyLevel || ""} onChange={(v) => setEnrichedField("urgencyLevel", v)} options={URGENCY_OPTIONS} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Comment reçu</label>
            <Select value={form.enrichedFields.howReceived || ""} onChange={(v) => setEnrichedField("howReceived", v)} options={HOW_RECEIVED_OPTIONS} />
          </div>
        </div>
      </details>

      {/* Turnstile */}
      <div className="flex justify-center">
        <CloudflareTurnstile key={turnstileWidgetKey} onSuccess={(token) => setTurnstileToken(token)} onExpire={() => setTurnstileToken("")} />
      </div>

      {/* Erreur */}
      {isError && (
        <div role="alert" className="flex items-start gap-4 p-5 bg-red-50 border-2 border-red-300 rounded-2xl">
          <XCircle className="h-7 w-7 text-red-600 shrink-0" />
          <div>
            <p className="font-bold text-red-900">Erreur</p>
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Bouton */}
      <div className="flex justify-center">
        <Button onClick={handleAnalyze} variant="primary" size="lg" isLoading={status === "loading"} disabled={status === "loading"} className="px-8 py-4 text-lg">
          {status === "loading" ? <span className="flex items-center gap-3"><RefreshCw className="h-5 w-5 animate-spin" /> Analyse en cours...</span> : <span className="flex items-center gap-3"><Search className="h-5 w-5" /> Analyser maintenant</span>}
        </Button>
      </div>

      {/* Résultat */}
      {status === "success" && result && (
        <div ref={resultRef} className="pt-6 border-t border-slate-200">
          <AnalysisResultCard result={result} onCopy={handleCopyResult} copied={copied} />
          {copied && <p className="text-center text-emerald-700 font-semibold mt-2">Résultat copié !</p>}
          <AnalyzeShareActions risk={result.risk} />
        </div>
      )}
    </div>
  );
}
