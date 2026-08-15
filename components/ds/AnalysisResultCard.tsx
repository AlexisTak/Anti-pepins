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
  Image as ImageIcon,
  Link2,
  Mail,
  type LucideIcon,
  Phone,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
// Import direct des modules frères, jamais via le barrel './index' : celui-ci
// réexporte ce fichier, et la boucle qui en résulte fait tourner Turbopack
// indéfiniment sur toute page qui monte ce composant.
import { RiskGauge } from '@/components/ds/RiskGauge';
import { VerdictBanner } from '@/components/ds/VerdictBanner';
import { SignalTimeline, type Signal } from '@/components/ds/SignalTimeline';
import { ActionPlan, type ActionStep } from '@/components/ds/ActionPlan';
import { Alert, Badge, Card, CardBody, CardHeader } from '@/components/ds/primitives';
import type { AnalysisContextFields } from '@/lib/analyzer/types';
import type { NameMatchResult } from '@/lib/analyzer/siret';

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

export interface LinkAnalysisLike {
  url: string;
  risk: string;
  scamTypes: readonly string[];
  recommendation: string;
}

export interface ImageAnalysisLike {
  risk: string;
  scamTypes: readonly string[];
  extractedText: string;
  score: number;
}

export interface AnalysisResultLike {
  risk: 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';
  score: number;
  recommendation: string;
  actions: readonly string[];
  scamTypes: readonly string[];
  regex: { triggers?: readonly RegexTrigger[]; details?: Record<string, unknown> };
  ai?: AIInsight | null;
  contextFields?: AnalysisContextFields;
  inputType: 'url' | 'email' | 'phone' | 'message' | 'siret' | 'rna' | 'image' | 'text';
  analysisId: string;
  timestamp: string;
  /** Liens joints ou extraits du contexte, analysés indépendamment (voir /api/analyze). */
  linkAnalysis?: readonly LinkAnalysisLike[];
  /** Image jointe (email/message + capture), OCR + jugée par le modèle de vision. */
  imageAnalysis?: ImageAnalysisLike;
}

const RISK_BADGE_TONE: Record<AnalysisResultLike['risk'], 'success' | 'neutral' | 'warning' | 'danger'> = {
  safe: 'success',
  low: 'neutral',
  suspicious: 'warning',
  dangerous: 'danger',
  critical: 'danger',
};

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
  rna: 'RNA',
  image: 'Image',
  text: 'Texte',
};

const INPUT_TYPE_ICON: Record<AnalysisResultLike['inputType'], LucideIcon> = {
  url: Globe,
  email: Mail,
  phone: Phone,
  message: Link2,
  siret: Flag,
  rna: Users,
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

// ─── Verdict SIRET/SIREN ──────────────────────────────────────────────────
//
// Réduit les vérifications (Luhn, registre SIRENE, correspondance du nom)
// à une seule réponse directe : bon et appartient bien à l'entreprise citée,
// ou signe de vol/usurpation. C'est la question que pose l'utilisateur —
// le score générique de VerdictBanner ne la répond pas explicitement.

type SiretVerdictTone = 'success' | 'warning' | 'danger';

interface SiretVerdict {
  readonly tone: SiretVerdictTone;
  readonly title: string;
  readonly detail: string;
}

function isNameMatchResult(value: unknown): value is NameMatchResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { level?: unknown }).level === 'string'
  );
}

