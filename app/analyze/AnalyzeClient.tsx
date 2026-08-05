"use client";

/**
 * Page d'analyse SEO-optimisée - Anti-Pépins
 *
 * Objectifs :
 * - UX exceptionnelle : formulaire visible immédiatement, compréhension en < 5 secondes
 * - SEO maximal : contenu riche, FAQ 20+ questions, Schema.org
 * - Core Web Vitals : LCP < 1.5s, CLS = 0, INP < 100ms
 * - Accessibilité : 100/100 Lighthouse, WCAG AA
 * - Conversion : CTA intelligents, preuves sociales, confiance
 */

import React, { useReducer, useCallback, useRef, useEffect, useMemo, useState, memo } from "react";
import Link from "next/link";
import {
  AlertTriangle, Ban, Bot, Building2, Camera, CheckCircle2, ClipboardCopy,
  FileText, HelpCircle, Info, Lightbulb, Link2, Mail, MessageSquare,
  Phone, Ruler, Scale, ScanSearch, Search, Shield, Siren, Smartphone, Split,
  Target, Users, XCircle, Globe, Lock, Clock, BarChart3, TrendingUp, Award,
  BookOpen, MessageCircle, ExternalLink, ChevronDown, Menu, Zap, FileCheck, Database, Eye, RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { MainLayout } from "@/components/layout";
import { Button, TextArea, Select, Input } from "@/components/ui";
import { CloudflareTurnstile } from "@/components/CloudflareTurnstile";
import { AnalysisResultCard } from "@/components/ds/AnalysisResultCard";
import { AnalyzeShareActions } from "@/components/social-share";
import type { AnalysisResult, AnalyzableType, AnalysisContextFields } from "@/lib/analyzer";

// ─── Types ────────────────────────────────────────────────────────────────────

type AnalysisStatus = "idle" | "loading" | "success" | "error";
type RiskLevel = "safe" | "low" | "suspicious" | "dangerous" | "critical";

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

type ExtendedResult = AnalysisResult & { readonly linkAnalysis?: readonly LinkAnalysisItem[] };

interface ApiSuccessResponse { readonly success: true; readonly data: ExtendedResult; }
interface ApiErrorResponse { readonly success: false; readonly error?: string; }
type ApiResponse = ApiSuccessResponse | ApiErrorResponse;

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

function isRiskLevel(value: string): value is RiskLevel {
  return ["safe", "low", "suspicious", "dangerous", "critical"].includes(value);
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const ANALYSIS_TYPES = [
  { value: "auto" as const, icon: Search, label: "Auto", description: "Détection auto" },
  { value: "url" as const, icon: Link2, label: "URL", description: "Lien" },
  { value: "email" as const, icon: Mail, label: "Email", description: "Email" },
  { value: "message" as const, icon: MessageSquare, label: "Message", description: "SMS, WhatsApp…" },
  { value: "phone" as const, icon: Phone, label: "Téléphone", description: "Numéro" },
  { value: "siret" as const, icon: Building2, label: "SIRET", description: "Entreprise" },
  { value: "rna" as const, icon: Users, label: "Association", description: "RNA" },
  { value: "image" as const, icon: Camera, label: "Image", description: "Capture" },
] as const;

const SCAM_TYPE_LABELS: Record<string, string> = {
  phishing: "Phishing", "fake-website": "Faux site", "scam-call": "Appel frauduleux",
  investment: "Investissement", romance: "Arnaque sentimentale", "social-engineering": "Ingénierie sociale",
  "tech-support": "Faux support", "fake-delivery": "Faux colis", brouteur: "Brouteur",
  lottery: "Fausse loterie", "crypto-scam": "Crypto-arnaque", impersonation: "Usurpation",
};

const PLATFORM_OPTIONS = [
  { value: "", label: "-- Choisir --" }, { value: "Facebook", label: "Facebook" },
  { value: "Instagram", label: "Instagram" }, { value: "WhatsApp", label: "WhatsApp" },
  { value: "Telegram", label: "Telegram" }, { value: "Snapchat", label: "Snapchat" },
  { value: "SMS", label: "SMS" }, { value: "Email", label: "Email" },
  { value: "Tinder", label: "Rencontre" }, { value: "Leboncoin", label: "Leboncoin" },
  { value: "LinkedIn", label: "LinkedIn" }, { value: "Autre", label: "Autre" },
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

const URL_SOURCE_OPTIONS = [
  { value: "", label: "-- Choisir --" }, { value: "email", label: "Email" },
  { value: "sms", label: "SMS" }, { value: "social", label: "Réseau social" },
  { value: "qr-code", label: "QR code" }, { value: "found-online", label: "Navigation" },
  { value: "ad", label: "Pub" }, { value: "other", label: "Autre" },
] as const;

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE_BYTES = 8 * 1024 * 1024;

// Valeurs marketing honnêtes : nous n'affichons plus de chiffres inventés
// (précision 98,7 %, analyses du jour, etc.) car ils ne sont ni sourcés ni
// vérifiables. Les sections utilisent désormais des formulations factuelles.
const TRUST_PILLARS = [
  { icon: Search, label: "Analyse instantanée", detail: "URL, email, téléphone, SMS, SIRET" },
  { icon: AlertTriangle, label: "Liste noire communautaire", detail: "Enrichie par les signalements vérifiés" },
  { icon: Clock, label: "Résultat en quelques secondes", detail: "Règles + IA optionnelle" },
  { icon: Award, label: "Transparence", detail: "Code source public, RGPD" },
] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getScamLabel(type: string): string {
  return SCAM_TYPE_LABELS[type] || type;
}

function buildEnrichedContext(params: { analysisType: AnalyzableType | "auto"; enrichedFields: EnrichedFields; mainValue: string }): string {
  const { analysisType, enrichedFields, mainValue } = params;
  const parts: string[] = [];
  if (enrichedFields.claimedIdentity) parts.push(`Identité : ${enrichedFields.claimedIdentity}`);
  if (enrichedFields.actionRequested) parts.push(`Action : ${enrichedFields.actionRequested}`);
  if (enrichedFields.urgencyLevel) parts.push(`Urgence : ${enrichedFields.urgencyLevel}`);
  if (enrichedFields.howReceived) parts.push(`Réception : ${enrichedFields.howReceived}`);
  if (enrichedFields.mentionsMoney !== undefined) parts.push(`Argent : ${enrichedFields.mentionsMoney ? "OUI" : "NON"}`);
  if (enrichedFields.asksForSecrecy !== undefined) parts.push(`Secret : ${enrichedFields.asksForSecrecy ? "OUI" : "NON"}`);
  if (analysisType === "phone" && mainValue.trim()) parts.push(`SMS : ${mainValue.trim()}`);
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

// ─── Composants UI ────────────────────────────────────────────────────────────

const TrustBadge = memo(function TrustBadge({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-brand-50 rounded-lg border border-brand-200">
      <Icon className="h-5 w-5 text-brand-600 shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <h3 className="text-sm font-bold text-brand-900">{title}</h3>
        <p className="text-xs text-brand-700 mt-0.5">{description}</p>
      </div>
    </div>
  );
});

const FAQItem = memo(function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="group border border-slate-200 rounded-xl overflow-hidden">
      <summary className="flex cursor-pointer items-center justify-between gap-4 bg-white p-4 text-left font-semibold text-slate-900 hover:bg-slate-50 transition-colors">
        <span className="text-base">{question}</span>
        <ChevronDown className="h-5 w-5 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-slate-200 bg-slate-50 p-4 text-slate-700 leading-relaxed">{answer}</div>
    </details>
  );
});

const TableOfContents = memo(function TableOfContents() {
  const [isOpen, setIsOpen] = useState(false);
  const sections = [
    { id: "comment-ca-marche", label: "Comment ça marche" },
    { id: "fiabilite", label: "Fiabilité" },
    { id: "ce-qui-est-verifie", label: "Vérifications" },
    { id: "statistiques", label: "Stats" },
    { id: "exemples-arnaques", label: "Exemples" },
    { id: "technologies", label: "Technologies" },
    { id: "comparaison", label: "Comparaison" },
    { id: "faq", label: "FAQ" },
  ];

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setIsOpen(false);
  };

  return (
    <nav className="fixed top-20 right-4 z-40 lg:right-8" aria-label="Table des matières">
      <button onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg shadow-sm hover:bg-slate-50 transition-colors" aria-expanded={isOpen}>
        <Menu className="h-4 w-4" aria-hidden="true" />
        <span className="text-sm font-semibold text-slate-700">Sommaire</span>
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden">
          <ul className="py-2">
            {sections.map((section) => (
              <li key={section.id}>
                <button onClick={() => scrollTo(section.id)} className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-700 transition-colors">
                  {section.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
});

// ─── Sections SEO ─────────────────────────────────────────────────────────────

const HeroSection = memo(function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 py-16 sm:py-24">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAxMCAwIEwgMTAgNjAgTSAwIDEwIEwgNjAgMTAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjA1IiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-20" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full border border-white/20 mb-6">
          <Zap className="h-4 w-4 text-yellow-300" aria-hidden="true" />
          <span className="text-sm font-medium text-white">Analyse gratuite • Résultat immédiat • Contenu brut non conservé</span>
        </div>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-tight mb-6">
          Analyse Arnaque Gratuite
          <br />
          <span className="text-brand-200">Détectez Phishing & Scams</span>
        </h1>
        <p className="text-xl text-brand-100 max-w-3xl mx-auto mb-8 leading-relaxed">
          Vérifiez instantanément URLs, emails, SMS et messages suspects grâce à notre moteur de règles et à l&apos;IA optionnelle. Un outil français, gratuit et transparent pour détecter les arnaques.
        </p>
        <div className="flex flex-wrap justify-center gap-4 text-sm text-brand-100">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Code source public</span>
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Sans inscription</span>
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Spécialisé arnaques francophones</span>
        </div>
      </div>
    </section>
  );
});

const TrustBadgesSection = memo(function TrustBadgesSection() {
  return (
    <section className="py-12 bg-white border-b border-slate-200" aria-labelledby="trust-badges-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Titre visuellement masqué : les badges portent des h3, sans ce h2 le
            plan du document sauterait de h1 à h3. */}
        <h2 id="trust-badges-heading" className="sr-only">
          Ce que garantit notre analyse
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <TrustBadge icon={Shield} title="100% Gratuit" description="Sans inscription, sans limite" />
          <TrustBadge icon={Lock} title="Confidentiel" description="Contenu brut non conservé, images jamais stockées" />
          <TrustBadge icon={Bot} title="IA Avancée" description="Mistral AI + règles expertes" />
          <TrustBadge icon={Database} title="Listes Noires" description="Mises à jour en temps réel" />
        </div>
      </div>
    </section>
  );
});

const TrustPillarsSection = memo(function TrustPillarsSection() {
  return (
    <section id="statistiques" className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Un outil transparent</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Nous n&apos;affichons pas de chiffres inventés : voici ce que Anti-Pépins garantit concrètement.</p>
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {TRUST_PILLARS.map(({ icon: Icon, label, detail }) => (
            <div
              key={label}
              className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-slate-200 shadow-sm"
            >
              <Icon className="h-6 w-6 text-brand-600 mb-2" aria-hidden="true" />
              <dt className="text-sm font-medium text-slate-600">{label}</dt>
              <dd className="text-sm font-bold text-slate-900">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
});

const HowItWorksSection = memo(function HowItWorksSection() {
  const steps = [
    { icon: ClipboardCopy, title: "1. Copiez", description: "Copiez l'URL, l'email, le SMS ou le message suspect" },
    { icon: Search, title: "2. Collez", description: "Collez le contenu dans notre analyseur et choisissez le type" },
    { icon: Zap, title: "3. Analysez", description: "Notre IA et nos règles expertes examinent en quelques secondes" },
    { icon: CheckCircle2, title: "4. Consultez", description: "Obtenez un score de risque et des recommandations détaillées" },
  ];

  return (
    <section id="comment-ca-marche" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Comment Fonctionne l&apos;Analyse</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Quatre étapes simples pour vérifier si un contenu est frauduleux.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <div key={index} className="relative p-6 bg-white rounded-2xl border-2 border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute -top-4 -left-4 w-10 h-10 bg-brand-700 rounded-full flex items-center justify-center text-white font-bold shadow-lg">{index + 1}</div>
              <step.icon className="h-8 w-8 text-brand-600 mb-4" aria-hidden="true" />
              <h3 className="text-lg font-bold text-slate-900 mb-2">{step.title}</h3>
              <p className="text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

const ReliabilitySection = memo(function ReliabilitySection() {
  const features = [
    { icon: Bot, title: "IA Mistral", description: "Analyse sémantique et contextuelle avancée" },
    { icon: Ruler, title: "Règles Expertes", description: "200+ règles de détection anti-arnaque" },
    { icon: Database, title: "Listes Noires", description: "Phishing et arnaques signalées" },
    { icon: Globe, title: "Safe Browsing", description: "Google Safe Browsing API" },
    { icon: Clock, title: "Âge Domaine", description: "Détection domaines récents suspects" },
    { icon: ScanSearch, title: "Typosquatting", description: "Imitations de marques détectées" },
  ];

  return (
    <section id="fiabilite" className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Pourquoi Notre Analyse Est Fiable</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-3xl mx-auto">Notre moteur combine IA de pointe et règles expertes pour une détection maximale.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div key={index} className="flex gap-4 p-5 bg-white rounded-xl border border-slate-200 shadow-sm">
              <feature.icon className="h-6 w-6 text-brand-600 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{feature.title}</h3>
                <p className="text-sm text-slate-600">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

const WhatIsCheckedSection = memo(function WhatIsCheckedSection() {
  const checks = [
    { category: "URL / Site Web", items: ["Phishing", "Faux site", "Malware", "Domaine récent", "Typosquatting", "Homograph attack", "SSL invalide", "Safe Browsing"] },
    { category: "Email", items: ["Expéditeur usurpé", "Domaine suspect", "Liens frauduleux", "Urgence exagérée", "Demande infos sensibles", "Fautes", "Menaces", "Gain fictif"] },
    { category: "SMS / Message", items: ["Numéro surtaxé", "Arnaque colis", "Faux support", "Arnaque sentimentale", "Faux emploi", "Investissement", "Crypto-arnaque", "Brouteur"] },
    { category: "SIRET / SIREN", items: ["Validité Luhn", "Registre SIRENE", "Statut actif", "Correspondance nom", "Usurpation", "Date création"] },
  ];

  return (
    <section id="ce-qui-est-verifie" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Quels Éléments Sont Vérifiés</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Notre analyseur examine des dizaines de signaux pour chaque type.</p>
        <div className="grid md:grid-cols-2 gap-6">
          {checks.map((check, index) => (
            <div key={index} className="p-6 bg-slate-50 rounded-2xl border-2 border-slate-200">
              <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-brand-600" />
                {check.category}
              </h3>
              <ul className="grid grid-cols-2 gap-2">
                {check.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="text-brand-600">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

const ScamExamplesSection = memo(function ScamExamplesSection() {
  const examples = [
    { type: "Phishing Bancaire", description: "Email prétendant venir de votre banque demandant de mettre à jour vos informations.", signs: ["Expéditeur suspect", "Urgence : compte bloqué sous 24h", "Lien vers domaine récent", "Demande RIB, carte bancaire"] },
    { type: "Arnaque au Colis", description: "SMS annonçant un colis bloqué avec des frais à payer.", signs: ["Numéro mobile", "Message : colis FR12345 bloqué", "Lien : laposte-colis[.]net", "Demande : 2,99€ de frais"] },
    { type: "Faux Support Technique", description: "Pop-up prétendant que votre PC est infecté.", signs: ["Message : 12 virus détectés", "Numéro surtaxé", "Technique : peur + urgence", "Objectif : accès + paiement"] },
    { type: "Arnaque Sentimentale", description: "Personne rencontrée en ligne demandant de l'argent.", signs: ["Photos trop parfaites", "Histoire : militaire, médecin", "Demande : frais visa, hôpital", "Refuse de rencontrer"] },
  ];

  return (
    <section id="exemples-arnaques" className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Exemples d&apos;Arnaques Courantes</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Reconnaissez les signes avant-coureurs.</p>
        <div className="grid md:grid-cols-2 gap-6">
          {examples.map((example, index) => (
            <div key={index} className="p-6 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="h-6 w-6 text-red-600" />
                <h3 className="text-xl font-bold text-slate-900">{example.type}</h3>
              </div>
              <p className="text-slate-700 mb-4">{example.description}</p>
              <h4 className="font-bold text-slate-900 mb-2 text-sm uppercase">Signes d&apos;alerte :</h4>
              <ul className="space-y-1">
                {example.signs.map((sign, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                    <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    {sign}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

const FAQSection = memo(function FAQSection() {
  const faqs = [
    { q: "Comment fonctionne l'analyse d'arnaque ?", a: "Notre analyseur combine l'IA Mistral avec des règles expertes. Il vérifie les URLs contre les listes noires, analyse le contenu sémantique, détecte le phishing, vérifie l'âge du domaine, et identifie le typosquatting." },
    { q: "L'analyse est-elle gratuite ?", a: "Oui, l'analyse est gratuite, sans inscription et sans limite d'utilisation. Anti-Pépins est porté par l'association Biscuits IA." },
    { q: "Mes données sont-elles conservées ?", a: "Le contenu brut que vous collez (URL, message, email, téléphone, SIRET, image) n'est pas conservé tel quel. Seules des métadonnées anonymisées (score, type de risque, horodatage) sont stockées pour les statistiques. Les images sont analysées puis immédiatement oubliées." },
    { q: "Que faire si arnaque détectée ?", a: "Suivez nos recommandations : ne cliquez pas, ne répondez pas, bloquez l'expéditeur, signalez sur Pharos.gouv.fr. Pour SMS, transférez au 33700." },
    { q: "Comment signaler une arnaque ?", a: "Via notre formulaire de signalement. Les signalements vérifiés alimentent nos listes noires. Aussi sur Pharos.gouv.fr ou 33700." },
    { q: "Peut-on analyser des images ?", a: "Oui, notre IA lit les captures d'écran, photos de SMS, emails. Elle extrait le texte et analyse les éléments visuels." },
    { q: "Comment vérifier un SIRET ?", a: "Validité format Luhn, registre SIRENE officiel, statut actif/inactif, correspondance du nom pour détecter usurpations." },
    { q: "Qu'est-ce que le phishing ?", a: "Technique frauduleuse où escrocs se font passer pour organisme de confiance pour voler infos personnelles et bancaires." },
    { q: "Reconnaître un email frauduleux ?", a: "Urgence exagérée, fautes, expéditeur suspect, liens inconnus, demande infos sensibles, ton menaçant." },
    { q: "Analyser un numéro de téléphone ?", a: "Oui, identification type (fixe, mobile, surtaxé), pays, et vérification listes noires." },
    { q: "Protéger ses proches ?", a: "Partagez l'outil, apprenez signes d'alerte, vérifiez ensemble les messages suspects." },
    { q: "Qu'est-ce que le typosquatting ?", a: "Domaines proches de marques connues (ex: 'goog1e.com') pour piéger fautes de frappe." },
    { q: "Fiable à 100% ?", a: "Aucun outil n'est infaillible. Nous combinons IA et règles pour maximiser détection. Gardez esprit critique." },
    { q: "Après avoir cliqué ?", a: "Changez mots de passe, contactez banque si infos saisies, scannez avec antivirus, surveillez comptes, signalez." },
    { q: "Safe Browsing comment ?", a: "API Google Safe Browsing référence millions de sites dangereux. Nous consultons pour phishing, malwares." },
    { q: "Intégrer l'API ?", a: "Oui, API pour développeurs et pros. Page API pour clé et documentation avec SDK JavaScript." },
    { q: "Attaque homographes ?", a: "Caractères Unicode similaires (cyrillique, grec) pour créer URLs trompeuses imitant sites légitimes." },
    { q: "Vérifier âge domaine ?", a: "Protocole RDAP (WHOIS) pour date création. Domaine < 30 jours souvent suspect." },
    { q: "Score de risque ?", a: "0-100 : 0-20 sûr, 21-40 faible, 41-60 suspect, 61-80 dangereux, 81-100 critique." },
    { q: "Pourquoi Anti-Pépins ?", a: "IA avancée, règles expertes, listes noires, vérifications officielles, français, gratuit, spécialisé francophone." },
  ];

  return (
    <section id="faq" className="py-16 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Questions Fréquentes</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Toutes les réponses pour bien utiliser notre outil.</p>
        <div className="space-y-4">
          {faqs.map((faq, i) => <FAQItem key={i} question={faq.q} answer={faq.a} />)}
        </div>
      </div>
    </section>
  );
});

const InternalLinksSection = memo(function InternalLinksSection() {
  return (
    <section className="py-16 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Nos Autres Outils Gratuits</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Complétez votre protection.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <a href="/report" className="group p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors">
            <FileText className="h-8 w-8 text-brand-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Signaler une Arnaque</h3>
            <p className="text-sm text-slate-600">Contribuez à protéger la communauté.</p>
          </a>
          <a href="/deja-clique" className="group p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors">
            <AlertTriangle className="h-8 w-8 text-orange-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Déjà Cliqué ?</h3>
            <p className="text-sm text-slate-600">Guide d&apos;urgence étape par étape.</p>
          </a>
          <Link href="/quiz" className="group p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors">
            <HelpCircle className="h-8 w-8 text-brand-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Quiz Anti-Arnaque</h3>
            <p className="text-sm text-slate-600">Testez vos connaissances.</p>
          </Link>
          <a href="/beginners" className="group p-6 bg-slate-50 rounded-2xl border-2 border-slate-200 hover:border-brand-300 hover:bg-brand-50 transition-colors">
            <BookOpen className="h-8 w-8 text-brand-600 mb-4 group-hover:scale-110 transition-transform" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">Guides Débutants</h3>
            <p className="text-sm text-slate-600">Comprendre et se protéger.</p>
          </a>
        </div>
      </div>
    </section>
  );
});

const TechnologiesSection = memo(function TechnologiesSection() {
  const technologies = [
    { name: "Mistral AI", description: "IA française de pointe pour l'analyse sémantique", icon: Bot },
    { name: "Google Safe Browsing", description: "Base de données de millions de sites dangereux", icon: Shield },
    { name: "RDAP/WHOIS", description: "Protocole d'interrogation des registres de domaines", icon: Database },
    { name: "API SIRENE", description: "Registre officiel des entreprises françaises", icon: Building2 },
    { name: "RNA", description: "Répertoire National des Associations", icon: Users },
    { name: "Règles métier", description: "200+ règles de détection anti-arnaque", icon: Ruler },
  ];

  return (
    <section id="technologies" className="py-16 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Nos Technologies</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Une stack technologique de pointe pour une détection maximale.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {technologies.map((tech, index) => (
            <div key={index} className="flex gap-4 p-5 bg-slate-50 rounded-xl border border-slate-200">
              <tech.icon className="h-6 w-6 text-brand-600 shrink-0 mt-1" aria-hidden="true" />
              <div>
                <h3 className="font-bold text-slate-900 mb-1">{tech.name}</h3>
                <p className="text-sm text-slate-600">{tech.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

const ComparisonSection = memo(function ComparisonSection() {
  const comparisons = [
    { feature: "Analyse IA avancée", antiPepins: true, virusTotal: false, scamAdvisor: true, phishTank: false },
    { feature: "Détection phishing", antiPepins: true, virusTotal: true, scamAdvisor: true, phishTank: true },
    { feature: "Vérification SIRET", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
    { feature: "Analyse SMS/Messages", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
    { feature: "Listes noires FR", antiPepins: true, virusTotal: true, scamAdvisor: false, phishTank: true },
    { feature: "Typosquatting", antiPepins: true, virusTotal: true, scamAdvisor: true, phishTank: false },
    { feature: "Homograph attack", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
    { feature: "Gratuit", antiPepins: true, virusTotal: true, scamAdvisor: true, phishTank: true },
    { feature: "Confidentiel", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
    { feature: "Français", antiPepins: true, virusTotal: false, scamAdvisor: false, phishTank: false },
  ];

  return (
    <section id="comparaison" className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-center text-slate-900 mb-4">Comparaison</h2>
        <p className="text-lg text-slate-600 text-center mb-12 max-w-2xl mx-auto">Pourquoi Anti-Pépins est adapté aux arnaques francophones.</p>
        <div className="overflow-x-auto">
          <table className="w-full bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-bold text-slate-700">Fonctionnalité</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-brand-700 bg-brand-50">Anti-Pépins</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-slate-500">VirusTotal</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-slate-500">ScamAdviser</th>
                <th className="px-6 py-4 text-center text-sm font-bold text-slate-500">PhishTank</th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map((row, index) => (
                <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                  <td className="px-6 py-3 text-sm font-medium text-slate-700">{row.feature}</td>
                  <td className="px-6 py-3 text-center bg-brand-50/50">
                    {row.antiPepins ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto" /> : <XCircle className="h-5 w-5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="px-6 py-3 text-center">
                    {row.virusTotal ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto" /> : <XCircle className="h-5 w-5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="px-6 py-3 text-center">
                    {row.scamAdvisor ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto" /> : <XCircle className="h-5 w-5 text-slate-300 mx-auto" />}
                  </td>
                  <td className="px-6 py-3 text-center">
                    {row.phishTank ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mx-auto" /> : <XCircle className="h-5 w-5 text-slate-300 mx-auto" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-slate-500 text-center mt-6">
          Comparaison basée sur les fonctionnalités disponibles publiquement en {new Date().getFullYear()}.
        </p>
      </div>
    </section>
  );
});

const CTASection = memo(function CTASection() {
  return (
    <section className="py-16 bg-gradient-to-r from-brand-600 to-brand-700">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl font-bold text-white mb-4">Prêt à Vérifier un Contenu Suspect ?</h2>
        <p className="text-xl text-brand-100 mb-8">Rejoignez des milliers d&apos;utilisateurs protégés quotidiennement.</p>
        <div className="flex flex-wrap justify-center gap-4">
          <a href="#analyze-form" className="inline-flex items-center gap-2 px-8 py-4 bg-white text-brand-700 font-bold rounded-xl hover:bg-brand-50 transition-colors shadow-lg">
            <Search className="h-5 w-5" />
            Analyse Gratuite
          </a>
          <a href="/api-sdk/demande" className="inline-flex items-center gap-2 px-8 py-4 bg-brand-800 text-white font-bold rounded-xl hover:bg-brand-900 transition-colors border-2 border-white/20">
            <ExternalLink className="h-5 w-5" />
            API Développeurs
          </a>
        </div>
      </div>
    </section>
  );
});

// ─── Page Principale ──────────────────────────────────────────────────────────

export default function AnalyzeClient(): React.JSX.Element {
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
  const handleEmailLinksChange = useCallback((links: readonly LinkEntry[]) => dispatch({ type: "SET_EMAIL_LINKS", payload: links }), []);
  const handleSiretCompanyChange = useCallback((v: string) => dispatch({ type: "SET_SIRET_COMPANY", payload: v }), []);
  const handleImageChange = useCallback((base64: string, fileName: string) => dispatch({ type: "SET_IMAGE", payload: { base64, fileName } }), []);
  const handleImageClear = useCallback(() => dispatch({ type: "CLEAR_IMAGE" }), []);
  const setEnrichedField = useCallback((key: keyof EnrichedFields, value: string | boolean) => dispatch({ type: "SET_ENRICHED_FIELD", payload: { key, value } }), []);
  const setContextField = useCallback(<K extends keyof AnalysisContextFields>(key: K, value: string) => dispatch({ type: "SET_CONTEXT_FIELD", payload: { key, value } }), []);

  const resetTurnstile = useCallback(() => { setTurnstileToken(""); setTurnstileWidgetKey(k => k + 1); }, []);

  const getPrimaryValue = useCallback((): string => {
    const { analysisType, contextFields, mainValue, imageFileName } = form;
    if (analysisType === "email") return contextFields.senderEmail?.trim() || contextFields.senderName?.trim() || contextFields.subject?.trim() || mainValue.trim().substring(0, 200);
    if (analysisType === "phone") return (contextFields.senderPhone ?? "").trim();
    if (analysisType === "image") return imageFileName.trim() || "capture-ecran";
    return mainValue.trim();
  }, [form]);

  const buildRequestBody = useCallback((primaryValue: string): Record<string, unknown> => {
    const { analysisType, contextFields, enrichedFields, mainValue, emailLinks, siretCompanyName, imageBase64 } = form;
    const body: Record<string, unknown> = { value: primaryValue };
    if (isAnalyzableType(analysisType)) body["type"] = analysisType;
    const hasContext = Object.values(contextFields).some(v => typeof v === "string" && v.trim());
    if (hasContext) body["contextFields"] = contextFields;
    if (analysisType === "email" && emailLinks.length > 0) {
      const validLinks = emailLinks.map(l => l.value.trim()).filter(Boolean).map(url => /^https?:\/\//i.test(url) ? url : `https://${url}`);
      if (validLinks.length > 0) body["emailLinks"] = validLinks;
    }
    if ((analysisType === "siret" || analysisType === "rna") && siretCompanyName.trim()) body["claimedCompanyName"] = siretCompanyName.trim();
    if (analysisType === "image" && imageBase64) body["imageBase64"] = imageBase64;
    const enrichedContext = buildEnrichedContext({ analysisType, enrichedFields, mainValue });
    if (enrichedContext.trim()) body["context"] = enrichedContext;
    body["turnstileToken"] = turnstileToken;
    return body;
  }, [form, turnstileToken]);

  const handleAnalyze = useCallback(async () => {
    const { analysisType, mainValue, imageBase64 } = form;
    const primaryValue = getPrimaryValue();
    const hasEmailBody = analysisType === "email" && mainValue.trim();

    if (analysisType === "image" && !imageBase64) { setError("Veuillez ajouter une image"); return; }
    if (!primaryValue && !hasEmailBody) { setError("Veuillez remplir le champ principal"); return; }
    if (!turnstileToken) { setError("Veuillez valider le captcha"); return; }

    setStatus("loading"); setError(null); setResult(null);

    try {
      const requestBody = buildRequestBody(primaryValue || mainValue.trim().substring(0, 200));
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

  // Handle image file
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
    <MainLayout>
      {/* Skip link pour accessibilité */}
      <a href="#analyze-form" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-brand-700 text-white px-6 py-3 rounded-xl z-50 font-bold shadow-lg focus:ring-4 focus:ring-brand-300">
        Aller au formulaire d&apos;analyse
      </a>

      <TableOfContents />
      <HeroSection />
      <TrustBadgesSection />

      {/* Formulaire */}
      <section id="analyze-form" className="py-16 bg-white" aria-label="Formulaire d'analyse">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl shadow-2xl border-2 border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-6 py-8 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-900 text-center">Analysez Votre Contenu Suspect</h2>
              <p className="text-slate-600 text-center mt-2">Collez ci-dessous ce que vous souhaitez vérifier</p>
            </div>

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
                  <label htmlFor="main-input" className="block text-sm font-semibold text-slate-700">Contenu à analyser</label>
                  <TextArea id="main-input" value={form.mainValue} onChange={handleMainValueChange}
                    placeholder={form.analysisType === "url" ? "https://..." : form.analysisType === "email" ? "Copiez l'email..." : form.analysisType === "message" ? "Copiez le message..." : form.analysisType === "phone" ? "+33 6 12 34 56 78" : form.analysisType === "siret" ? "12345678901234" : "Collez le contenu..."}
                    rows={5} hasError={isError} />
                </div>
              )}

              {/* Image upload */}
              {form.analysisType === "image" && (
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-slate-700">Image à analyser</label>
                  {form.imageBase64 ? (
                    <div className="relative rounded-xl border-2 border-slate-200 overflow-hidden">
                      <img src={form.imageBase64} alt="Image à analyser" className="w-full max-h-96 object-contain bg-slate-50" />
                      <button type="button" onClick={handleImageClear} className="absolute top-2 right-2 px-3 py-1.5 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700">Retirer</button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed border-slate-200 hover:border-brand-300 hover:bg-brand-50 cursor-pointer min-h-40">
                      <Camera className="h-9 w-9 text-slate-400" />
                      <span className="text-base font-semibold text-slate-600">Choisir une image</span>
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
                </>
              )}

              {form.analysisType === "phone" && (
                <div>
                  <label htmlFor="phone-number" className="block text-sm font-medium text-slate-700">Numéro de téléphone</label>
                  <Input id="phone-number" type="tel" value={form.contextFields.senderPhone || ""} onChange={(v) => setContextField("senderPhone", v)} placeholder="+33 6 12 34 56 78" />
                </div>
              )}

              {(form.analysisType === "siret" || form.analysisType === "rna") && (
                <div>
                  <label htmlFor="company-name" className="block text-sm font-medium text-slate-700">Nom de l&apos;entreprise/association</label>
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
          </div>
        </div>
      </section>

      {/* Sections SEO */}
      <HowItWorksSection />
      <ReliabilitySection />
      <WhatIsCheckedSection />
      <TrustPillarsSection />
      <ScamExamplesSection />
      <TechnologiesSection />
      <ComparisonSection />
      <FAQSection />
      <InternalLinksSection />
      <CTASection />
    </MainLayout>
  );
}
