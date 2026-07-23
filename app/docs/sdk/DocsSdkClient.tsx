"use client";

import React, { useState, useCallback } from "react";
import { MainLayout } from "@/components/layout";
import {
  Copy,
  Check,
  Package,
  Terminal,
  Code2,
  Puzzle,
  Settings2,
  BookOpen,
  ExternalLink,
  Key,
  AlertTriangle,
} from "lucide-react";

interface SdkManifest {
  version: string;
  fileName: string;
  url: string;
  integrity: string;
  generatedAt: string;
}

/**
 * Construit le tag <script> CDN à partir du manifest généré par
 * `packages/sdk/scripts/build-cdn.mjs`. Sans manifest (ex: bundle CDN pas
 * encore buildé en local), affiche la commande à lancer plutôt qu'un hash
 * inventé.
 */
function buildCdnSnippet(manifest: SdkManifest | null): string {
  if (!manifest) {
    return `# Bundle CDN pas encore généré — lancez d'abord :
# npm run build:cdn --workspace=@anti-pepins/sdk
<script
  src="https://anti-pepins.biscuits-ia.com/sdk/v{VERSION}.js"
  integrity="sha384-{HASH_GENERE_AUTOMATIQUEMENT}"
  crossorigin="anonymous"></script>`;
  }
  return `<script
  src="${manifest.url}"
  integrity="${manifest.integrity}"
  crossorigin="anonymous"></script>`;
}

// ─── Bloc de code avec bouton copier ──────────────────────────────────────────

function CodeBlock({
  code,
  lang = "ts",
}: Readonly<{ code: string; lang?: string }>) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  return (
    <div className="relative group rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
      <div className="flex items-center justify-between px-4 py-2 bg-slate-800 border-b border-slate-700">
        <span className="text-xs font-mono text-slate-400">{lang}</span>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-slate-300 hover:text-white rounded-md hover:bg-slate-700 transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              Copié
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copier
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-sm">
        <code className="text-slate-100 font-mono whitespace-pre">{code}</code>
      </pre>
    </div>
  );
}

// ─── Navigation latérale ──────────────────────────────────────────────────────

interface NavSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_SECTIONS: NavSection[] = [
  { id: "introduction", label: "Introduction", icon: BookOpen },
  { id: "installation", label: "Installation", icon: Package },
  { id: "quickstart", label: "Démarrage rapide", icon: Terminal },
  { id: "api-reference", label: "Référence API", icon: Code2 },
  { id: "widget", label: "Widget", icon: Puzzle },
  { id: "rest-api", label: "API REST", icon: Settings2 },
  { id: "frameworks", label: "Frameworks", icon: Code2 },
  { id: "errors", label: "Codes d'erreur", icon: AlertTriangle },
];