function computeSiretVerdict(details: Record<string, unknown> | undefined): SiretVerdict | null {
  const luhnValid = typeof details?.luhnValid === 'boolean' ? details.luhnValid : null;
  if (luhnValid === null) return null;

  if (!luhnValid) {
    return {
      tone: 'danger',
      title: 'Numéro invalide',
      detail:
        "Ce numéro ne passe pas la vérification mathématique (Luhn) — c'est très probablement un faux numéro inventé de toutes pièces.",
    };
  }

  const inseeChecked = details?.inseeChecked === true;
  if (!inseeChecked) {
    return {
      tone: 'warning',
      title: 'Vérification officielle impossible pour le moment',
      detail:
        "Le format est mathématiquement valide, mais la vérification auprès du registre SIRENE a échoué. Vérifiez manuellement sur annuaire-entreprises.data.gouv.fr avant de faire confiance à ce numéro.",
    };
  }

  const inseeExists = details?.inseeExists === true;
  if (!inseeExists) {
    return {
      tone: 'danger',
      title: "Ce numéro n'existe pas",
      detail:
        "Introuvable dans le registre officiel SIRENE. C'est très probablement un faux numéro ou une usurpation d'identité — ne payez rien.",
    };
  }

  const companyName = typeof details?.companyName === 'string' ? details.companyName : undefined;
  const nameMatch = isNameMatchResult(details?.nameMatch) ? details.nameMatch : null;

  if (nameMatch?.level === 'mismatch') {
    return {
      tone: 'danger',
      title: `Ce n'est pas ${nameMatch.claimedName}`,
      detail: `Ce numéro appartient réellement à "${nameMatch.officialName}", pas à "${nameMatch.claimedName}". Usurpation d'identité probable — ne payez rien et vérifiez votre interlocuteur.`,
    };
  }

  const inseeActive = details?.inseeActive === true;
  if (!inseeActive) {
    return {
      tone: 'warning',
      title: 'Entreprise fermée ou radiée',
      detail: `Ce numéro existe${companyName !== undefined ? ` (${companyName})` : ''}, mais l'entreprise est inactive. Un escroc pourrait s'en servir pour paraître légitime.`,
    };
  }

  if (nameMatch?.level === 'partial') {
    return {
      tone: 'warning',
      title: 'Correspondance partielle avec le nom fourni',
      detail: nameMatch.message,
    };
  }

  return {
    tone: 'success',
    title:
      companyName !== undefined
        ? `SIRET/SIREN valide — appartient bien à ${companyName}`
        : 'SIRET/SIREN valide',
    detail:
      nameMatch?.level === 'exact' || nameMatch?.level === 'close'
        ? nameMatch.message
        : 'Ce numéro correspond à une entreprise active et bien enregistrée dans le registre officiel SIRENE.',
  };
}

function SiretVerdictAlert({
  details,
}: Readonly<{ details: Record<string, unknown> | undefined }>): React.JSX.Element | null {
  const verdict = computeSiretVerdict(details);
  if (verdict === null) return null;
  return (
    <Alert tone={verdict.tone} title={verdict.title}>
      {verdict.detail}
    </Alert>
  );
}

interface CompanyInfo {
  readonly siren: string | undefined;
  readonly name: string;
  readonly address: string | undefined;
  readonly legalForm: string | undefined;
  readonly creationDate: string | undefined;
}

function extractCompanyInfo(details: Record<string, unknown> | undefined): CompanyInfo | null {
  const name = typeof details?.companyName === 'string' ? details.companyName : undefined;
  if (name === undefined) return null;
  const siretExtracted =
    typeof details?.siretExtracted === 'string' ? details.siretExtracted : undefined;
  return {
    siren: siretExtracted?.slice(0, 9),
    name,
    address: typeof details?.companyAddress === 'string' ? details.companyAddress : undefined,
    legalForm: typeof details?.legalForm === 'string' ? details.legalForm : undefined,
    creationDate: typeof details?.creationDate === 'string' ? details.creationDate : undefined,
  };
}

