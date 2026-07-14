// components/ds/AnalysisResultCard.tsx
// Carte de résultat d'analyse V2.
// Refactor de l'ancien `AnalysisResultCard` monolithique (app/analyze/AnalyzeClient.tsx)
// qui consommait des emojis et des couleurs hardcodées.
//
// Architecture : VerdictBanner (verdict haut) + RiskGauge (jauge) + 2 colonnes :
// gauche = signaux (rule + ai), droite = métadonnées + recommandation.

import * as React from 'react';
import {
  Activity,
  Bot,
  ChevronDown,
  Clipboard,
  Flag,
  Globe,
  Link2,
  Mail,
  type LucideIcon,
  Phone,
  Sparkles,
  User,
} from 'lucide-react';
// Import direct des modules frères, jamais via le barrel './index' : celui-ci
// réexporte ce fichier, et la boucle qui en résulte fait tourner Turbopack
// indéfiniment sur toute page qui monte ce composant.
import { RiskGauge } from '@/components/ds/RiskGauge';
import { VerdictBanner } from '@/components/ds/VerdictBanner';
import { SignalTimeline, type Signal } from '@/components/ds/SignalTimeline';
import { ActionPlan, type ActionStep } from '@/components/ds/ActionPlan';
import { Badge, Card, CardBody, CardHeader } from '@/components/ds/primitives';
import type { AnalysisContextFields } from '@/lib/analyzer/types';

// ─── Types (alignés sur ce que renvoie /api/analyze) ────────────────────────

export interface RegexTrigger {
  type: string;
  match: string;
  description?: string;
}

export interface AIInsight {
  confidence: number;
  explanation: string;
  indicators?: readonly string[];
}

export interface AnalysisResultLike {
  risk: 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';
  score: number;
  recommendation: string;
  actions: readonly string[];
  scamTypes: readonly string[];
  regex: { triggers?: readonly RegexTrigger[] };
  ai?: AIInsight | null;
  contextFields?: AnalysisContextFields;
  inputType: 'url' | 'email' | 'phone' | 'message' | 'siret' | 'image' | 'text';
  analysisId: string;
  timestamp: string;
}

// Mappe un trigger de règle en Signal pour SignalTimeline.
function ruleTriggerToSignal(trigger: RegexTrigger): Signal {
  // severity grossière — un trigger de règle est au minimum suspect.
  const isCritical = /(code|banque|mdp|password|iban|cvv|virement)/i.test(
    trigger.type + ' ' + trigger.match,
  );
  return {
    label:
      trigger.description?.length
        ? `${trigger.type} — ${trigger.description}`
        : `${trigger.type} : ${trigger.match}`,
    kind: 'rule',
    severity: isCritical ? 'danger' : 'warn',
  };
}

function indicatorToSignal(indicator: string): Signal {
  return {
    label: indicator,
    kind: 'ai',
    severity: 'warn',
  };
}

function imperativeForRisk(risk: AnalysisResultLike['risk']): string {
  switch (risk) {
    case 'safe':
      return 'Aucun signe d\'arnaque détecté';
    case 'low':
      return 'Faible risque — restez vigilant';
    case 'suspicious':
      return 'Suspicion d\'arnaque — vérifiez avant d\'agir';
    case 'dangerous':
      return 'Arnaque probable — ne cliquez pas';
    case 'critical':
      return 'Danger immédiat — ne cliquez pas, ne répondez pas';
  }
}

function sublineForResult(result: AnalysisResultLike): string | undefined {
  if (result.scamTypes.length > 0) {
    return `Type : ${result.scamTypes[0]}`;
  }
  return undefined;
}

const INPUT_TYPE_LABEL: Record<AnalysisResultLike['inputType'], string> = {
  url: 'URL',
  email: 'Email',
  phone: 'Téléphone',
  message: 'Message',
  siret: 'SIRET',
  image: 'Image',
  text: 'Texte',
};

const INPUT_TYPE_ICON: Record<AnalysisResultLike['inputType'], LucideIcon> = {
  url: Globe,
  email: Mail,
  phone: Phone,
  message: Link2,
  siret: Flag,
  image: Link2,
  text: Link2,
};