function SideNav() {
  const handleClick = useCallback((id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <nav className="space-y-1 sticky top-24">
      {NAV_SECTIONS.map((section) => {
        const Icon = section.icon;
        return (
          <button
            key={section.id}
            onClick={() => handleClick(section.id)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-brand-700 hover:bg-brand-50 rounded-lg transition-colors text-left"
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {section.label}
          </button>
        );
      })}
      <div className="pt-4 mt-4 border-t border-slate-200">
        <a
          href="/api-sdk/demande"
          className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors justify-center"
        >
          <Key className="h-4 w-4" aria-hidden="true" />
          Demander une clé API
        </a>
      </div>
    </nav>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({
  id,
  title,
  children,
}: Readonly<{ id: string; title: string; children: React.ReactNode }>) {
  return (
    <section
      id={id}
      className="scroll-mt-24 py-10 border-b border-slate-100 last:border-0"
    >
      <h2 className="text-2xl font-black text-slate-900 mb-6">{title}</h2>
      <div className="space-y-4 text-slate-700 leading-relaxed">{children}</div>
    </section>
  );
}

// ─── Table de référence ───────────────────────────────────────────────────────

function RefTable({
  headers,
  rows,
}: Readonly<{ headers: string[]; rows: string[][] }>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-slate-50 border-b border-slate-200">
            {headers.map((h) => (
              <th
                key={h}
                className="px-4 py-3 text-left font-bold text-slate-700"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-slate-100 last:border-0">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 text-slate-600">
                  {j === 0 ? (
                    <code className="text-brand-700 font-mono text-xs bg-brand-50 px-1.5 py-0.5 rounded">
                      {cell}
                    </code>
                  ) : (
                    cell
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Page principale ──────────────────────────────────────────────────────────

export default function DocsSdkClient({
  manifest,
}: Readonly<{ manifest: SdkManifest | null }>) {
  return (
    <MainLayout>
      <div className="bg-white min-h-screen">
        {/* Hero */}
        <section className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-4">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-brand-500/20 text-brand-300 border border-brand-400/30">
                v1.0.0
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                MIT Open Source
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl text-blue-50 font-black mb-4">
              Documentation SDK
            </h1>
            <p className="text-xl text-slate-300 max-w-2xl">
              Intégrez la détection d&apos;arnaques Anti-Pépins dans votre site
              ou application en quelques lignes de code.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <a
                href="https://github.com/AlexisTak/anti-pepins/tree/main/packages/sdk"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-900 font-bold rounded-lg hover:bg-slate-100 transition-colors"
              >
                Voir sur GitHub
                <ExternalLink className="h-4 w-4" />
              </a>
              <a
                href="/api-sdk/demande"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white font-bold rounded-lg hover:bg-brand-700 transition-colors"
              >
                <Key className="h-4 w-4" />
                Demander une clé API
              </a>
            </div>
          </div>
        </section>

        {/* Contenu avec nav latérale */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-12 py-10">
            {/* Sidebar */}
            <aside className="hidden lg:block">
              <SideNav />
            </aside>

            {/* Main content */}
            <div className="min-w-0">
              <Section id="introduction" title="Introduction">
                <p>
                  Le SDK Anti-Pépins permet d&apos;analyser des URLs, emails,
                  numéros de téléphone, SMS et messages pour détecter les
                  arnaques, directement depuis votre site web ou application.
                </p>
                <p>Deux modes de fonctionnement :</p>
                <ul className="list-disc list-inside space-y-2 ml-2">
                  <li>
                    <strong>Analyse locale</strong> — entièrement côté client,
                    basée sur des règles regex. Aucune clé API requise,
                    fonctionne hors ligne.
                  </li>
                  <li>
                    <strong>Analyse via API</strong> — envoie la requête à notre
                    backend pour une analyse complète incluant l&apos;IA et le
                    threat intelligence (Safe Browsing, âge de domaine, etc.).
                    Nécessite une clé API.
                  </li>
                </ul>
                <div className="bg-brand-50 border border-brand-200 rounded-xl p-4 mt-4">
                  <p className="text-sm text-brand-900">
                    <strong>Le SDK JavaScript est open source (MIT)</strong> —
                    vous pouvez l&apos;auditer, le forker, ou l&apos;utiliser en
                    analyse locale sans dépendre de notre infrastructure. Le
                    backend (API, IA, threat intel) reste propriétaire.
                  </p>
                </div>

                <p className="font-semibold text-slate-900 mt-6">Prérequis</p>
                <ul className="list-disc list-inside space-y-2 ml-2 text-sm">
                  <li>
                    Navigateurs modernes avec support des ES Modules (Chrome,
                    Firefox, Safari, Edge — 2 dernières versions).
                  </li>
                  <li>
                    Node.js ≥ 18 pour un usage côté serveur (API REST, SSR).
                  </li>
                  <li>
                    Le Widget Web Component nécessite l&apos;API{" "}
                    <code className="text-brand-700 font-mono text-xs bg-brand-50 px-1.5 py-0.5 rounded">
                      customElements
                    </code>
                    , disponible nativement partout sauf sur d&apos;anciens
                    navigateurs.
                  </li>
                </ul>
              </Section>

              <Section id="installation" title="Installation">
                <p className="font-semibold text-slate-900">Via npm</p>
                <CodeBlock lang="bash" code="npm install @anti-pepins/sdk" />

                <p className="font-semibold text-slate-900 mt-6">Via CDN</p>
                <p className="text-sm text-slate-500">
                  Version épinglée avec hash d&apos;intégrité (SRI) — généré
                  automatiquement à chaque build du SDK, jamais recopié à la
                  main.
                </p>
                <CodeBlock lang="html" code={buildCdnSnippet(manifest)} />
                {manifest && (
                  <p className="text-xs text-slate-400 mt-2">
                    v{manifest.version} — généré le{" "}
                    {new Date(manifest.generatedAt).toLocaleString("fr-FR")}
                  </p>
                )}
              </Section>

              <Section id="quickstart" title="Démarrage rapide">
                <p className="font-semibold text-slate-900">
                  Analyse locale (sans clé API)
                </p>
                <p className="text-sm text-slate-500">
                  Fonctionne entièrement côté client avec des règles regex.
                </p>
                <CodeBlock
                  lang="ts"
                  code={`import { analyze, analyzeURL, analyzeEmail } from '@anti-pepins/sdk';

// Analyse automatique du type
const result = await analyze('https://site-suspect.com');

// Analyse explicite par type
const result = await analyzeURL('https://site-suspect.com');
const result = await analyzeEmail('contact@arnaque.top');
const result = await analyzePhone('+33 6 12 34 56 78');
const result = await analyzeMessage('Votre colis est bloqué...');
const result = await analyzeSMS('0612345678', 'Votre colis FR456789 est bloqué');`}
                />

                <p className="font-semibold text-slate-900 mt-6">
                  Analyse via API (avec IA)
                </p>
                <p className="text-sm text-slate-500">
                  Nécessite une clé API.{" "}
                  <a
                    href="/api-sdk/demande"
                    className="text-brand-700 hover:text-brand-800 hover:underline"
                  >
                    Demandez-en une gratuitement
                  </a>
                  .
                </p>
                <CodeBlock
                  lang="ts"
                  code={`import { analyze } from '@anti-pepins/sdk';

const result = await analyze('https://site-suspect.com', {
  apiKey: 'ap_sk_...',
  apiEndpoint: 'https://anti-pepins.biscuits-ia.com/api/sdk/v1/analyze',
  timeout: 10000,
});

console.log(result.score);          // 0-100
console.log(result.risk);           // 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical'
console.log(result.recommendation); // Texte explicatif
console.log(result.actions);        // Liste d'actions conseillées`}
                />
              </Section>

              <Section id="api-reference" title="Référence API (SDK)">
                <p className="font-semibold text-slate-900">
                  Fonctions d&apos;analyse
                </p>
                <RefTable
                  headers={["Fonction", "Description"]}
                  rows={[
                    [
                      "analyze(value, options)",
                      "Analyse générique, auto-détecte le type",
                    ],
                    ["analyzeURL(url, options)", "Analyse une URL"],
                    ["analyzeEmail(email, options)", "Analyse un email"],
                    [
                      "analyzePhone(phone, options)",
                      "Analyse un numéro de téléphone",
                    ],
                    [
                      "analyzeSMS(phone, message, options)",
                      "Analyse un SMS (numéro + message)",
                    ],
                    ["analyzeMessage(message, options)", "Analyse un message"],
                    [
                      "detectType(value)",
                      "Détecte le type d'une valeur (url/email/phone/message/text)",
                    ],
                    [
                      "analyzeLocal(value, options)",
                      "Force l'analyse locale (regex), même si une clé API est fournie",
                    ],
                    [
                      "scoreToRisk(score)",
                      "Convertit un score numérique (0-100) en niveau de risque",
                    ],
                    [
                      "getRecommendations(score, scamTypes)",
                      "Génère les actions conseillées pour un score et des types d'arnaque donnés",
                    ],
                  ]}
                />

                <p className="font-semibold text-slate-900 mt-6">
                  AnalyzeOptions
                </p>
                <CodeBlock
                  lang="ts"
                  code={`interface AnalyzeOptions {
  type?: 'url' | 'email' | 'phone' | 'message' | 'text';
  context?: string;       // Contexte optionnel (ex: corps d'email)
  apiKey?: string;        // Clé API (mode API uniquement)
  apiEndpoint?: string;   // Endpoint API (mode API uniquement)
  timeout?: number;       // Timeout en ms, défaut: 10000
}`}
                />

                <p className="font-semibold text-slate-900 mt-6">
                  AnalysisResult
                </p>
                <CodeBlock
                  lang="ts"
                  code={`interface AnalysisResult {
  analysisId: string;
  inputType: 'url' | 'email' | 'phone' | 'message' | 'text';
  inputValue: string;
  score: number;                    // 0-100
  risk: 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';
  scamTypes: string[];
  recommendation: string;
  actions: string[];
  triggers: string[];
  regex: { score: number; triggers: RegexTrigger[]; details: Record<string, unknown> };
  ai: { explanation: string; indicators: string[]; confidence: number } | null;
  timestamp: string;                // ISO 8601
  cached?: boolean;
  contextFields?: Record<string, string>;
}`}
                />

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-4">
                  <p className="text-sm text-amber-900">
                    <strong>Fallback automatique :</strong> si l&apos;appel API
                    échoue (réseau, timeout, clé invalide), le SDK bascule
                    automatiquement sur l&apos;analyse locale plutôt que de
                    lever une exception.
                  </p>
                </div>
              </Section>

              <Section id="widget" title="Widget Web Component">
                <p>
                  Un composant HTML prêt à l&apos;emploi, sans framework requis.
                  Fonctionne dans n&apos;importe quel site (React, Vue,
                  WordPress, HTML statique...).
                </p>
                <CodeBlock
                  lang="html"
                  code={`<anti-pepins-widget
  api-key="ap_sk_..."
  theme="light"
  language="fr"
  compact>
</anti-pepins-widget>

<script type="module">
  import { Widget } from '@anti-pepins/sdk';
  Widget.init();
</script>`}
                />

                <p className="font-semibold text-slate-900 mt-6">
                  Personnalisation avancée
                </p>
                <CodeBlock
                  lang="html"
                  code={`<anti-pepins-widget
  api-key="ap_sk_..."
  theme="dark"
  primary-color="#FF6B35"
  border-radius="16px"
  hide-logo
  hide-footer>
</anti-pepins-widget>`}
                />

                <p className="font-semibold text-slate-900 mt-6">
                  WidgetConfig
                </p>
                <RefTable
                  headers={["Propriété", "Type", "Description"]}
                  rows={[
                    [
                      "apiKey",
                      "string",
                      "Clé API (optionnelle pour analyse locale)",
                    ],
                    ["endpoint", "string", "Endpoint API personnalisé"],
                    ["theme", "'light' | 'dark' | 'auto'", "Thème visuel"],
                    ["language", "'fr' | 'en'", "Langue de l'interface"],
                    ["primaryColor", "string", "Couleur primaire (CSS)"],
                    ["borderRadius", "string", "Rayon de bordure (CSS)"],
                    ["hideLogo", "boolean", "Masque le logo Anti-Pépins"],
                    ["hideFooter", "boolean", "Masque le footer"],
                    ["compact", "boolean", "Mode compact"],
                    ["onAnalyze", "(result) => void", "Callback après analyse"],
                    ["onError", "(error) => void", "Callback en cas d'erreur"],
                  ]}
                />
              </Section>

              <Section id="rest-api" title="API REST (backend)">
                <p>
                  Pour les intégrations backend-to-backend (sans SDK), utilisez
                  directement l&apos;API REST avec votre clé API.
                </p>

                <p className="font-semibold text-slate-900 mt-4">
                  POST /api/sdk/v1/analyze
                </p>
                <CodeBlock
                  lang="bash"
                  code={`curl -X POST https://anti-pepins.biscuits-ia.com/api/sdk/v1/analyze \\
  -H "Authorization: Bearer ap_sk_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "type": "url",
    "value": "https://site-suspect.com",
    "context": "Reçu par SMS ce matin"
  }'`}
                />

                <p className="font-semibold text-slate-900 mt-6">Paramètres</p>
                <RefTable
                  headers={["Champ", "Type", "Description"]}
                  rows={[
                    [
                      "type",
                      "'url' | 'email' | 'phone' | 'message' | 'text'",
                      "Optionnel, auto-détecté si absent",
                    ],
                    ["value", "string", "Requis — valeur à analyser"],
                    ["context", "string", "Optionnel — contexte additionnel"],
                  ]}
                />

                <p className="font-semibold text-slate-900 mt-6">
                  GET /api/sdk/v1/config
                </p>
                <p className="text-sm text-slate-500">
                  Retourne la configuration du SDK (thèmes, langues, feature
                  flags, limites). Ne nécessite pas d&apos;authentification.
                </p>
                <CodeBlock
                  lang="bash"
                  code="curl https://anti-pepins.biscuits-ia.com/api/sdk/v1/config"
                />

                <p className="font-semibold text-slate-900 mt-6">
                  Authentification
                </p>
                <p>
                  Toutes les requêtes vers{" "}
                  <code className="text-brand-700 font-mono text-sm bg-brand-50 px-1.5 py-0.5 rounded">
                    /api/sdk/v1/analyze
                  </code>{" "}
                  nécessitent un header{" "}
                  <code className="text-brand-700 font-mono text-sm bg-brand-50 px-1.5 py-0.5 rounded">
                    Authorization: Bearer ap_sk_...
                  </code>
                  .
                </p>
                <p>
                  Chaque clé API dispose de quotas configurables (journalier,
                  mensuel), d&apos;un rate limit horaire, et peut être
                  restreinte à des domaines et/ou IPs autorisés.
                </p>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-4">
                  <p className="text-sm text-amber-900">
                    <strong>Clé API exposée côté client :</strong> si vous
                    appelez l&apos;API directement depuis le navigateur (widget,
                    fetch client), restreignez toujours la clé à vos domaines
                    autorisés depuis{" "}
                    <a href="/api-sdk/demande" className="underline">
                      votre demande de clé
                    </a>{" "}
                    — une clé sans restriction de domaine visible dans le code
                    source peut être réutilisée par un tiers.
                  </p>
                </div>
              </Section>

              <Section id="frameworks" title="Exemples par framework">
                <p className="font-semibold text-slate-900">React</p>
                <CodeBlock
                  lang="tsx"
                  code={`import { analyzeURL, Widget } from '@anti-pepins/sdk';
import { useEffect, useState } from 'react';

function MyComponent() {
  const [result, setResult] = useState(null);

  useEffect(() => {
    Widget.init({ theme: 'light', language: 'fr' });
  }, []);

  const handleAnalyze = async (url: string) => {
    const r = await analyzeURL(url, { apiKey: 'ap_sk_...' });
    setResult(r);
  };

  return (
    <div>
      <anti-pepins-widget api-key="ap_sk_..." />
      {result && <ResultDisplay result={result} />}
    </div>
  );
}`}
                />

                <p className="font-semibold text-slate-900 mt-6">Vue</p>
                <CodeBlock
                  lang="vue"
                  code={`<template>
  <div>
    <anti-pepins-widget api-key="ap_sk_..." />
    <div v-if="result" class="result">
      <p>Score: {{ result.score }}/100</p>
      <p>Risque: {{ result.risk }}</p>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { Widget, analyze } from '@anti-pepins/sdk';

const result = ref(null);

onMounted(() => {
  Widget.init({ theme: 'light' });
});
</script>`}
                />

                <p className="font-semibold text-slate-900 mt-6">Vanilla JS</p>
                <p className="text-sm text-slate-500">
                  Construisez le résultat avec des méthodes DOM sûres (
                  <code className="text-brand-700 font-mono text-xs bg-brand-50 px-1.5 py-0.5 rounded">
                    textContent
                  </code>
                  ), jamais{" "}
                  <code className="text-red-700 font-mono text-xs bg-red-50 px-1.5 py-0.5 rounded">
                    innerHTML
                  </code>{" "}
                  avec des données non fiables — un message d&apos;arnaque peut
                  contenir du HTML/JS malveillant.
                </p>
                <CodeBlock
                  lang="html"
                  code={`<script type="module">
  import { analyze } from '@anti-pepins/sdk';

  window.analyzeUrl = async () => {
    const url = document.getElementById('url').value;
    const result = await analyze(url, { type: 'url' });

    const container = document.getElementById('result');
    container.textContent = '';
    container.className = \`result risk-\${result.risk}\`;

    const title = document.createElement('h3');
    title.textContent = \`Score: \${result.score}/100\`;

    const risk = document.createElement('p');
    risk.textContent = \`Risque: \${result.risk}\`;

    container.append(title, risk);
  };
</script>`}
                />

                <p className="font-semibold text-slate-900 mt-6">WordPress</p>
                <p className="text-sm text-slate-500">
                  Épinglez toujours le script CDN à une version précise avec son
                  hash d&apos;intégrité (SRI) — évite qu&apos;une compromission
                  du CDN n&apos;injecte du code arbitraire sur votre site.
                </p>
                <CodeBlock
                  lang="php"
                  code={`${buildCdnSnippet(manifest)}
<anti-pepins-widget api-key="ap_sk_..." theme="light"></anti-pepins-widget>

<script>
  document.addEventListener('DOMContentLoaded', function() {
    AntiPepins.Widget.init();
  });
</script>`}
                />
              </Section>

              <Section id="errors" title="Codes d'erreur">
                <RefTable
                  headers={["Code HTTP", "Erreur", "Cause"]}
                  rows={[
                    [
                      "400",
                      "invalid_format",
                      "Clé API mal formée ou champ value manquant/vide",
                    ],
                    ["401", "not_found", "Clé API inexistante"],
                    ["403", "revoked", "Clé API révoquée"],
                    ["403", "expired", "Clé API expirée"],
                    [
                      "403",
                      "domain_not_allowed",
                      "Domaine non autorisé pour cette clé",
                    ],
                    [
                      "403",
                      "ip_not_allowed",
                      "IP non autorisée pour cette clé",
                    ],
                    [
                      "429",
                      "quota_exceeded",
                      "Quota journalier ou mensuel dépassé",
                    ],
                    [
                      "429",
                      "rate_limited",
                      "Trop de requêtes (rate limit horaire)",
                    ],
                    ["500", "—", "Erreur interne du serveur"],
                  ]}
                />
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mt-4">
                  <p className="text-sm text-slate-700 font-mono">
                    {'{ "success": false, "error": "message explicatif" }'}
                  </p>
                </div>
              </Section>

              {/* Support */}
              <div className="mt-6 bg-gradient-to-r from-slate-50 to-brand-50 border border-slate-200 rounded-2xl p-8 text-center">
                <h3 className="text-xl font-bold text-slate-900 mb-2">
                  Besoin d&apos;aide ?
                </h3>
                <p className="text-slate-600 mb-4">
                  Consultez le code source, ouvrez une issue, ou contactez-nous
                  directement.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <a
                    href="https://github.com/AlexisTak/anti-pepins/issues"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    Issues GitHub
                    <ExternalLink className="h-4 w-4" />
                  </a>
                  <a
                    href="/contact"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border-2 border-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Nous contacter
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