// Coordonnées publiques (registre SIRENE) de l'entreprise réellement titulaire
// du numéro — utile pour contacter et prévenir une entreprise dont l'identité
// circule dans une arnaque, ou pour vérifier soi-même son interlocuteur.
function SiretCompanyInfoPanel({
  details,
}: Readonly<{ details: Record<string, unknown> | undefined }>): React.JSX.Element | null {
  const info = extractCompanyInfo(details);
  if (info === null) return null;

  const fields: Array<{ label: string; value: string }> = [];
  if (info.siren !== undefined) fields.push({ label: 'SIREN', value: info.siren });
  if (info.legalForm !== undefined) fields.push({ label: 'Forme juridique', value: info.legalForm });
  if (info.address !== undefined) fields.push({ label: 'Siège social', value: info.address });
  if (info.creationDate !== undefined) {
    fields.push({
      label: 'Création',
      value: new Date(info.creationDate).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-3 text-sm font-semibold text-slate-700">
        Entreprise dans le registre SIRENE
      </p>
      <p className="mb-2 text-base font-bold text-slate-900">{info.name}</p>
      {fields.length > 0 ? (
        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.label} className="flex gap-2">
              <dt className="w-28 shrink-0 text-slate-500">{f.label}</dt>
              <dd className="text-slate-800">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

// ─── Verdict RNA (associations) ──────────────────────────────────────────
//
// Même logique que le verdict SIRET/SIREN, adaptée aux associations : le RNA
// n'a pas de clé de contrôle mathématique (pas de Luhn), donc le premier
// signal disponible est directement l'existence dans le registre officiel.

function computeRnaVerdict(details: Record<string, unknown> | undefined): SiretVerdict | null {
  const rnaExtracted = typeof details?.rnaExtracted === 'string' ? details.rnaExtracted : null;
  if (rnaExtracted === null) return null;

  const govChecked = details?.govChecked === true;
  if (!govChecked) {
    return {
      tone: 'warning',
      title: 'Vérification officielle impossible pour le moment',
      detail:
        "La vérification auprès du Répertoire National des Associations a échoué. Vérifiez manuellement sur annuaire-entreprises.data.gouv.fr avant de faire confiance à ce numéro.",
    };
  }

  const govExists = details?.govExists === true;
  if (!govExists) {
    return {
      tone: 'danger',
      title: "Ce numéro n'existe pas",
      detail:
        "Introuvable dans le Répertoire National des Associations. C'est très probablement un faux numéro ou une usurpation d'identité — ne faites aucun don.",
    };
  }

  const associationName =
    typeof details?.associationName === 'string' ? details.associationName : undefined;
  const nameMatch = isNameMatchResult(details?.nameMatch) ? details.nameMatch : null;

  if (nameMatch?.level === 'mismatch') {
    return {
      tone: 'danger',
      title: `Ce n'est pas ${nameMatch.claimedName}`,
      detail: `Ce numéro appartient réellement à "${nameMatch.officialName}", pas à "${nameMatch.claimedName}". Usurpation d'identité probable — ne faites aucun don et vérifiez votre interlocuteur.`,
    };
  }

  const govActive = details?.govActive === true;
  if (!govActive) {
    return {
      tone: 'warning',
      title: 'Association dissoute',
      detail: `Ce numéro existe${associationName !== undefined ? ` (${associationName})` : ''}, mais l'association est dissoute (radiée). Un escroc pourrait s'en servir pour paraître légitime.`,
    };
  }

  if (nameMatch?.level === 'partial') {
    return {
      tone: 'warning',
      title: 'Correspondance partielle avec le nom fourni',
      detail: nameMatch.message,
    };
  }

  return {
    tone: 'success',
    title:
      associationName !== undefined
        ? `RNA valide — appartient bien à ${associationName}`
        : 'RNA valide',
    detail:
      nameMatch?.level === 'exact' || nameMatch?.level === 'close'
        ? nameMatch.message
        : 'Ce numéro correspond à une association active et bien enregistrée dans le Répertoire National des Associations.',
  };
}

function RnaVerdictAlert({
  details,
}: Readonly<{ details: Record<string, unknown> | undefined }>): React.JSX.Element | null {
  const verdict = computeRnaVerdict(details);
  if (verdict === null) return null;
  return (
    <Alert tone={verdict.tone} title={verdict.title}>
      {verdict.detail}
    </Alert>
  );
}

function extractAssociationInfo(details: Record<string, unknown> | undefined): CompanyInfo | null {
  const name = typeof details?.associationName === 'string' ? details.associationName : undefined;
  if (name === undefined) return null;
  return {
    siren: undefined,
    name,
    address: typeof details?.associationAddress === 'string' ? details.associationAddress : undefined,
    legalForm: typeof details?.legalForm === 'string' ? details.legalForm : undefined,
    creationDate: typeof details?.creationDate === 'string' ? details.creationDate : undefined,
  };
}

function RnaCompanyInfoPanel({
  details,
}: Readonly<{ details: Record<string, unknown> | undefined }>): React.JSX.Element | null {
  const info = extractAssociationInfo(details);
  if (info === null) return null;

  const fields: Array<{ label: string; value: string }> = [];
  if (info.legalForm !== undefined) fields.push({ label: 'Forme juridique', value: info.legalForm });
  if (info.address !== undefined) fields.push({ label: 'Siège social', value: info.address });
  if (info.creationDate !== undefined) {
    fields.push({
      label: 'Création',
      value: new Date(info.creationDate).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-3 text-sm font-semibold text-slate-700">
        Association dans le Répertoire National des Associations
      </p>
      <p className="mb-2 text-base font-bold text-slate-900">{info.name}</p>
      {fields.length > 0 ? (
        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.label} className="flex gap-2">
              <dt className="w-28 shrink-0 text-slate-500">{f.label}</dt>
              <dd className="text-slate-800">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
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

        {/* Réponse directe : bon, appartient bien à l'entreprise citée, ou vol */}
        {result.inputType === 'siret' ? (
          <>
            <SiretVerdictAlert details={result.regex.details} />
            <SiretCompanyInfoPanel details={result.regex.details} />
          </>
        ) : null}
        {result.inputType === 'rna' ? (
          <>
            <RnaVerdictAlert details={result.regex.details} />
            <RnaCompanyInfoPanel details={result.regex.details} />
          </>
        ) : null}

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
                    className="h-full w-full origin-left rounded-full bg-signal-500 transition-transform duration-700 ease-out"
                    style={{ transform: `scaleX(${Math.max(0, Math.min(100, ai.confidence)) / 100})` }}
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

        {/* Pièces jointes analysées : liens et image */}
        <AttachmentsPanel result={result} />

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

/**
 * Liens et image joints à l'analyse (email/message), analysés indépendamment
 * du texte principal côté API. Sans cette section, l'utilisateur qui joint un
 * lien ou une capture d'écran n'a aucune preuve qu'ils ont bien été pris en
 * compte dans le verdict.
 */
function AttachmentsPanel({
  result,
}: Readonly<{ result: AnalysisResultLike }>): React.JSX.Element | null {
  const links = result.linkAnalysis ?? [];
  const image = result.imageAnalysis;

  if (links.length === 0 && !image) return null;

  return (
    <section
      aria-labelledby="attachments-heading"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <h4
        id="attachments-heading"
        className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"
      >
        <Link2 className="h-5 w-5 text-brand-600" aria-hidden="true" />
        Liens et image joints
      </h4>

      <div className="space-y-3">
        {links.map((l) => (
          <div
            key={l.url}
            className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3"
          >
            <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-xs text-slate-700">{l.url}</p>
              <p className="mt-1 text-xs text-slate-500">{l.recommendation}</p>
            </div>
            <Badge tone={RISK_BADGE_TONE[l.risk as AnalysisResultLike['risk']] ?? 'neutral'}>
              {l.risk}
            </Badge>
          </div>
        ))}

        {image ? (
          <div className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3">
            <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-700">Image jointe</p>
              {image.extractedText ? (
                <p className="mt-1 line-clamp-3 text-xs text-slate-500">
                  Texte détecté : « {image.extractedText} »
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Aucun texte détecté dans l&apos;image.</p>
              )}
            </div>
            <Badge tone={RISK_BADGE_TONE[image.risk as AnalysisResultLike['risk']] ?? 'neutral'}>
              {image.risk}
            </Badge>
          </div>
        ) : null}
      </div>
    </section>
  );
}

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