function inferActionCTA(text: string): {
  label: string;
  href: string;
  external?: boolean;
  icon?: LucideIcon;
} | null {
  const lower = text.toLowerCase();
  if (/(33700|signal).*sms|sms.*signal|transf[eé]rez/i.test(lower)) {
    return { label: 'Transférer au 33700', href: 'sms:33700', icon: Phone };
  }
  if (/17|police|plainte/.test(lower)) {
    return { label: 'Appeler le 17', href: 'tel:17', icon: Phone };
  }
  if (/banque|opposition/.test(lower)) {
    return { label: 'Appeler ma banque', href: 'tel:3933', icon: Phone };
  }
  if (/signal|signaler|d[eé]poser/.test(lower)) {
    return {
      label: 'Faire un signalement',
      href: '/report',
      external: false,
      icon: Flag,
    };
  }
  if (/blog|article|en savoir plus/.test(lower)) {
    return {
      label: 'En savoir plus',
      href: 'https://biscuits-ia.com/blog',
      external: true,
      icon: Sparkles,
    };
  }
  return null;
}

function actionsToSteps(
  recommendation: string,
  actions: readonly string[],
): readonly ActionStep[] {
  const steps: ActionStep[] = [
    {
      text: recommendation,
    },
  ];
  for (const a of actions) {
    steps.push({
      text: a,
      cta: inferActionCTA(a) ?? undefined,
    });
  }
  return steps;
}

// ─── Composant ──────────────────────────────────────────────────────────────

export interface AnalysisResultCardProps {
  readonly result: AnalysisResultLike;
  readonly onCopy: () => void;
  readonly copied: boolean;
}

