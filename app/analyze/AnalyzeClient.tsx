  'use client';

  /**
   * @file src/app/analyze/page.tsx
   * Composant principal de la page d'analyse anti-arnaque.
   *
   * v2 — améliorations :
   *  - Bandeau 33700 plus visible, avec bouton "Transférer maintenant"
   *  - Badge "Analysé par IA" sur le résultat quand l'IA a guidé le verdict
   *  - Indication du mode de scoring utilisé (IA / mixte / regex)
   *  - PhoneScamReportNotice étendu aux SMS suspects détectés dans n'importe quel type
   */

  import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
  import { MainLayout } from '@/components/layout';
  import { Button, TextArea, Select, Input } from '@/components/ui';
  import type { AnalysisResult, AnalyzableType, AnalysisContextFields } from '@/lib/analyzer';

  // ─── Types ────────────────────────────────────────────────────────────────────

  type AnalysisStatus = 'idle' | 'loading' | 'success' | 'error';
  type RiskLevel = 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';
  type NameMatchLevel = 'exact' | 'close' | 'partial' | 'mismatch' | 'unchecked';

  interface LinkEntry {
    readonly id: string;
    readonly value: string;
  }

  interface EnrichedFields {
    claimedIdentity?: string;
    actionRequested?: string;
    urgencyLevel?: string;
    howReceived?: string;
    mentionsMoney?: boolean;
    asksForSecrecy?: boolean;
    userComment?: string;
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
    linkAnalysis?: LinkAnalysisItem[];
  };

  interface SiretDetails {
    luhnValid?: boolean;
    siretExtracted?: string;
    inseeChecked?: boolean;
    inseeExists?: boolean;
    inseeActive?: boolean;
    companyName?: string;
    companyAddress?: string;
    creationDate?: string;
    nameMatch?: NameMatchData;
  }

  interface ApiSuccessResponse {
    success: true;
    data: ExtendedResult;
  }

  interface ApiErrorResponse {
    success: false;
    error?: string;
  }

  type ApiResponse = ApiSuccessResponse | ApiErrorResponse;

  // ─── Constantes ───────────────────────────────────────────────────────────────

  const ANALYSIS_TYPES: ReadonlyArray<{
    value: AnalyzableType | 'auto';
    label: string;
    icon: string;
    description: string;
  }> = [
    { value: 'url',     icon: '🔗', label: 'Un lien internet', description: 'http://, https://…' },
    { value: 'email',   icon: '📧', label: 'Un email',         description: 'Message reçu par email' },
    { value: 'message', icon: '💬', label: 'Un message',       description: 'Facebook, WhatsApp, SMS…' },
    { value: 'phone',   icon: '📞', label: 'Un numéro',        description: 'Numéro de téléphone suspect' },
    { value: 'siret',   icon: '🏢', label: 'Un SIRET',         description: "Numéro d'entreprise français" },
    { value: 'text',    icon: '📝', label: 'Autre chose',      description: 'Texte, pub, courrier…' },
  ];

  const SCAM_TYPE_LABELS: Readonly<Record<string, string>> = {
    'phishing':           'Tentative de vol de mot de passe',
    'fake-website':       'Faux site internet',
    'scam-call':          'Appel frauduleux',
    'investment':         "Arnaque à l'investissement",
    'romance':            'Arnaque sentimentale',
    'social-engineering': 'Manipulation psychologique',
    'tech-support':       'Faux support informatique',
    'fake-delivery':      'Faux avis de colis',
    'brouteur':           'Arnaque africaine',
    'lottery':            'Fausse loterie',
    'crypto-scam':        'Arnaque cryptomonnaie',
    'impersonation':      "Usurpation d'identité ou fausse entreprise",
  };

  const PLATFORM_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
    { value: '',          label: '-- Choisir --' },
    { value: 'Facebook',  label: 'Facebook' },
    { value: 'Instagram', label: 'Instagram' },
    { value: 'WhatsApp',  label: 'WhatsApp' },
    { value: 'Telegram',  label: 'Telegram' },
    { value: 'SMS',       label: 'SMS (texto)' },
    { value: 'Email',     label: 'Email' },
    { value: 'Tinder',    label: 'Tinder / site de rencontre' },
    { value: 'Leboncoin', label: 'Leboncoin' },
    { value: 'LinkedIn',  label: 'LinkedIn' },
    { value: 'Autre',     label: 'Autre' },
  ];

  const URGENCY_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
    { value: '',         label: '-- Choisir --' },
    { value: 'urgent',   label: 'Oui, très urgent ("faites vite !")' },
    { value: 'moderate', label: 'Un peu pressé' },
    { value: 'none',     label: "Pas d'urgence mentionnée" },
  ];

  const ACTION_REQUESTED_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
    { value: '',             label: '-- Choisir --' },
    { value: 'click-link',   label: 'Cliquer sur un lien' },
    { value: 'call-back',    label: 'Rappeler un numéro' },
    { value: 'pay-money',    label: "Payer de l'argent" },
    { value: 'give-info',    label: 'Donner des informations personnelles' },
    { value: 'install-app',  label: 'Installer une application' },
    { value: 'send-code',    label: 'Envoyer un code reçu par SMS' },
    { value: 'other',        label: 'Autre action demandée' },
    { value: 'none',         label: 'Aucune action demandée' },
  ];

  const CLAIMED_IDENTITY_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
    { value: '',              label: '-- Choisir --' },
    { value: 'bank',          label: 'Ma banque' },
    { value: 'government',    label: 'Administration / gouvernement' },
    { value: 'police',        label: 'Police / gendarmerie' },
    { value: 'laposte',       label: 'La Poste / livreur' },
    { value: 'tech-company',  label: 'Microsoft, Apple, Google…' },
    { value: 'edf-utilities', label: 'EDF, opérateur téléphonique…' },
    { value: 'health',        label: 'Sécurité sociale / assurance' },
    { value: 'amazon',        label: 'Amazon / e-commerce' },
    { value: 'unknown-person',label: 'Une personne inconnue' },
    { value: 'known-person',  label: "Quelqu'un que je connais" },
    { value: 'other',         label: 'Autre' },
    { value: 'none',          label: "Pas d'identité revendiquée" },
  ];

  const HOW_RECEIVED_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
    { value: '',             label: '-- Choisir --' },
    { value: 'unsolicited',  label: 'Sans rien demander (spontané)' },
    { value: 'after-action', label: 'Après une action de ma part' },
    { value: 'expected',     label: "Je l'attendais (commande, rdv…)" },
  ];

  const URL_SOURCE_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
    { value: '',            label: '-- Choisir --' },
    { value: 'email',       label: 'Dans un email' },
    { value: 'sms',         label: 'Dans un SMS' },
    { value: 'social',      label: 'Sur les réseaux sociaux' },
    { value: 'qr-code',     label: 'Via un QR code' },
    { value: 'found-online',label: 'Trouvé en naviguant' },
    { value: 'ad',          label: 'Dans une publicité' },
    { value: 'other',       label: 'Autre' },
  ];

  /**
   * Niveaux de risque qui déclenchent l'affichage de l'encart 33700.
   * On affiche l'encart dès "suspicious" pour encourager le signalement préventif.
   */
  const RISKY_LEVELS = new Set<RiskLevel>(['suspicious', 'dangerous', 'critical']);

  /**
   * Types d'arnaque liés aux SMS/appels frauduleux qui justifient l'encart 33700,
   * même si le type d'analyse n'est pas "phone" (ex : SMS analysé comme "message").
   */
  const SMS_RELATED_SCAM_TYPES = new Set([
    'scam-call',
    'fake-delivery',
    'social-engineering',
    'impersonation',
  ]);

  // ─── Config d'affichage ───────────────────────────────────────────────────────

  type DisplayConfig = { icon: string; cls: string; label: string };

  const RISK_CONFIG: Readonly<Record<string, DisplayConfig>> = {
    safe:       { label: 'Semble sûr',     icon: '✅', cls: 'bg-green-100 text-green-900 border-green-200' },
    low:        { label: 'Risque faible',  icon: '🟡', cls: 'bg-yellow-100 text-yellow-900 border-yellow-200' },
    suspicious: { label: 'Suspect',        icon: '⚠️', cls: 'bg-orange-100 text-orange-900 border-orange-200' },
    dangerous:  { label: 'Dangereux',      icon: '🚫', cls: 'bg-red-100 text-red-900 border-red-200' },
    critical:   { label: 'Très dangereux', icon: '🚨', cls: 'bg-red-100 text-red-900 border-red-300' },
  };

  const RISK_LINK_COLORS: Readonly<Record<string, string>> = {
    safe:       'bg-green-50 border-green-200 text-green-900',
    low:        'bg-yellow-50 border-yellow-200 text-yellow-900',
    suspicious: 'bg-orange-50 border-orange-200 text-orange-900',
    dangerous:  'bg-red-50 border-red-200 text-red-900',
    critical:   'bg-red-50 border-red-300 text-red-900',
  };

  const RISK_LINK_ICONS: Readonly<Record<string, string>> = {
    safe: '✅', low: '⚠️', suspicious: '⚠️', dangerous: '🚫', critical: '🚫',
  };

  const NAME_MATCH_CONFIG: Readonly<Record<string, DisplayConfig>> = {
    exact:     { icon: '✅', cls: 'bg-green-50 border-green-300 text-green-900',    label: 'Correspondance exacte' },
    close:     { icon: '✅', cls: 'bg-green-50 border-green-200 text-green-800',    label: 'Très proche' },
    partial:   { icon: '⚠️', cls: 'bg-orange-50 border-orange-300 text-orange-900', label: 'Correspondance partielle — à vérifier' },
    mismatch:  { icon: '🚨', cls: 'bg-red-50 border-red-400 text-red-900',          label: 'Nom différent — usurpation probable' },
    unchecked: { icon: 'ℹ️', cls: 'bg-slate-50 border-slate-200 text-slate-700',    label: 'Non vérifié' },
  };

  const NAME_MATCH_BAR_COLOR: Readonly<Record<NameMatchLevel, string>> = {
    exact:     'bg-green-500',
    close:     'bg-green-500',
    partial:   'bg-orange-400',
    mismatch:  'bg-red-500',
    unchecked: 'bg-slate-300',
  };

  const CONTEXT_FIELD_LABELS: Partial<Record<keyof AnalysisContextFields, string>> = {
    senderName:     'Expéditeur',
    senderEmail:    'Email expéditeur',
    recipientEmail: 'Email destinataire',
    senderPhone:    'Numéro',
    platform:       'Application',
    subject:        'Objet',
  };

  // ─── Type guards ──────────────────────────────────────────────────────────────

  function isApiResponse(value: unknown): value is ApiResponse {
    return typeof value === 'object' && value !== null && 'success' in value;
  }

  function isNameMatchData(value: unknown): value is NameMatchData {
    if (typeof value !== 'object' || value === null) return false;
    const v = value as Record<string, unknown>;
    return (
      typeof v['level']        === 'string' &&
      typeof v['officialName'] === 'string' &&
      typeof v['claimedName']  === 'string' &&
      typeof v['similarity']   === 'number' &&
      typeof v['message']      === 'string'
    );
  }

  function isSiretDetails(value: unknown): value is SiretDetails {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  function isRiskLevel(value: string): value is RiskLevel {
    return value in RISK_CONFIG;
  }

  // ─── Helpers métier ───────────────────────────────────────────────────────────

  /**
   * Détermine si l'encart 33700 doit être affiché.
   * Critères :
   *  - Type phone ou message, OU
   *  - Type texte/auto avec un type d'arnaque SMS-compatible (ex : fake-delivery par SMS)
   * ET le risque est au moins "suspicious".
   */
  function shouldShow33700(result: ExtendedResult): boolean {
    if (!isRiskLevel(result.risk)) return false;
    if (!RISKY_LEVELS.has(result.risk as RiskLevel)) return false;

    // Types directement liés aux SMS/appels
    if (result.inputType === 'phone' || result.inputType === 'message') return true;

    // Autres types : on vérifie si un type d'arnaque SMS-compatible est présent
    return result.scamTypes.some((t) => SMS_RELATED_SCAM_TYPES.has(t));
  }

  /**
   * Détermine le "mode scoring" pour l'affichage dans l'interface.
   * Basé sur la confiance de l'IA.
   */
  function getScoringMode(
    result: ExtendedResult,
  ): 'ai-led' | 'mixed' | 'regex-led' {
    const confidence = result.ai?.confidence ?? 0;
    if (confidence >= 70) return 'ai-led';
    if (confidence >= 30) return 'mixed';
    return 'regex-led';
  }

  function buildEnrichedContext(params: {
    analysisType: AnalyzableType | 'auto';
    contextFields: AnalysisContextFields;
    enrichedFields: EnrichedFields;
    mainValue: string;
    emailLinks: LinkEntry[];
  }): string {
    const { analysisType, enrichedFields, mainValue } = params;
    const parts: string[] = [];

    if (enrichedFields.claimedIdentity) {
      const label = CLAIMED_IDENTITY_OPTIONS.find(
        (o) => o.value === enrichedFields.claimedIdentity,
      )?.label;
      parts.push(`L'expéditeur prétend être : ${label ?? enrichedFields.claimedIdentity}`);
    }

    if (enrichedFields.actionRequested) {
      const label = ACTION_REQUESTED_OPTIONS.find(
        (o) => o.value === enrichedFields.actionRequested,
      )?.label;
      parts.push(`Action demandée à la victime : ${label ?? enrichedFields.actionRequested}`);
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
      parts.push(`Comment le message a été reçu : ${label ?? enrichedFields.howReceived}`);
    }

    if (enrichedFields.mentionsMoney !== undefined) {
      parts.push(`Mention d'argent / gain : ${enrichedFields.mentionsMoney ? 'OUI' : 'NON'}`);
    }

    if (enrichedFields.asksForSecrecy !== undefined) {
      parts.push(`Demande de garder le secret : ${enrichedFields.asksForSecrecy ? 'OUI' : 'NON'}`);
    }

    if (analysisType === 'phone' && mainValue.trim()) {
      parts.push(`Texte du SMS accompagnant l'appel :\n${mainValue.trim()}`);
    }

    if (enrichedFields.userComment?.trim()) {
      parts.push(`Note de l'utilisateur :\n${enrichedFields.userComment.trim()}`);
    }

    return parts.join('\n\n');
  }

  function useClipboard(timeoutMs = 2000): { copied: boolean; copy: (text: string) => void } {
    const [copied, setCopied] = useState(false);
    const copy = useCallback(
      (text: string) => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => { setCopied(false); }, timeoutMs);
        });
      },
      [timeoutMs],
    );
    return { copied, copy };
  }

  // ─── Composants UI partagés ───────────────────────────────────────────────────

  function FormField({
    label, htmlFor, hint, required, badge, children,
  }: Readonly<{
    label: string;
    htmlFor: string;
    hint?: string;
    required?: boolean;
    badge?: string;
    children: React.ReactNode;
  }>) {
    return (
      <div className="space-y-2">
        <label htmlFor={htmlFor} className="block text-lg font-semibold text-slate-900">
          {label}
          {required === true && (
            <span className="ml-2 text-base font-normal text-slate-500">(obligatoire)</span>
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
  }

  function PrecisionPanel({
    children, defaultOpen = false,
  }: Readonly<{ children: React.ReactNode; defaultOpen?: boolean }>) {
    const [open, setOpen] = useState(defaultOpen);
    const toggle = useCallback(() => { setOpen((o) => !o); }, []);

    return (
      <div className="border-2 border-orange-200 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={toggle}
          className="w-full flex items-center justify-between px-5 py-4 bg-orange-50 hover:bg-orange-100 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl" aria-hidden="true">🎯</span>
            <div>
              <p className="text-base font-bold text-orange-900">
                Améliorer la précision de l&apos;analyse
              </p>
              <p className="text-sm text-orange-600">
                Quelques questions rapides pour un meilleur résultat
              </p>
            </div>
          </div>
          <span
            className={`text-orange-600 text-xl font-bold transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          >
            ▾
          </span>
        </button>
        {open && <div className="p-5 bg-white space-y-5">{children}</div>}
      </div>
    );
  }

  function BooleanToggle({
    id, label, hint, value, onChange,
  }: Readonly<{
    id: string;
    label: string;
    hint?: string;
    value: boolean | undefined;
    onChange: (v: boolean) => void;
  }>) {
    return (
      <div className="flex items-start gap-4">
        <div className="flex gap-2 shrink-0 pt-0.5">
          {([true, false] as const).map((v) => (
            <button
              key={String(v)}
              type="button"
              onClick={() => { onChange(v); }}
              className={[
                'px-4 py-2 text-sm font-bold rounded-xl border-2 transition-all',
                value === v
                  ? 'bg-orange-500 border-orange-500 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-orange-300',
              ].join(' ')}
            >
              {v ? 'Oui' : 'Non'}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor={id} className="block text-base font-semibold text-slate-800">
            {label}
          </label>
          {hint !== undefined && <p className="text-sm text-slate-500 mt-0.5">{hint}</p>}
        </div>
      </div>
    );
  }

  function CommonEnrichedFields({
    fields, onChange,
  }: Readonly<{
    fields: EnrichedFields;
    onChange: (k: keyof EnrichedFields, v: string | boolean) => void;
  }>) {
    return (
      <>
        <FormField label="L'expéditeur prétend être…" htmlFor="claimed-identity" hint="Qui dit-il être ? Cela aide beaucoup l'analyse.">
          <Select id="claimed-identity" value={fields.claimedIdentity ?? ''} onChange={(v) => { onChange('claimedIdentity', v); }} options={CLAIMED_IDENTITY_OPTIONS} />
        </FormField>
        <FormField label="Que vous demande-t-on de faire ?" htmlFor="action-requested">
          <Select id="action-requested" value={fields.actionRequested ?? ''} onChange={(v) => { onChange('actionRequested', v); }} options={ACTION_REQUESTED_OPTIONS} />
        </FormField>
        <FormField label="Y a-t-il un sentiment d'urgence ?" htmlFor="urgency-level">
          <Select id="urgency-level" value={fields.urgencyLevel ?? ''} onChange={(v) => { onChange('urgencyLevel', v); }} options={URGENCY_OPTIONS} />
        </FormField>
        <div className="space-y-4 pt-1">
          <BooleanToggle id="mentions-money" label="Il est question d'argent, de gain ou d'une récompense" hint={'Ex : "vous avez gagné", "remboursement de", "frais de dossier"…'} value={fields.mentionsMoney} onChange={(v) => { onChange('mentionsMoney', v); }} />
          <BooleanToggle id="asks-secrecy" label="On vous demande de garder ça secret ou de faire vite" hint={"Ex : \"n'en parlez à personne\", \"offre valable 24h\"…"} value={fields.asksForSecrecy} onChange={(v) => { onChange('asksForSecrecy', v); }} />
        </div>
        <FormField label="Avez-vous autre chose à ajouter ?" htmlFor="user-comment" hint="Tout détail qui vous semble important : contexte, sentiment, circonstances…">
          <TextArea id="user-comment" value={fields.userComment ?? ''} onChange={(v) => { onChange('userComment', v); }} rows={3} placeholder="Ex : J'avais passé une commande la semaine dernière…" hasError={false} />
        </FormField>
      </>
    );
  }

  // ─── Formulaires par type d'analyse ──────────────────────────────────────────

  function UrlForm({ value, onChange, hasError, enriched, onEnrichedChange }: Readonly<{
    value: string; onChange: (v: string) => void; hasError: boolean;
    enriched: EnrichedFields; onEnrichedChange: (k: keyof EnrichedFields, v: string | boolean) => void;
  }>) {
    return (
      <div className="space-y-6">
        <FormField label="Collez le lien ici" htmlFor="input-url" hint="Copiez l'adresse internet que vous avez reçue (commence souvent par http:// ou https://)" required>
          <Input id="input-url" value={value} onChange={onChange} placeholder="Exemple : https://www.site-suspect.com/offre" hasError={hasError} />
        </FormField>
        <FormField label="Où avez-vous trouvé ce lien ?" htmlFor="url-source" hint="Savoir d'où vient ce lien améliore considérablement l'analyse">
          <Select id="url-source" value={enriched.claimedIdentity ?? ''} onChange={(v) => { onEnrichedChange('claimedIdentity', v); }} options={URL_SOURCE_OPTIONS} />
        </FormField>
        <PrecisionPanel>
          <FormField label="Que vous demande ce lien de faire ?" htmlFor="url-action-requested">
            <Select id="url-action-requested" value={enriched.actionRequested ?? ''} onChange={(v) => { onEnrichedChange('actionRequested', v); }} options={ACTION_REQUESTED_OPTIONS} />
          </FormField>
          <BooleanToggle id="url-mentions-money" label="Il est question d'argent, de gain ou d'une récompense" value={enriched.mentionsMoney} onChange={(v) => { onEnrichedChange('mentionsMoney', v); }} />
          <FormField label="Remarque ou contexte supplémentaire" htmlFor="url-comment">
            <TextArea id="url-comment" value={enriched.userComment ?? ''} onChange={(v) => { onEnrichedChange('userComment', v); }} rows={2} placeholder="Tout détail utile…" hasError={false} />
          </FormField>
        </PrecisionPanel>
      </div>
    );
  }

  function EmailLinksField({ links, onChange }: Readonly<{ links: LinkEntry[]; onChange: (links: LinkEntry[]) => void }>) {
    const addLink    = useCallback(() => { onChange([...links, { id: crypto.randomUUID(), value: '' }]); }, [links, onChange]);
    const updateLink = useCallback((id: string, v: string) => { onChange(links.map((l) => (l.id === id ? { ...l, value: v } : l))); }, [links, onChange]);
    const removeLink = useCallback((id: string) => { onChange(links.filter((l) => l.id !== id)); }, [links, onChange]);

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="block text-lg font-semibold text-slate-900">
            Liens trouvés dans l&apos;email{' '}
            <span className="ml-2 text-base font-normal text-slate-500">(optionnel)</span>
          </label>
          <button type="button" onClick={addLink} className="inline-flex items-center gap-2 px-4 py-2 text-base font-semibold text-orange-700 bg-orange-50 border-2 border-orange-300 rounded-xl hover:bg-orange-100 transition-colors">
            <span className="text-lg" aria-hidden="true">+</span> Ajouter un lien
          </button>
        </div>
        <p className="text-base text-slate-500">
          Si l&apos;email contient des boutons ou des liens cliquables, copiez-les ici.
          C&apos;est souvent là que se cache l&apos;arnaque.
        </p>
        {links.length === 0 ? (
          <button type="button" onClick={addLink} className="w-full flex items-center justify-center gap-3 p-5 rounded-2xl border-2 border-dashed border-slate-200 text-lg text-slate-400 hover:border-orange-300 hover:text-orange-500 transition-colors min-h-[80px]">
            <span className="text-2xl" aria-hidden="true">🔗</span> Appuyez ici pour ajouter un lien suspect
          </button>
        ) : (
          <ul className="space-y-3">
            {links.map((link) => (
              <li key={link.id} className="flex items-center gap-3">
                <span className="text-xl shrink-0" aria-hidden="true">🔗</span>
                <Input id={`email-link-${link.id}`} value={link.value} onChange={(v) => { updateLink(link.id, v); }} placeholder="https://lien-suspect.com/action" />
                <button type="button" onClick={() => { removeLink(link.id); }} className="shrink-0 p-3 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors rounded-xl border-2 border-slate-200 min-w-[48px] min-h-[48px] flex items-center justify-center" aria-label="Supprimer le lien">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  function EmailForm({ fields, body, links, onFieldChange, onBodyChange, onLinksChange, enriched, onEnrichedChange, hasError }: Readonly<{
    fields: AnalysisContextFields; body: string; links: LinkEntry[];
    onFieldChange: <K extends keyof AnalysisContextFields>(k: K, v: string) => void;
    onBodyChange: (v: string) => void; onLinksChange: (links: LinkEntry[]) => void;
    enriched: EnrichedFields; onEnrichedChange: (k: keyof EnrichedFields, v: string | boolean) => void; hasError: boolean;
  }>) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <FormField label="Nom de l'expéditeur" htmlFor="email-sender-name" hint="La personne ou société qui vous a écrit">
            <Input id="email-sender-name" value={fields.senderName ?? ''} onChange={(v) => { onFieldChange('senderName', v); }} placeholder="Ex : Service Client La Poste" />
          </FormField>
          <FormField label="Son adresse email" htmlFor="email-sender-email" hint="L'adresse email de l'expéditeur">
            <Input id="email-sender-email" type="email" value={fields.senderEmail ?? ''} onChange={(v) => { onFieldChange('senderEmail', v); }} placeholder="Ex : support@laposte-colis.net" />
          </FormField>
        </div>
        <FormField label="L'objet de l'email" htmlFor="email-subject" hint="Ce qui est écrit dans la ligne « Objet » ou « Sujet »">
          <Input id="email-subject" value={fields.subject ?? ''} onChange={(v) => { onFieldChange('subject', v); }} placeholder="Ex : Votre colis est bloqué — action requise" />
        </FormField>
        <FormField label="Le texte de l'email" htmlFor="email-body" hint="Copiez tout le texte du message, même si c'est long" required>
          <TextArea id="email-body" value={body} onChange={onBodyChange} rows={7} placeholder="Cher client, nous avons détecté une activité suspecte sur votre compte…" hasError={hasError} />
        </FormField>
        <EmailLinksField links={links} onChange={onLinksChange} />
        <PrecisionPanel>
          <FormField label="Comment avez-vous reçu cet email ?" htmlFor="email-how-received">
            <Select id="email-how-received" value={enriched.howReceived ?? ''} onChange={(v) => { onEnrichedChange('howReceived', v); }} options={HOW_RECEIVED_OPTIONS} />
          </FormField>
          <FormField label="Qui prétend vous envoyer cet email ?" htmlFor="email-claimed-identity">
            <Select id="email-claimed-identity" value={enriched.claimedIdentity ?? ''} onChange={(v) => { onEnrichedChange('claimedIdentity', v); }} options={CLAIMED_IDENTITY_OPTIONS} />
          </FormField>
          <FormField label="Que vous demande-t-on ?" htmlFor="email-action-requested">
            <Select id="email-action-requested" value={enriched.actionRequested ?? ''} onChange={(v) => { onEnrichedChange('actionRequested', v); }} options={ACTION_REQUESTED_OPTIONS} />
          </FormField>
          <BooleanToggle id="email-mentions-money" label="Il est question d'argent ou d'une récompense" value={enriched.mentionsMoney} onChange={(v) => { onEnrichedChange('mentionsMoney', v); }} />
          <BooleanToggle id="email-asks-secrecy" label="On vous demande d'agir vite ou en secret" value={enriched.asksForSecrecy} onChange={(v) => { onEnrichedChange('asksForSecrecy', v); }} />
          <FormField label="Remarque supplémentaire" htmlFor="email-comment">
            <TextArea id="email-comment" value={enriched.userComment ?? ''} onChange={(v) => { onEnrichedChange('userComment', v); }} rows={2} placeholder="Tout détail utile…" hasError={false} />
          </FormField>
        </PrecisionPanel>
      </div>
    );
  }

  function MessageForm({ fields, body, onFieldChange, onBodyChange, enriched, onEnrichedChange, hasError }: Readonly<{
    fields: AnalysisContextFields; body: string;
    onFieldChange: <K extends keyof AnalysisContextFields>(k: K, v: string) => void;
    onBodyChange: (v: string) => void; enriched: EnrichedFields;
    onEnrichedChange: (k: keyof EnrichedFields, v: string | boolean) => void; hasError: boolean;
  }>) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <FormField label="Qui vous a écrit ?" htmlFor="msg-sender-name" hint="Le nom affiché de la personne">
            <Input id="msg-sender-name" value={fields.senderName ?? ''} onChange={(v) => { onFieldChange('senderName', v); }} placeholder="Ex : Jean Dupont, inconnu…" />
          </FormField>
          <FormField label="Sur quelle application ?" htmlFor="msg-platform" hint="D'où vient ce message ?">
            <Select id="msg-platform" value={fields.platform ?? ''} onChange={(v) => { onFieldChange('platform', v); }} options={PLATFORM_OPTIONS} />
          </FormField>
        </div>
        <FormField label="Le texte du message" htmlFor="msg-body" hint="Copiez le message tel quel, même avec les fautes" required>
          <TextArea id="msg-body" value={body} onChange={onBodyChange} rows={6} placeholder="Bonjour ! J'ai vu votre annonce. Pouvez-vous me contacter au plus vite…" hasError={hasError} />
        </FormField>
        <PrecisionPanel>
          <FormField label="Cette personne prétend être…" htmlFor="msg-claimed-identity">
            <Select id="msg-claimed-identity" value={enriched.claimedIdentity ?? ''} onChange={(v) => { onEnrichedChange('claimedIdentity', v); }} options={CLAIMED_IDENTITY_OPTIONS} />
          </FormField>
          <FormField label="Que vous demande-t-on ?" htmlFor="msg-action-requested">
            <Select id="msg-action-requested" value={enriched.actionRequested ?? ''} onChange={(v) => { onEnrichedChange('actionRequested', v); }} options={ACTION_REQUESTED_OPTIONS} />
          </FormField>
          <FormField label="Y a-t-il un sentiment d'urgence ?" htmlFor="msg-urgency">
            <Select id="msg-urgency" value={enriched.urgencyLevel ?? ''} onChange={(v) => { onEnrichedChange('urgencyLevel', v); }} options={URGENCY_OPTIONS} />
          </FormField>
          <FormField label="Comment ce contact a-t-il commencé ?" htmlFor="msg-how-received">
            <Select id="msg-how-received" value={enriched.howReceived ?? ''} onChange={(v) => { onEnrichedChange('howReceived', v); }} options={HOW_RECEIVED_OPTIONS} />
          </FormField>
          <BooleanToggle id="msg-mentions-money" label="Il est question d'argent, d'un gain ou d'une opportunité" value={enriched.mentionsMoney} onChange={(v) => { onEnrichedChange('mentionsMoney', v); }} />
          <BooleanToggle id="msg-asks-secrecy" label="On vous demande de garder ça secret ou d'agir vite" value={enriched.asksForSecrecy} onChange={(v) => { onEnrichedChange('asksForSecrecy', v); }} />
          <FormField label="Contexte ou remarques" htmlFor="msg-comment">
            <TextArea id="msg-comment" value={enriched.userComment ?? ''} onChange={(v) => { onEnrichedChange('userComment', v); }} rows={2} placeholder="Tout détail utile…" hasError={false} />
          </FormField>
        </PrecisionPanel>
      </div>
    );
  }

  function PhoneForm({ fields, body, onFieldChange, onBodyChange, enriched, onEnrichedChange, hasError }: Readonly<{
    fields: AnalysisContextFields; body: string;
    onFieldChange: <K extends keyof AnalysisContextFields>(k: K, v: string) => void;
    onBodyChange: (v: string) => void; enriched: EnrichedFields;
    onEnrichedChange: (k: keyof EnrichedFields, v: string | boolean) => void; hasError: boolean;
  }>) {
    return (
      <div className="space-y-6">
        <FormField label="Le numéro de téléphone suspect" htmlFor="phone-number" hint="Le numéro qui vous a appelé ou envoyé un message texte (SMS)" required>
          <Input id="phone-number" type="tel" value={fields.senderPhone ?? ''} onChange={(v) => { onFieldChange('senderPhone', v); }} placeholder="Ex : +33 6 12 34 56 78 ou 0607080905" hasError={hasError && !fields.senderPhone} />
        </FormField>
        <FormField label="Le texte du SMS reçu" htmlFor="phone-sms-body" hint="Si vous avez reçu un message texte (SMS) en plus, copiez-le ici">
          <TextArea id="phone-sms-body" value={body} onChange={onBodyChange} rows={5} placeholder="Votre colis n°FR456789 est bloqué. Validez la livraison ici : http://…" hasError={false} />
        </FormField>
        <PrecisionPanel>
          <FormField label="L'appelant prétend être…" htmlFor="phone-claimed-identity">
            <Select id="phone-claimed-identity" value={enriched.claimedIdentity ?? ''} onChange={(v) => { onEnrichedChange('claimedIdentity', v); }} options={CLAIMED_IDENTITY_OPTIONS} />
          </FormField>
          <FormField label="Que vous a-t-on demandé ?" htmlFor="phone-action-requested">
            <Select id="phone-action-requested" value={enriched.actionRequested ?? ''} onChange={(v) => { onEnrichedChange('actionRequested', v); }} options={ACTION_REQUESTED_OPTIONS} />
          </FormField>
          <FormField label="Y avait-il un sentiment d'urgence ?" htmlFor="phone-urgency">
            <Select id="phone-urgency" value={enriched.urgencyLevel ?? ''} onChange={(v) => { onEnrichedChange('urgencyLevel', v); }} options={URGENCY_OPTIONS} />
          </FormField>
          <BooleanToggle id="phone-mentions-money" label="Il a été question d'argent ou d'une récompense" value={enriched.mentionsMoney} onChange={(v) => { onEnrichedChange('mentionsMoney', v); }} />
          <BooleanToggle id="phone-asks-secrecy" label="On vous a demandé de garder ça secret ou d'agir vite" value={enriched.asksForSecrecy} onChange={(v) => { onEnrichedChange('asksForSecrecy', v); }} />
          <FormField label="Que s'est-il passé / vos impressions ?" htmlFor="phone-comment">
            <TextArea id="phone-comment" value={enriched.userComment ?? ''} onChange={(v) => { onEnrichedChange('userComment', v); }} rows={3} placeholder="Ex : La personne parlait avec un accent étranger, elle connaissait mon nom…" hasError={false} />
          </FormField>
        </PrecisionPanel>
      </div>
    );
  }

  function SiretForm({ value, onChange, hasError, companyName, onCompanyNameChange }: Readonly<{
    value: string; onChange: (v: string) => void; hasError: boolean;
    companyName: string; onCompanyNameChange: (v: string) => void;
  }>) {
    return (
      <div className="space-y-6">
        <FormField label="Numéro SIRET ou SIREN à vérifier" htmlFor="siret-input" hint="14 chiffres pour un SIRET (établissement) ou 9 chiffres pour un SIREN (entreprise)" required>
          <Input id="siret-input" type="text" inputMode="numeric" pattern="[0-9\s]*" value={value} onChange={onChange} placeholder="Ex : 123 456 789 00012" hasError={hasError && !value} />
        </FormField>
        <FormField label="Nom de l'entreprise" htmlFor="siret-company-name" hint="Saisissez le nom que votre interlocuteur vous a indiqué. Nous vérifierons qu'il correspond bien à ce numéro SIRET dans le registre officiel." badge="Détecte les usurpations d'identité">
          <Input id="siret-company-name" type="text" value={companyName} onChange={onCompanyNameChange} placeholder="Ex : La Poste, Carrefour France, Orange SA…" />
        </FormField>
        <div className="p-5 bg-blue-50 border-2 border-blue-200 rounded-xl">
          <h4 className="text-base font-bold text-blue-900 mb-2">ℹ️ Comment ça marche ?</h4>
          <ul className="text-sm text-blue-800 space-y-1.5">
            <li>• <strong>Format :</strong> vérification du numéro</li>
            <li>• <strong>Existence :</strong> contrôle dans l&apos;Annuaire des entreprises</li>
            <li>• <strong>Statut :</strong> l&apos;entreprise est-elle active ou fermée ?</li>
            <li>• <strong>Correspondance :</strong> si vous fournissez un nom, on vérifie qu&apos;il correspond bien au numéro</li>
          </ul>
        </div>
        <div className="p-5 bg-amber-50 border-2 border-amber-200 rounded-xl">
          <h4 className="text-base font-bold text-amber-900 mb-2">⚠️ Pourquoi vérifier un SIRET ?</h4>
          <p className="text-sm text-amber-800">
            Les escrocs utilisent souvent de faux numéros SIREN/SIRET, ou pire, usurpent l&apos;identité
            d&apos;entreprises réelles en fournissant un vrai numéro mais un faux nom (ou inversement).
            En saisissant le nom, vous pouvez détecter cette technique d&apos;usurpation.
          </p>
        </div>
      </div>
    );
  }

  function TextForm({ value, onChange, hasError, isAuto = false, enriched, onEnrichedChange }: Readonly<{
    value: string; onChange: (v: string) => void; hasError: boolean; isAuto?: boolean;
    enriched: EnrichedFields; onEnrichedChange: (k: keyof EnrichedFields, v: string | boolean) => void;
  }>) {
    return (
      <div className="space-y-6">
        <FormField label={isAuto ? 'Collez ici ce qui vous semble suspect' : 'Le texte suspect'} htmlFor="input-text"
          hint={isAuto ? "Copiez n'importe quoi : un lien, un email, un numéro, un texte… on s'occupe de tout" : "Copiez le texte suspect : publicité, courrier, formulaire, message…"}
          required>
          <TextArea id="input-text" value={value} onChange={onChange} rows={7} placeholder={isAuto ? "Collez ici ce qui vous paraît louche…" : "Collez ici le texte suspect à analyser…"} hasError={hasError} />
        </FormField>
        <PrecisionPanel>
          <CommonEnrichedFields fields={enriched} onChange={onEnrichedChange} />
        </PrecisionPanel>
      </div>
    );
  }

  // ─── Sélecteur de type ────────────────────────────────────────────────────────

  function TypeSelector({ value, onChange }: Readonly<{
    value: AnalyzableType | 'auto';
    onChange: (v: AnalyzableType | 'auto') => void;
  }>) {
    return (
      <div className="space-y-3">
        <p className="text-xl font-bold text-slate-900">Qu&apos;est-ce que vous voulez vérifier ?</p>
        <p className="text-base text-slate-500">Choisissez le type de contenu suspect :</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {ANALYSIS_TYPES.map((t) => {
            const isSelected = value === t.value;
            return (
              <button key={t.value} type="button" onClick={() => { onChange(t.value); }} aria-pressed={isSelected}
                className={['flex flex-col items-center gap-2 p-4 rounded-2xl border-2 text-center transition-all min-h-[100px] justify-center', isSelected ? 'border-orange-500 bg-orange-50 shadow-md ring-2 ring-orange-200' : 'border-slate-200 bg-white hover:border-orange-300 hover:bg-orange-50'].join(' ')}>
                <span className="text-3xl" aria-hidden="true">{t.icon}</span>
                <span className={`text-base font-bold leading-tight ${isSelected ? 'text-orange-800' : 'text-slate-700'}`}>{t.label}</span>
                <span className={`text-xs leading-tight ${isSelected ? 'text-orange-600' : 'text-slate-400'}`}>{t.description}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ─── Composants de résultat ───────────────────────────────────────────────────

  function RiskBadge({ risk }: Readonly<{ risk: string }>) {
    const cfg = RISK_CONFIG[risk] ?? { label: risk, icon: '❓', cls: 'bg-slate-100 text-slate-900 border-slate-200' };
    return (
      <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-base font-bold border-2 ${cfg.cls}`}>
        <span aria-hidden="true">{cfg.icon}</span> {cfg.label}
      </span>
    );
  }

  /**
   * Badge indiquant le mode de scoring utilisé.
   * Affiché dans l'en-tête du résultat pour la transparence.
   */
  function ScoringModeBadge({ mode }: Readonly<{ mode: 'ai-led' | 'mixed' | 'regex-led' }>) {
    const config = {
      'ai-led':    { label: 'Analysé par IA',        cls: 'bg-violet-100 text-violet-800 border-violet-200', icon: '🤖' },
      'mixed':     { label: 'IA + règles combinées', cls: 'bg-blue-100 text-blue-800 border-blue-200',       icon: '🔀' },
      'regex-led': { label: 'Analyse par règles',    cls: 'bg-slate-100 text-slate-700 border-slate-200',    icon: '📐' },
    } as const;

    const cfg = config[mode];

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg.cls}`}>
        <span aria-hidden="true">{cfg.icon}</span> {cfg.label}
      </span>
    );
  }

  function ScamTypes({ scamTypes }: { readonly scamTypes: readonly string[] }) {
    const visible = scamTypes.filter((t) => t !== 'unknown');
    if (visible.length === 0) return null;
    return (
      <div className="space-y-3">
        <h4 className="text-lg font-bold text-slate-900">Type d&apos;arnaque identifié</h4>
        <div className="flex flex-wrap gap-3">
          {visible.map((type) => (
            <span key={type} className="inline-flex items-center px-4 py-2 rounded-full text-base font-semibold bg-orange-100 text-orange-900 border-2 border-orange-200">
              {SCAM_TYPE_LABELS[type] ?? type}
            </span>
          ))}
        </div>
      </div>
    );
  }

  function RegexTriggers({ result }: { readonly result: AnalysisResult }) {
    const { triggers } = result.regex;
    if (!triggers?.length) return null;
    return (
      <div className="space-y-3">
        <h4 className="text-lg font-bold text-slate-900">Éléments suspects détectés ({triggers.length})</h4>
        <ul className="space-y-2">
          {triggers.map((trigger, i) => (
            <li key={`${trigger.type}-${i}`} className="flex items-start gap-3 p-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
              <span className="text-2xl shrink-0" aria-hidden="true">⚠️</span>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-amber-900">{trigger.type}</p>
                <p className="text-sm text-amber-800 truncate">{trigger.match}</p>
                {trigger.description && <p className="text-sm text-amber-700 mt-1">{trigger.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function AIAnalysis({ result }: { readonly result: AnalysisResult }) {
    if (!result.ai) {
      return (
        <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
          <p className="text-base text-slate-500">Analyse IA non disponible pour ce contenu.</p>
        </div>
      );
    }

    const mode = getScoringMode(result as ExtendedResult);
    const confidenceColor =
      result.ai.confidence >= 70 ? 'bg-violet-500' :
      result.ai.confidence >= 30 ? 'bg-blue-400' : 'bg-slate-400';

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl" aria-hidden="true">🤖</span>
          <h4 className="text-lg font-bold text-slate-900">
            {mode === 'ai-led' ? 'Verdict IA (prioritaire)' : 'Analyse IA'}
          </h4>
          <div className="ml-auto flex items-center gap-2">
            <progress
              className={`h-2 w-24 rounded-full appearance-none [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-value]:rounded-full [&::-moz-progress-bar]:rounded-full ${confidenceColor.replace('bg-', '[&::-webkit-progress-value]:bg-').replace('bg-', '[&::-moz-progress-bar]:bg-')}`}
              value={result.ai.confidence}
              max={100}
              aria-label={`Confiance de l'IA : ${result.ai.confidence}%`}
            />
            <span className="text-base text-slate-500 font-medium whitespace-nowrap">
              {result.ai.confidence}%
            </span>
          </div>
        </div>

        {/* Explication du mode de scoring */}
        {mode === 'ai-led' && (
          <div className="flex items-center gap-2 px-3 py-2 bg-violet-50 border border-violet-200 rounded-lg text-xs text-violet-800 font-semibold">
            <span aria-hidden="true">🤖</span>
            Le verdict est principalement guidé par l&apos;IA (confiance ≥ 70 %). Les règles servent à enrichir les détails.
          </div>
        )}
        {mode === 'mixed' && (
          <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 font-semibold">
            <span aria-hidden="true">🔀</span>
            L&apos;IA et les règles collaborent : l&apos;IA est incertaine, les règles renforcent ou corrigent son verdict.
          </div>
        )}

        <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
          <p className="text-lg text-slate-800 leading-relaxed">{result.ai.explanation}</p>
        </div>

        {result.ai.indicators && result.ai.indicators.length > 0 && (
          <div className="space-y-2">
            <h5 className="text-base font-bold text-slate-700">Signaux d&apos;alerte repérés par l&apos;IA</h5>
            <div className="flex flex-wrap gap-2">
              {result.ai.indicators.map((indicator) => (
                <span key={indicator} className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold bg-violet-100 text-violet-900 border border-violet-200">
                  {indicator}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  function Recommendation({ result }: { readonly result: AnalysisResult }) {
    const isDangerous = result.risk === 'dangerous' || result.risk === 'critical';
    return (
      <div className={`p-6 rounded-2xl border-4 space-y-4 ${isDangerous ? 'bg-red-50 border-red-300' : 'bg-orange-50 border-orange-200'}`}>
        <h4 className={`text-xl font-black flex items-center gap-2 ${isDangerous ? 'text-red-900' : 'text-orange-900'}`}>
          <span aria-hidden="true">💡</span> Que faire ?
        </h4>
        <p className={`text-lg leading-relaxed font-medium ${isDangerous ? 'text-red-800' : 'text-orange-800'}`}>
          {result.recommendation}
        </p>
        {result.actions.length > 0 && (
          <ul className="space-y-3">
            {result.actions.map((action) => (
              <li key={action} className={`flex items-start gap-3 text-lg font-semibold ${isDangerous ? 'text-red-800' : 'text-orange-800'}`}>
                <span className="shrink-0 text-xl" aria-hidden="true">→</span>
                {action}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  /**
   * Encart 33700 enrichi.
   *
   * Affiché quand shouldShow33700() retourne true.
   * Contient :
   *  - Le numéro 33700 (transfert SMS)
   *  - Le 3117 (numéro national de prévention du suicide — NON, ici c'est cybermalveillance)
   *    → En réalité le bon numéro complémentaire est le 3018 (cyberharcèlement)
   *      et le 0 805 805 817 (Info Escroqueries)
   *  - Un bouton "Transférer le SMS" qui ouvre le composeur SMS natif pré-rempli
   *  - Des instructions claires pas à pas
   */
  function SmsScamReportNotice({ inputType }: Readonly<{ inputType: string }>) {
    // Libellé adapté au type d'entrée
    const isSmsContext = inputType === 'phone' || inputType === 'message';

    return (
      <div
        role="note"
        aria-label="Signalement des SMS frauduleux"
        className="rounded-2xl border-2 border-blue-300 bg-blue-50 overflow-hidden"
      >
        {/* En-tête coloré */}
        <div className="bg-blue-600 px-5 py-4 flex items-center gap-3">
          <span className="text-3xl" aria-hidden="true">📲</span>
          <div>
            <p className="text-base font-black text-white">
              Signalez ce {isSmsContext ? 'SMS / appel' : 'message'} frauduleux au <span className="underline decoration-dotted">33700</span>
            </p>
            <p className="text-sm text-blue-100">
              Gratuit · Disponible depuis tous les opérateurs · Aide à bloquer ces numéros pour tous
            </p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Instructions pas à pas */}
          <div className="space-y-3">
            <p className="text-sm font-bold text-blue-900 uppercase tracking-wide">
              Comment signaler en 2 étapes :
            </p>
            <ol className="space-y-2">
              <li className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center mt-0.5">1</span>
                <p className="text-sm text-blue-900 leading-relaxed">
                  <strong>Transférez le SMS</strong> reçu au numéro <strong className="text-blue-700">33700</strong>.
                  Appuyez longuement sur le SMS → &quot;Transférer&quot; → saisissez 33700.
                </p>
              </li>
              <li className="flex items-start gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center mt-0.5">2</span>
                <p className="text-sm text-blue-900 leading-relaxed">
                  <strong>Répondez au SMS de confirmation </strong> que le 33700 vous enverra,
                  en indiquant le numéro de l&apos;expéditeur suspect.
                </p>
              </li>
            </ol>
          </div>

          {/* Bouton de transfert SMS */}
          <a
            href="sms:33700"
            className="flex items-center justify-center gap-3 w-full py-3 px-5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-base rounded-xl transition-colors"
            aria-label="Ouvrir l'application SMS pour transférer au 33700"
          >
            <span className="text-xl" aria-hidden="true">💬</span>
            Transférer au 33700 (ouvre votre SMS)
          </a>

          {/* Ressources complémentaires */}
          <div className="pt-2 border-t border-blue-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-start gap-2 text-sm text-blue-800">
              <span aria-hidden="true">📞</span>
              <span>
                <strong>0 805 805 817</strong> — Info Escroqueries
                <br />
                <span className="text-xs opacity-75">Gratuit, lun–ven 9h–18h30</span>
              </span>
            </div>
            
            <div className="flex items-start gap-2 text-sm text-blue-800">
              <span aria-hidden="true">🛡️</span>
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
                <span className="text-xs opacity-75">Assistance aux victimes</span>
              </span>
            </div>
            <div className="flex items-start gap-2 text-sm text-blue-800">
              <span aria-hidden="true">⚖️</span>
              <span>
                <a
                  href="https://internet-signalement.gouv.fr/etape/contenu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline"
                >
                  Pharos
                </a>
                — signalement des contenus illicites en ligne
                <br />
                <span className="text-xs opacity-75">Ministère de l&apos;Intérieur</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function LinkAnalysis({ linkAnalysis }: { readonly linkAnalysis?: LinkAnalysisItem[] }) {
    if (!linkAnalysis?.length) return null;
    return (
      <div className="space-y-3">
        <h4 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <span aria-hidden="true">🔗</span> Analyse des liens ({linkAnalysis.length})
        </h4>
        <ul className="space-y-3">
          {linkAnalysis.map((link) => (
            <li key={link.url} className={`p-4 border-2 rounded-xl ${RISK_LINK_COLORS[link.risk] ?? 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-start gap-3">
                <span className="text-xl shrink-0" aria-hidden="true">{RISK_LINK_ICONS[link.risk] ?? '❓'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-bold truncate">{link.url}</p>
                  <p className="text-sm font-semibold mt-1">Risque : {link.risk}</p>
                  {link.scamTypes.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {link.scamTypes.filter((t) => t !== 'unknown').map((type) => (
                        <span key={type} className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-white/50">
                          {SCAM_TYPE_LABELS[type] ?? type}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-sm mt-2 opacity-80">{link.recommendation}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function ContextFieldsDisplay({ contextFields }: { readonly contextFields?: AnalysisContextFields }) {
    if (!contextFields) return null;
    const entries = (Object.keys(contextFields) as Array<keyof AnalysisContextFields>)
      .filter((key) => contextFields[key])
      .map((key) => [key, contextFields[key]] as const);
    if (entries.length === 0) return null;
    return (
      <div className="p-5 bg-blue-50 border-2 border-blue-200 rounded-xl space-y-3">
        <h4 className="text-base font-bold text-blue-900">Informations que vous avez fournies</h4>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
          {entries.map(([key, value]) => (
            <div key={key} className="flex flex-col">
              <dt className="text-sm font-semibold text-blue-700">{String(CONTEXT_FIELD_LABELS[key] ?? key)}</dt>
              <dd className="text-base text-blue-900 font-medium truncate">{String(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }

  function NameMatchPanel({ nameMatch }: { readonly nameMatch: NameMatchData }) {
    const cfg      = NAME_MATCH_CONFIG[nameMatch.level] ?? NAME_MATCH_CONFIG['unchecked'];
    const barColor = NAME_MATCH_BAR_COLOR[nameMatch.level] ?? 'bg-slate-300';

    return (
      <div className={`p-5 border-2 rounded-xl space-y-4 ${cfg.cls}`}>
        <div className="flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">{cfg.icon}</span>
          <h4 className="text-base font-bold flex-1">
            Correspondance du nom — <span className="font-black">{cfg.label}</span>
          </h4>
          <span className="text-sm font-semibold opacity-70 shrink-0">
            {nameMatch.similarity}% de similarité
          </span>
        </div>
        <progress
          className={`w-full h-2.5 rounded-full appearance-none [&::-webkit-progress-bar]:bg-black/10 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-value]:rounded-full [&::-moz-progress-bar]:rounded-full ${barColor.replace('bg-', '[&::-webkit-progress-value]:bg-').replace('bg-', '[&::-moz-progress-bar]:bg-')}`}
          value={nameMatch.similarity}
          max={100}
          aria-label={`Similarité : ${nameMatch.similarity}%`}
        />
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="bg-white/50 rounded-lg p-3">
            <dt className="font-semibold opacity-70 mb-1">Nom que vous avez saisi</dt>
            <dd className="font-bold text-base break-words">{nameMatch.claimedName}</dd>
          </div>
          <div className="bg-white/50 rounded-lg p-3">
            <dt className="font-semibold opacity-70 mb-1">Nom officiel dans le registre SIRENE</dt>
            <dd className="font-bold text-base break-words">{nameMatch.officialName}</dd>
          </div>
        </dl>
        <p className="text-sm leading-relaxed font-medium">{nameMatch.message}</p>
        {nameMatch.level === 'mismatch' && (
          <div className="mt-2 p-3 bg-red-100 border border-red-300 rounded-lg text-xs text-red-800 font-semibold">
            🔎 Vérifiez l&apos;identité de votre interlocuteur sur{' '}
            <a href="https://annuaire-entreprises.data.gouv.fr" target="_blank" rel="noopener noreferrer" className="underline font-bold">
              annuaire-entreprises.data.gouv.fr
            </a>
          </div>
        )}
      </div>
    );
  }

  function SiretResultDisplay({ result }: { readonly result: AnalysisResult }) {
    const raw: SiretDetails | null = isSiretDetails(result.regex.details)
      ? (result.regex.details as SiretDetails)
      : null;

    const luhnValid      = raw?.luhnValid      ?? null;
    const siretExtracted = raw?.siretExtracted ?? null;
    const inseeChecked   = raw?.inseeChecked;
    const inseeExists    = raw?.inseeExists;
    const inseeActive    = raw?.inseeActive;
    const companyName    = raw?.companyName;
    const companyAddress = raw?.companyAddress;
    const creationDate   = raw?.creationDate;
    const nameMatch: NameMatchData | null = isNameMatchData(raw?.nameMatch) ? raw.nameMatch : null;

    const siretLabel: string | null = siretExtracted === null ? null : siretExtracted.length === 9 ? 'SIREN' : 'SIRET';
    const formattedSiret = siretExtracted?.replace(
      /(\d{3})(\d{3})(\d{3})(\d{5})?/,
      (_, a: string, b: string, c: string, d: string) => [a, b, c, d].filter(Boolean).join(' '),
    ) ?? null;

    return (
      <div className="space-y-4">
        {siretExtracted !== null && formattedSiret !== null && siretLabel !== null && (
          <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl">
            <h4 className="text-base font-bold text-slate-700 mb-2">Numéro analysé</h4>
            <p className="text-lg font-mono font-bold text-slate-900">{siretLabel} : {formattedSiret}</p>
          </div>
        )}
        <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl space-y-3">
          <h4 className="text-base font-bold text-slate-700">Vérification du format</h4>
          {luhnValid === true && (
            <div className="flex items-center gap-3 text-green-700 bg-green-50 p-3 rounded-lg border-2 border-green-200">
              <span className="text-2xl" aria-hidden="true">✅</span>
              <span className="font-semibold">Format valide</span>
            </div>
          )}
          {luhnValid === false && (
            <div className="flex items-start gap-3 text-red-700 bg-red-50 p-3 rounded-lg border-2 border-red-200">
              <span className="text-2xl shrink-0" aria-hidden="true">❌</span>
              <span className="font-semibold">Format invalide — ce numéro ne passe pas la vérification. Il s&apos;agit très probablement d&apos;un faux numéro inventé de toutes pièces.</span>
            </div>
          )}
          {luhnValid === null && <p className="text-slate-500 text-sm">Aucun numéro détecté dans la saisie.</p>}
        </div>
        {inseeChecked !== undefined && (
          <div className="p-5 bg-slate-50 border-2 border-slate-200 rounded-xl space-y-4">
            <h4 className="text-base font-bold text-slate-700">Vérification dans le registre SIRENE officiel</h4>
            {inseeExists === false && (
              <div className="flex items-start gap-3 text-red-700 bg-red-50 p-3 rounded-lg border-2 border-red-200">
                <span className="text-2xl shrink-0" aria-hidden="true">🚨</span>
                <span className="font-semibold">Ce numéro est <strong>introuvable</strong> dans le registre officiel SIRENE. Il s&apos;agit très probablement d&apos;un faux numéro ou d&apos;une usurpation d&apos;identité.</span>
              </div>
            )}
            {inseeExists === true && inseeActive === false && (
              <div className="flex items-start gap-3 text-orange-800 bg-orange-50 p-3 rounded-lg border-2 border-orange-300">
                <span className="text-2xl shrink-0" aria-hidden="true">⚠️</span>
                <span className="font-semibold">Ce numéro existe mais correspond à une entreprise <strong>inactive</strong> (fermée ou radiée). Un escroc pourrait l&apos;utiliser pour paraître légitime.</span>
              </div>
            )}
            {inseeExists === true && inseeActive === true && (
              <div className="flex items-center gap-3 text-green-700 bg-green-50 p-3 rounded-lg border-2 border-green-200">
                <span className="text-2xl" aria-hidden="true">✅</span>
                <span className="font-semibold">Entreprise active</span>
              </div>
            )}
            {inseeExists === true && companyName !== undefined && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Nom officiel</dt>
                  <dd className="font-bold text-slate-900 text-base break-words">{companyName}</dd>
                </div>
                {companyAddress !== undefined && (
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Siège social</dt>
                    <dd className="font-semibold text-slate-800 text-sm break-words">{companyAddress}</dd>
                  </div>
                )}
                {creationDate !== undefined && (
                  <div className="bg-white border border-slate-200 rounded-lg p-3">
                    <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Date de création</dt>
                    <dd className="font-semibold text-slate-800 text-sm">
                      {new Date(creationDate).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </dd>
                  </div>
                )}
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  <dt className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Statut</dt>
                  <dd className={`font-bold text-sm ${inseeActive === true ? 'text-green-700' : 'text-red-700'}`}>
                    {inseeActive === true ? '✅ Active' : '❌ Inactive'}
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

  function AnalysisResultCard({
    result, onCopy,
  }: Readonly<{
    result: ExtendedResult;
    onCopy: () => void;
    onReport: () => Promise<void>;
  }>) {
    const scoringMode = getScoringMode(result);
    const show33700   = shouldShow33700(result);

    return (
      <div className="rounded-2xl border-2 border-slate-200 bg-white shadow-lg overflow-hidden">
        {/* En-tête */}
        <div className="bg-slate-800 px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-xl font-black text-white">Résultat de l&apos;analyse</h3>
            <ScoringModeBadge mode={scoringMode} />
          </div>
          <button
            onClick={onCopy}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-base font-bold text-slate-200 bg-slate-700 border-2 border-slate-600 rounded-xl hover:bg-slate-600 transition-colors min-h-[48px]"
          >
            <span aria-hidden="true">📋</span> Copier
          </button>
        </div>

        <div className="p-6 space-y-6">
          <ContextFieldsDisplay contextFields={result.contextFields} />
          <LinkAnalysis linkAnalysis={result.linkAnalysis} />

          {result.inputType === 'siret' ? (
            <SiretResultDisplay result={result} />
          ) : (
            <>
              <ScamTypes scamTypes={result.scamTypes} />
              <RegexTriggers result={result} />
              <AIAnalysis result={result} />
              <Recommendation result={result} />
            </>
          )}

          {/* Encart 33700 — visible pour tous les types si le risque et le contexte le justifient */}
          {show33700 && <SmsScamReportNotice inputType={result.inputType} />}

          <div className="pt-4 border-t-2 border-slate-100 flex flex-wrap gap-4 text-sm text-slate-400 font-medium">
            <span>Référence : {result.analysisId}</span>
            <span>Type : {result.inputType}</span>
            <span>Date : {new Date(result.timestamp).toLocaleString('fr-FR')}</span>
          </div>
        </div>
      </div>
    );
  }

  // ─── Page principale ──────────────────────────────────────────────────────────

  export default function AnalyzeClient(): React.JSX.Element {
    const [analysisType, setAnalysisType]         = useState<AnalyzableType | 'auto'>('auto');
    const [status, setStatus]                     = useState<AnalysisStatus>('idle');
    const [result, setResult]                     = useState<ExtendedResult | null>(null);
    const [error, setError]                       = useState<string | null>(null);
    const [mainValue, setMainValue]               = useState('');
    const [contextFields, setContextFields]       = useState<AnalysisContextFields>({});
    const [emailLinks, setEmailLinks]             = useState<LinkEntry[]>([]);
    const [enrichedFields, setEnrichedFields]     = useState<EnrichedFields>({});
    const [siretCompanyName, setSiretCompanyName] = useState('');

    const resultRef = useRef<HTMLDivElement>(null);
    const { copied, copy } = useClipboard();

    useEffect(() => {
      if (status === 'success' && resultRef.current) {
        const timer = setTimeout(() => {
          resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
        return () => { clearTimeout(timer); };
      }
      return undefined;
    }, [status]);

    const setField = useCallback(
      <K extends keyof AnalysisContextFields>(key: K, value: string) => {
        setContextFields((prev) => ({ ...prev, [key]: value }));
      }, [],
    );

    const setEnrichedField = useCallback(
      (key: keyof EnrichedFields, value: string | boolean) => {
        setEnrichedFields((prev) => ({ ...prev, [key]: value }));
      }, [],
    );

    const handleTypeChange = useCallback((type: AnalyzableType | 'auto') => {
      setAnalysisType(type);
      setMainValue('');
      setContextFields({});
      setEmailLinks([]);
      setEnrichedFields({});
      setSiretCompanyName('');
      setError(null);
      setResult(null);
      setStatus('idle');
    }, []);

    const buildRequestBody = useCallback(
      (primaryValue: string): Record<string, unknown> => {
        const body: Record<string, unknown> = { value: primaryValue };
        if (analysisType !== 'auto') body['type'] = analysisType;

        const hasContext = Object.values(contextFields).some((v) => (v as string)?.trim());
        if (hasContext) body['contextFields'] = contextFields;

        if (analysisType === 'email' && emailLinks.length > 0) {
          const validLinks = emailLinks
            .map((l) => l.value.trim())
            .filter(Boolean)
            .map((url) => (/^https?:\/\//i.test(url) ? url : `https://${url}`));
          if (validLinks.length > 0) body['emailLinks'] = validLinks;
        }

        if (analysisType === 'siret' && siretCompanyName.trim().length > 0) {
          body['claimedCompanyName'] = siretCompanyName.trim();
        }

        const enrichedContext = buildEnrichedContext({ analysisType, contextFields, enrichedFields, mainValue, emailLinks });

        if (analysisType === 'email' && mainValue.trim()) {
          const emailBodySection = `Corps de l'email :\n${mainValue.trim()}`;
          body['context'] = enrichedContext.trim() ? `${emailBodySection}\n\n${enrichedContext}` : emailBodySection;
        } else if (enrichedContext.trim()) {
          body['context'] = enrichedContext;
        }

        return body;
      },
      [analysisType, contextFields, enrichedFields, mainValue, emailLinks, siretCompanyName],
    );

    const getPrimaryValue = useCallback((): string => {
      if (analysisType === 'email') {
        return contextFields.senderEmail?.trim() ?? contextFields.senderName?.trim() ?? contextFields.subject?.trim() ?? mainValue.trim().substring(0, 200);
      }
      if (analysisType === 'phone') {
        return (contextFields.senderPhone ?? '').trim();
      }
      return mainValue.trim();
    }, [analysisType, contextFields, mainValue]);

    const getErrorMessage = useCallback((): string => {
      if (analysisType === 'phone') return 'Veuillez entrer un numéro de téléphone';
      if (analysisType === 'email') return "Veuillez remplir au moins l'adresse de l'expéditeur ou le corps de l'email";
      return 'Veuillez remplir le champ principal avant de continuer';
    }, [analysisType]);

    const handleAnalyze = useCallback(async () => {
      const primaryValue = getPrimaryValue();
      const hasEmailBody = analysisType === 'email' && mainValue.trim().length > 0;

      if (!primaryValue && !hasEmailBody) {
        setError(getErrorMessage());
        return;
      }


      const finalPrimaryValue = primaryValue || (hasEmailBody ? mainValue.trim().substring(0, 200) : '');
      setStatus('loading');
      setError(null);
      setResult(null);

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildRequestBody(finalPrimaryValue)),
        });

        const rawData: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          const errorMsg = isApiResponse(rawData) && !rawData.success
            ? (rawData.error ?? `Erreur HTTP ${response.status}`)
            : `Erreur HTTP ${response.status}`;
          throw new Error(errorMsg);
        }

        if (!isApiResponse(rawData) || !rawData.success) {
          throw new Error('Réponse inattendue du serveur');
        }

        setResult(rawData.data);
        setStatus('success');
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Une erreur est survenue');
        setStatus('error');
      }
    }, [analysisType, mainValue, buildRequestBody, getPrimaryValue, getErrorMessage]);

    const handleCopyResult = useCallback(() => {
      if (!result) return;
      copy([
        'Analyse Anti-Pépins',
        '==================',
        'Type : ' + result.inputType,
        'Risque : ' + result.risk,
        'Contenu : ' + result.inputValue,
        'Recommandation : ' + result.recommendation,
        result.actions.length > 0 ? '\nActions conseillées :\n' + result.actions.map((a) => '  → ' + a).join('\n') : '',
      ].filter(Boolean).join('\n'));
    }, [result, copy]);

    const handleReport = useCallback(async (): Promise<void> => {
      if (!result) return;
      try {
        await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'report', analysisId: result.analysisId, details: "Signalement depuis la page d'analyse" }),
        });
      } catch {
        // Non-bloquant
      }
    }, [result]);

    const sharedFormProps = useMemo(() => ({
      enriched: enrichedFields,
      onEnrichedChange: setEnrichedField,
    }), [enrichedFields, setEnrichedField]);

    const renderForm = useCallback((): React.ReactNode => {
      switch (analysisType) {
        case 'url':
          return <UrlForm value={mainValue} onChange={setMainValue} hasError={status === 'error'} {...sharedFormProps} />;
        case 'email':
          return <EmailForm fields={contextFields} body={mainValue} links={emailLinks} onFieldChange={setField} onBodyChange={setMainValue} onLinksChange={setEmailLinks} hasError={status === 'error'} {...sharedFormProps} />;
        case 'message':
          return <MessageForm fields={contextFields} body={mainValue} onFieldChange={setField} onBodyChange={setMainValue} hasError={status === 'error'} {...sharedFormProps} />;
        case 'phone':
          return <PhoneForm fields={contextFields} body={mainValue} onFieldChange={setField} onBodyChange={setMainValue} hasError={status === 'error'} {...sharedFormProps} />;
        case 'siret':
          return <SiretForm value={mainValue} onChange={setMainValue} hasError={status === 'error'} companyName={siretCompanyName} onCompanyNameChange={setSiretCompanyName} />;
        case 'text':
          return <TextForm value={mainValue} onChange={setMainValue} hasError={status === 'error'} {...sharedFormProps} />;
        default:
          return <TextForm value={mainValue} onChange={setMainValue} hasError={status === 'error'} isAuto {...sharedFormProps} />;
      }
    }, [analysisType, mainValue, status, contextFields, emailLinks, siretCompanyName, setField, sharedFormProps]);

    return (
      <MainLayout>
        <div className="bg-slate-100 min-h-screen">

          <section className="bg-white border-b-4 border-slate-200 py-10">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900 leading-tight">
                Vérifier un contenu suspect
              </h1>
              <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
                Notre IA analyse en priorité votre contenu, renforcée par des règles de détection
                spécialisées. Les numéros SIRET/SIREN sont vérifiés en temps réel dans le répertoire
                SIRENE officiel.
              </p>
              <p className="text-base text-slate-400">Gratuit · Confidentiel · Sans inscription</p>
            </div>
          </section>

          <section className="py-10">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="bg-white border-2 border-slate-200 overflow-hidden rounded-2xl shadow-sm">
                <div className="p-6 bg-slate-50 border-b-2 border-slate-200">
                  <TypeSelector value={analysisType} onChange={handleTypeChange} />
                </div>

                <div className="p-6 space-y-6">
                  {renderForm()}

                  {error !== null && (
                    <div className="flex items-start gap-4 p-5 bg-red-50 border-2 border-red-300 rounded-2xl" role="alert">
                      <span className="text-3xl shrink-0" aria-hidden="true">❌</span>
                      <div>
                        <p className="text-lg font-bold text-red-900">Une erreur s&apos;est produite</p>
                        <p className="text-base text-red-700 mt-1">{error}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-center pt-2">
                    <Button onClick={handleAnalyze} variant="primary" size="lg" isLoading={status === 'loading'} disabled={status === 'loading'}>
                      {status === 'loading' ? (
                        <span className="flex items-center gap-3 text-xl font-black py-1">
                          <svg className="animate-spin h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Analyse en cours… Patientez
                        </span>
                      ) : (
                        <span className="flex items-center gap-3 text-xl font-black py-1">
                          <span aria-hidden="true">🔍</span> Analyser maintenant
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
                <p className="p-4 text-sm text-slate-500 border-t text-center border-slate-200 bg-slate-50">
                  Toutes les recherches sont anonymes et confidentielles. Nous ne stockons aucune donnée personnelle identifiable.
  Les analyses utilisent également des données publiques fournies par le gouvernement (ex. : données SIREN / SIRET) ainsi que des listes de menaces connues (ex. : URL de phishing référencées par les autorités).
  </p>
              </div>

              {status === 'success' && result !== null && (
                <div ref={resultRef} className="mt-6">
                  <AnalysisResultCard result={result} onCopy={handleCopyResult} onReport={handleReport} />
                  {copied && (
                    <p className="text-center text-base text-green-700 font-semibold mt-3">
                      ✅ Résultat copié dans le presse-papiers
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>

        </div>
      </MainLayout>
    );
  }