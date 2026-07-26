"use client";

// components/widget-embed.tsx
// Badge embarquable pour partenaires (mairies, associations, France Services…).
// C'est un simple lien HTML auto-suffisant — pas d'iframe, pas de script tiers :
// il passe donc un vrai backlink SEO et n'ajoute aucune surface de sécurité côté
// site hôte. Les UTM permettent de mesurer la portée (Phase 8 analytics).

import React, { useCallback, useState } from "react";
import { Check, Copy, ShieldCheck } from "lucide-react";

const SITE_URL = "https://anti-pepins.biscuits-ia.com";

interface BadgeVariant {
  id: string;
  label: string;
  snippet: string;
  preview: React.ReactNode;
}

// L'URL de destination porte des UTM pour tracer les visites issues du badge.
function targetUrl(campaign: string): string {
  return `${SITE_URL}/analyze?utm_source=partenaire&utm_medium=badge&utm_campaign=${campaign}`;
}

const VARIANTS: readonly BadgeVariant[] = [
  {
    id: "bouton",
    label: "Bouton",
    snippet: `<a href="${targetUrl("bouton")}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;padding:10px 18px;border-radius:10px;background:#15803D;color:#fff;font:600 15px/1.2 system-ui,sans-serif;text-decoration:none;">🛡️ Vérifier un message suspect</a>`,
    preview: (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 18px",
          borderRadius: 10,
          background: "#15803D",
          color: "#fff",
          font: "600 15px/1.2 system-ui, sans-serif",
        }}
      >
        🛡️ Vérifier un message suspect
      </span>
    ),
  },
  {
    id: "lien",
    label: "Lien discret",
    snippet: `<a href="${targetUrl("lien")}" target="_blank" rel="noopener" style="color:#15803D;font:600 14px/1.2 system-ui,sans-serif;">Un doute sur un message ? Vérifiez-le avec Anti-Pépins</a>`,
    preview: (
      <span style={{ color: "#15803D", font: "600 14px/1.2 system-ui, sans-serif" }}>
        Un doute sur un message ? Vérifiez-le avec Anti-Pépins
      </span>
    ),
  },
  {
    id: "encart",
    label: "Encart",
    snippet: `<a href="${targetUrl("encart")}" target="_blank" rel="noopener" style="display:block;max-width:320px;padding:16px 18px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;text-decoration:none;font:400 14px/1.5 system-ui,sans-serif;color:#0f172a;"><strong style="display:block;color:#15803D;margin-bottom:4px;">🛡️ Anti-Pépins — outil gratuit</strong>Analysez SMS, emails et liens suspects en quelques secondes. Gratuit, anonyme, sans inscription.</a>`,
    preview: (
      <span
        style={{
          display: "block",
          maxWidth: 320,
          padding: "16px 18px",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          background: "#fff",
          font: "400 14px/1.5 system-ui, sans-serif",
          color: "#0f172a",
        }}
      >
        <strong style={{ display: "block", color: "#15803D", marginBottom: 4 }}>
          🛡️ Anti-Pépins — outil gratuit
        </strong>
        Analysez SMS, emails et liens suspects en quelques secondes. Gratuit,
        anonyme, sans inscription.
      </span>
    ),
  },
];

export function WidgetEmbed(): React.JSX.Element {
  const [active, setActive] = useState<string>(VARIANTS[0].id);
  const [copied, setCopied] = useState(false);

  const current = VARIANTS.find((v) => v.id === active) ?? VARIANTS[0];

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(current.snippet);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = current.snippet;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [current.snippet]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Sélecteur de variante */}
      <div
        role="tablist"
        aria-label="Style de badge"
        className="mb-5 inline-flex flex-wrap gap-2"
      >
        {VARIANTS.map((v) => {
          const selected = v.id === active;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setActive(v.id);
                setCopied(false);
              }}
              className={[
                "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
                selected
                  ? "bg-brand-700 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200",
              ].join(" ")}
            >
              {v.label}
            </button>
          );
        })}
      </div>

      {/* Aperçu */}
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
        Aperçu
      </p>
      <div className="mb-5 flex min-h-[80px] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6">
        {current.preview}
      </div>

      {/* Code à copier */}
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Code à copier-coller
        </p>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" aria-hidden={true} />
              Copié
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden={true} />
              Copier le code
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
        <code>{current.snippet}</code>
      </pre>

      <p className="mt-4 flex items-start gap-2 text-sm text-slate-500">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden={true} />
        Aucun script tiers, aucune donnée collectée sur votre site : c&apos;est un
        simple lien. Collez-le dans une page, un article ou un pied de page.
      </p>
    </div>
  );
}
