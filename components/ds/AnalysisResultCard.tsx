// Résultat : observations et actions prioritaires, détails techniques sur demande.

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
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
  User,
  Users,
} from 'lucide-react';
// Import direct des modules frères, jamais via le barrel './index' : celui-ci
// réexporte ce fichier, et la boucle qui en résulte fait tourner Turbopack
// indéfiniment sur toute page qui monte ce composant.
import { RiskGauge } from '@/components/ds/RiskGauge';
import { SignalTimeline, type Signal } from '@/components/ds/SignalTimeline';
import { ActionPlan, type ActionStep } from '@/components/ds/ActionPlan';
import { Alert, Badge, CardBody } from '@/components/ds/primitives';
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
  readonly reviewMethod?: "local" | "ollama" | "fallback";
  readonly clefSolicitation?: true;
  risk: 'uncertain' | 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';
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
  uncertain: 'warning',
  safe: 'success',
  low: 'neutral',
  suspicious: 'warning',
  dangerous: 'danger',
  critical: 'danger',
};

const ATTACHMENT_RISK_LABEL: Record<AnalysisResultLike['risk'], string> = {
  uncertain: 'Impossible de conclure',
  safe: 'Aucun signal détecté',
  low: 'Risque faible',
  suspicious: 'Suspect',
  dangerous: 'Dangereux',
  critical: 'Risque critique',
};