export function AnalysisResultCard({
  result,
  onCopy,
  copied,
}: AnalysisResultCardProps): React.JSX.Element {
  const signals: Signal[] = [
    ...(result.regex.triggers ?? []).map(ruleTriggerToSignal),
    ...(result.ai?.indicators ?? []).map(indicatorToSignal),
  ];

  const ai = result.ai ?? undefined;
  const steps = actionsToSteps(result.recommendation, result.actions);

  return (
    <Card className="overflow-hidden">
      {/* Header sticky avec actions */}
      <CardHeader className="flex flex-col gap-4 bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-xl text-white font-bold">Résultat de l&apos;analyse</h3>
          {ai ? (
            <Badge tone="signal" className="border-signal-400/50 bg-signal-500/20 text-signal-100">
              <Bot className="mr-1 inline h-3 w-3" aria-hidden="true" />
              IA active
            </Badge>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-600 bg-slate-800 px-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
        >
          <Clipboard className="h-4 w-4" aria-hidden="true" />
          {copied ? 'Copié !' : 'Copier'}
        </button>
      </CardHeader>

      <CardBody className="space-y-6 p-6">
        {/* Verdict principal — pleine largeur */}
        <VerdictBanner
          level={result.risk}
          score={result.score}
          imperative={imperativeForRisk(result.risk)}
          subline={sublineForResult(result)}
        />

        {/* Grille métriques : jauge + métadonnées */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-6">
            <RiskGauge score={result.score} />
            {ai ? (
              <div className="mt-4 flex w-full items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs">
                <Sparkles
                  className="h-3.5 w-3.5 text-signal-600"
                  aria-hidden="true"
                />
                <span className="font-semibold text-slate-700">
                  Confiance IA&nbsp;:
                </span>
                {/* Barre en div plutôt qu'un <progress> : l'élément natif ignore
                    les classes utilitaires et retombe sur le rendu vert/gris de
                    l'OS, hors palette. */}
                <div
                  role="progressbar"
                  aria-valuenow={ai.confidence}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Confiance de l'IA : ${ai.confidence}%`}
                  className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200"
                >
                  <div
                    className="h-full rounded-full bg-signal-500 transition-[width] duration-700 ease-out"
                    style={{ width: `${Math.max(0, Math.min(100, ai.confidence))}%` }}
                  />
                </div>
                <span className="font-bold tabular-nums text-slate-900">
                  {ai.confidence}%
                </span>
              </div>
            ) : null}
          </div>

          <div className="space-y-4 lg:col-span-2">
            <MetadataPanel result={result} />

            {result.scamTypes.length > 0 ? (
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-700">
                  Catégories identifiées
                </p>
                <ul className="flex flex-wrap gap-2">
                  {result.scamTypes.map((t) => (
                    <li key={t}>
                      <Badge tone="danger">{t}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>

        {/* Signaux détectés */}
        {signals.length > 0 ? (
          <section aria-labelledby="signals-heading">
            <h4
              id="signals-heading"
              className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"
            >
              <Activity className="h-5 w-5 text-brand-600" aria-hidden="true" />
              Signaux détectés ({signals.length})
            </h4>
            <SignalTimeline signals={signals} />
          </section>
        ) : null}

        {/* Explication IA */}
        {ai ? (
          <section
            aria-labelledby="ai-heading"
            className="rounded-xl border border-slate-200 bg-slate-50 p-5"
          >
            <h4
              id="ai-heading"
              className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900"
            >
              <Bot className="h-5 w-5 text-signal-600" aria-hidden="true" />
              Analyse IA
            </h4>
            <p className="text-base leading-relaxed text-slate-700">
              {ai.explanation}
            </p>
          </section>
        ) : null}

        {/* Plan d'action */}
        <ActionPlan steps={steps} title="Que faire maintenant" />

        {/* Métadonnées techniques */}
        <MetadataFooter result={result} />
      </CardBody>
    </Card>
  );
}

// ─── Sous-composants ────────────────────────────────────────────────────────

function MetadataPanel({
  result,
}: Readonly<{ result: AnalysisResultLike }>): React.JSX.Element {
  const Icon = INPUT_TYPE_ICON[result.inputType];
  const fields: Array<{ label: string; value: string; icon: LucideIcon }> = [];

  const cf = result.contextFields ?? {};
  if (cf.senderEmail)
    fields.push({ label: 'Expéditeur', value: cf.senderEmail, icon: Mail });
  if (cf.senderName)
    fields.push({ label: 'Nom affiché', value: cf.senderName, icon: User });
  if (cf.senderPhone)
    fields.push({ label: 'Téléphone', value: cf.senderPhone, icon: Phone });
  if (cf.subject)
    fields.push({ label: 'Objet', value: cf.subject, icon: Mail });

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <Icon className="h-4 w-4 text-brand-600" aria-hidden="true" />
        Contexte de l&apos;analyse
        <span className="ml-auto inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
          {INPUT_TYPE_LABEL[result.inputType]}
        </span>
      </div>
      {fields.length > 0 ? (
        <dl className="space-y-2 text-sm">
          {fields.map((f) => {
            const FIcon = f.icon;
            return (
              <div
                key={f.label}
                className="flex items-center gap-2 border-b border-slate-100 pb-2 last:border-0 last:pb-0"
              >
                <FIcon
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <dt className="w-24 shrink-0 text-slate-500">{f.label}</dt>
                <dd className="flex-1 truncate font-mono text-xs text-slate-800">
                  {f.value}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : (
        <p className="text-sm text-slate-500">
          Aucun contexte supplémentaire n&apos;a été fourni.
        </p>
      )}
    </div>
  );
}

function MetadataFooter({
  result,
}: Readonly<{ result: AnalysisResultLike }>): React.JSX.Element {
  return (
    <details className="group rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-slate-700">
        <ChevronDown
          className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
        Détails techniques
      </summary>
      <dl className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-3">
        <div>
          <dt className="text-slate-400">Référence</dt>
          <dd className="font-mono text-slate-700">{result.analysisId}</dd>
        </div>
        <div>
          <dt className="text-slate-400">Type</dt>
          <dd className="text-slate-700">{INPUT_TYPE_LABEL[result.inputType]}</dd>
        </div>
        <div>
          <dt className="text-slate-400">Date</dt>
          <dd className="text-slate-700">
            <time dateTime={result.timestamp}>
              {new Date(result.timestamp).toLocaleString('fr-FR')}
            </time>
          </dd>
        </div>
      </dl>
    </details>
  );
}
