"use client";

// components/social-share.tsx
// Actions virales éthiques — aucune donnée envoyée à un backend, aucun contenu
// utilisateur partagé. Tout passe par des schémas d'URI natifs (wa.me, sms:,
// mailto:) + navigator.share. Boucles de croissance alignées sur la mission :
// « prévenez un proche » (alerte générique) et partage de l'outil / du score.

import React, { useCallback, useState } from "react";
import {
  Check,
  Copy,
  Mail,
  MessageCircle,
  Share2,
  ShieldAlert,
  Smartphone,
  Users,
} from "lucide-react";

const SITE_URL = "https://anti-pepins.biscuits-ia.com";

// Niveaux de risque qui justifient d'alerter un proche.
const RISKY = new Set(["suspicious", "dangerous", "critical"]);

// ─────────────────────────────────────────────────────────────────────────
// Helpers de partage (URI natifs, pas de dépendance réseau)
// ─────────────────────────────────────────────────────────────────────────

function whatsappHref(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function smsHref(text: string): string {
  // `?&body=` maximise la compatibilité iOS / Android.
  return `sms:?&body=${encodeURIComponent(text)}`;
}

function mailHref(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

interface ChannelLinkProps {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

function ChannelLink({ href, label, icon: Icon }: ChannelLinkProps): React.JSX.Element {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
    >
      <Icon className="h-4 w-4" aria-hidden={true} />
      {label}
    </a>
  );
}

// Bouton copie + partage natif (si supporté), avec feedback local.
function ShareTools({
  shareText,
  shareUrl,
  copyLabel = "Copier le lien",
}: {
  shareText: string;
  shareUrl: string;
  copyLabel?: string;
}): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const input = document.createElement("input");
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [shareUrl]);

  const nativeShare = useCallback(async () => {
    try {
      await navigator.share({ text: shareText, url: shareUrl });
    } catch {
      // Annulation utilisateur ou API indisponible — silencieux.
    }
  }, [shareText, shareUrl]);

  return (
    <>
      {canNativeShare ? (
        <button
          type="button"
          onClick={nativeShare}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          <Share2 className="h-4 w-4" aria-hidden={true} />
          Partager
        </button>
      ) : null}
      <button
        type="button"
        onClick={copy}
        aria-live="polite"
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4 text-emerald-600" aria-hidden={true} />
            Lien copié
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" aria-hidden={true} />
            {copyLabel}
          </>
        )}
      </button>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 1. Résultat d'analyse — « Prévenez un proche » + partage de l'outil
// ─────────────────────────────────────────────────────────────────────────

export function AnalyzeShareActions({
  risk,
}: {
  risk: string;
}): React.JSX.Element {
  const analyzeUrl = `${SITE_URL}/analyze`;

  // Message d'alerte GÉNÉRIQUE — ne contient jamais le contenu analysé.
  const warnText =
    "⚠️ Fais attention : ce genre de message est souvent une arnaque. " +
    `Dans le doute, vérifie-le sur Anti-Pépins avant de cliquer 👉 ${analyzeUrl}`;

  const promoText =
    "J'ai vérifié un message suspect avec Anti-Pépins, un outil gratuit et " +
    `anonyme pour détecter les arnaques 👉 ${SITE_URL}`;

  const showWarn = RISKY.has(risk);

  return (
    <div className="mt-6 space-y-4">
      {showWarn ? (
        <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900">
            <ShieldAlert className="h-4 w-4" aria-hidden={true} />
            Prévenez un proche
          </h3>
          <p className="mt-1.5 text-sm text-amber-900/80">
            Ce message a de fortes chances d&apos;être une arnaque. Alertez
            quelqu&apos;un qui pourrait le recevoir aussi — en un clic, sans
            partager votre contenu.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <ChannelLink href={whatsappHref(warnText)} label="WhatsApp" icon={MessageCircle} />
            <ChannelLink href={smsHref(warnText)} label="SMS" icon={Smartphone} />
            <ChannelLink
              href={mailHref("Attention à cette arnaque", warnText)}
              label="Email"
              icon={Mail}
            />
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Users className="h-4 w-4 text-brand-700" aria-hidden={true} />
          Faites connaître Anti-Pépins
        </h3>
        <p className="mt-1.5 text-sm text-slate-600">
          Un outil gratuit de plus entre les mains de vos proches, c&apos;est une
          arnaque de moins.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <ShareTools shareText={promoText} shareUrl={SITE_URL} copyLabel="Copier le lien" />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// 2. Résultat de quiz — partage du score
// ─────────────────────────────────────────────────────────────────────────

export function QuizShareActions({
  score,
  correct,
  total,
}: {
  score: number;
  correct: number;
  total: number;
}): React.JSX.Element {
  const quizUrl = `${SITE_URL}/quiz`;
  const shareText =
    `J'ai eu ${score}% (${correct}/${total}) au quiz anti-arnaque d'Anti-Pépins ! ` +
    `Sauras-tu faire mieux ? 👉 ${quizUrl}`;

  return (
    <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 text-center">
      <h2 className="flex items-center justify-center gap-2 text-sm font-bold text-slate-900">
        <Share2 className="h-4 w-4 text-brand-700" aria-hidden={true} />
        Partagez votre score
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
        Défiez vos proches : plus ils s&apos;entraînent, moins ils tombent dans
        le panneau.
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <ChannelLink href={whatsappHref(shareText)} label="WhatsApp" icon={MessageCircle} />
        <ChannelLink href={smsHref(shareText)} label="SMS" icon={Smartphone} />
        <ChannelLink
          href={mailHref("Mon score au quiz anti-arnaque", shareText)}
          label="Email"
          icon={Mail}
        />
        <ShareTools shareText={shareText} shareUrl={quizUrl} copyLabel="Copier le lien" />
      </div>
    </div>
  );
}