function attachmentRisk(risk: string): AnalysisResultLike['risk'] {
  return Object.prototype.hasOwnProperty.call(ATTACHMENT_RISK_LABEL, risk)
    ? risk as AnalysisResultLike['risk']
    : 'uncertain';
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

const RESULT_NOTICE: Record<AnalysisResultLike['risk'], { title: string; description: string; tone: string }> = {
  "uncertain": {
    "title": "Impossible de conclure",
    "description": "Les indices disponibles ne suffisent pas pour évaluer ce contenu. Vérifiez la demande par un autre moyen avant de payer ou de communiquer un code.",
    "tone": "border-amber-200 bg-amber-50 text-amber-950"
  },
  "safe": {
    "title": "Aucun signe d’arnaque détecté",
    "description": "Ce résultat ne garantit pas la fiabilité du contenu. Vérifiez toute demande d’argent ou de données par un autre moyen.",
    "tone": "border-brand-200 bg-brand-50 text-brand-950"
  },
  "low": {
    "title": "Quelques signes à vérifier",
    "description": "Si la demande concerne un paiement, un mot de passe ou un code, vérifiez directement auprès de l’organisme.",
    "tone": "border-amber-200 bg-amber-50 text-amber-950"
  },
  "suspicious": {
    "title": "Contenu suspect",
    "description": "Plusieurs signes justifient une vérification indépendante avant d’agir.",
    "tone": "border-amber-300 bg-amber-50 text-amber-950"
  },
  "dangerous": {
    "title": "Arnaque probable",
    "description": "Ne cliquez pas sur les liens et ne suivez pas les instructions reçues.",
    "tone": "border-red-300 bg-red-50 text-red-950"
  },
  "critical": {
    "title": "Risque élevé d’arnaque",
    "description": "Ne cliquez pas, ne répondez pas et n’effectuez aucun paiement.",
    "tone": "border-red-300 bg-red-50 text-red-950"
  }
};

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
  if (/signal|signaler|d[eé]poser/.test(lower)) {
    return {
      label: 'Faire un signalement sur PHAROS',
      href: 'https://www.internet-signalement.gouv.fr/PharosS1/',
      external: true,
      icon: Flag,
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
  ];
  if (result.clefSolicitation === true) {
    signals.push({ kind: "ai", severity: "warn", label: "Clef 2 : possible demande de paiement, de code ou d’identifiants. À vérifier manuellement." });
  }
  const steps = actionsToSteps(result.recommendation, result.actions);
  const titleId = React.useId();
  const urgent = result.risk === 'dangerous' || result.risk === 'critical';
  const notice = RESULT_NOTICE[result.risk];
  const firstObservation = result.regex.triggers?.find((trigger) => trigger.description?.trim())
    ?.description?.trim().slice(0, 240);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-[#fffdf8]" aria-labelledby={titleId}>
      <CardBody className="space-y-5 p-4 sm:p-7">
        <section role={urgent ? 'alert' : 'status'} className={`rounded-2xl border p-4 sm:p-5 ${notice.tone}`}>
          <p className="mb-1 text-sm font-semibold">Ce que nous avons repéré</p>
          <h3 id={titleId} className="text-xl font-bold leading-tight text-inherit sm:text-2xl">
            {result.risk === "uncertain" && result.reviewMethod === "local" && result.score < 30
              ? "Analyse locale sans alerte majeure" : notice.title}
          </h3>
          <p className="mt-2 text-base">{notice.description}</p>
          {result.reviewMethod && (
            <p className="mt-2 text-sm">
              {result.reviewMethod === "ollama" ? "Texte examiné par les règles locales et l’IA."
                : result.reviewMethod === "fallback" ? "Réponse de l’IA indisponible. Seules les règles locales ont été utilisées pour le texte."
                : "Contenu vérifié par les règles locales."}
            </p>
          )}
          {firstObservation ? <p className="mt-2 break-words text-base"><strong>Indice relevé :</strong> {firstObservation}</p> : null}
          {signals.length ? <p className="mt-2 text-sm font-semibold">{signals.length} {signals.length === 1 ? 'signal dans les détails' : 'signaux dans les détails'}</p> : null}
        </section>

        {result.inputType === 'siret' ? <SiretVerdictAlert details={result.regex.details} /> : null}
        {result.inputType === 'rna' ? <RnaVerdictAlert details={result.regex.details} /> : null}
        <ActionPlan steps={steps} title="Que faire maintenant" className="border-brand-100 bg-white" />
        <Link href="/deja-clique" className="inline-flex min-h-11 items-center gap-2 rounded text-sm font-semibold text-brand-800 underline underline-offset-4 hover:text-brand-950">
          J’ai déjà cliqué ou payé <ArrowRight className="size-4" aria-hidden="true" />
        </Link>

        <details className="group rounded-xl border border-slate-200 bg-white">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl px-4 font-semibold text-slate-900">
            <ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /> Voir les détails
          </summary>
          <div className="space-y-4 border-t border-slate-200 p-4 sm:p-5">
            <MetadataPanel result={result} />
            {result.risk !== 'uncertain' ? (
              <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4">
                <RiskGauge score={result.score} level={result.risk} />
                <p className="mt-2 text-sm text-slate-700">Indice de risque, pas une probabilité d’arnaque ni une preuve de fiabilité.</p>
              </div>
            ) : null}
            {result.scamTypes.length ? (
              <ul aria-label="Catégories identifiées" className="flex flex-wrap gap-2">
                {result.scamTypes.map((category) => <li key={category}><Badge tone="neutral">{category}</Badge></li>)}
              </ul>
            ) : null}
            {signals.length ? (
              <section>
                <h4 className="mb-2 text-base font-semibold">Signaux détectés</h4>
                <SignalTimeline signals={signals} />
              </section>
            ) : null}
            <AttachmentsPanel result={result} />
            {result.inputType === 'siret' ? <SiretCompanyInfoPanel details={result.regex.details} /> : null}
            {result.inputType === 'rna' ? <RnaCompanyInfoPanel details={result.regex.details} /> : null}
            {result.ai ? (
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="mb-2 flex items-center gap-2 text-base font-semibold">
                  <Bot className="size-4" aria-hidden="true" /> Contribution de l’IA
                </h4>
                <p className="text-base text-slate-700">L’IA a contribué à l’analyse. Suivez les consignes vérifiables du plan d’action ci-dessus.</p>
              </section>
            ) : null}
            <MetadataFooter result={result} />
            <button type="button" onClick={onCopy}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-900 hover:bg-slate-50">
              <Clipboard className="size-4" aria-hidden="true" /> {copied ? 'Copié !' : 'Copier le résultat'}
            </button>
          </div>
        </details>
      </CardBody>
    </section>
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
            className="flex flex-wrap items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3"
          >
            <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="break-all font-mono text-sm text-slate-800">{l.url}</p>
              <p className="mt-1 text-base text-slate-700">{l.recommendation}</p>
            </div>
            <Badge tone={RISK_BADGE_TONE[attachmentRisk(l.risk)]}>
              {ATTACHMENT_RISK_LABEL[attachmentRisk(l.risk)]}
            </Badge>
          </div>
        ))}

        {image ? (
          <div className="flex flex-wrap items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3">
            <ImageIcon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-slate-800">Image jointe</p>
              {image.extractedText ? (
                <p className="mt-1 break-words text-base text-slate-700">
                  Texte détecté : « {image.extractedText} »
                </p>
              ) : (
                <p className="mt-1 text-base text-slate-700">Aucun texte détecté dans l&apos;image.</p>
              )}
            </div>
            <Badge tone={RISK_BADGE_TONE[attachmentRisk(image.risk)]}>
              {ATTACHMENT_RISK_LABEL[attachmentRisk(image.risk)]}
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
