'use client';

import React, { useState } from 'react';
import { z } from 'zod';
import { AlertTriangle, CheckCircle2, Send } from 'lucide-react';
import { Button, Input, TextArea, Select } from '@/components/ui';
import { CloudflareTurnstile } from '@/components/CloudflareTurnstile';

// ─── Types ────────────────────────────────────────────────────────────────────

interface TemoignageFormProps {
  readonly onSuccess?: () => void;
}

type FieldErrors = Partial<Record<
  | 'prenom'
  | 'age'
  | 'scamType'
  | 'incidentDate'
  | 'content',
  string[]
>>;

// ─── Schéma client (miroir de la base, sans transform) ──────────────────────

const ClientSchema = z.object({
  prenom: z
    .string()
    .min(1, 'Veuillez indiquer votre prénom')
    .max(50, 'Le prénom ne peut pas dépasser 50 caractères'),

  age: z
    .string()
    .refine((v) => /^\d+$/.test(v), { message: 'Veuillez entrer un âge valide' })
    .refine((v) => {
      const n = Number.parseInt(v, 10);
      return n >= 10 && n <= 120;
    }, { message: 'L\'âge doit être compris entre 10 et 120 ans' }),

  scamType: z.string().min(1, 'Veuillez sélectionner un type d\'arnaque'),

  incidentDate: z.string().min(1, 'La date est requise').refine(
    (v) => {
      const d = new Date(v);
      return !Number.isNaN(d.getTime()) && d <= new Date() && d >= new Date('2000-01-01');
    },
    'Date invalide ou dans le futur'
  ),

  content: z.string().min(20, 'Minimum 20 caractères').max(5000, 'Maximum 5000 caractères'),
});

// ─── Options ──────────────────────────────────────────────────────────────────

const SCAM_TYPE_OPTIONS = [
  { value: '',              label: 'Sélectionnez le type d\'arnaque *' },
  { value: 'phishing',     label: 'Hameçonnage (Phishing)' },
  { value: 'romance',      label: 'Arnaque sentimentale' },
  { value: 'fake-shop',    label: 'Faux site e-commerce' },
  { value: 'investment',   label: 'Arnaque à l\'investissement' },
  { value: 'tech-support', label: 'Faux support technique' },
  { value: 'sms-livraison',label: 'SMS de livraison' },
  { value: 'lottery',      label: 'Loterie / Gain frauduleux' },
  { value: 'fake-job',     label: 'Arnaque à l\'emploi' },
  { value: 'identity',     label: 'Usurpation d\'identité' },
  { value: 'harassment',   label: 'Harcèlement' },
  { value: 'autre',        label: 'Autre' },
] as const;

// ─── Composant ────────────────────────────────────────────────────────────────

export function TemoignageForm({ onSuccess }: TemoignageFormProps): React.JSX.Element {
  const [prenom,       setPrenom]       = useState('');
  const [age,          setAge]          = useState('');
  const [scamType,     setScamType]     = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [content,      setContent]      = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [globalError,  setGlobalError]  = useState<string | null>(null);
  const [fieldErrors,  setFieldErrors]  = useState<FieldErrors>({});
  const [success,      setSuccess]      = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');

  const contentRemaining = 5000 - content.length;

  function fieldError(field: keyof FieldErrors): string | undefined {
    return fieldErrors[field]?.[0];
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setGlobalError(null);
    setFieldErrors({});
    setSuccess(false);

    // Validation client via Zod
    const result = ClientSchema.safeParse({
      prenom,
      age,
      scamType,
      incidentDate,
      content,
    });

    if (!result.success) {
      const flattened = result.error.flatten();
      setFieldErrors(flattened.fieldErrors as FieldErrors);
      return;
    }

    if (!turnstileToken) {
      setGlobalError('Veuillez valider le captcha anti-robot avant de soumettre votre témoignage.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/temoignage', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prenom:        result.data.prenom,
          age:           result.data.age,
          scamType:      result.data.scamType,
          incidentDate:  result.data.incidentDate,
          content:       result.data.content,
          turnstileToken,
        }),
      });

      const json = await response.json() as {
        error?: string;
        fieldErrors?: FieldErrors;
        message?: string;
      };

      if (!response.ok) {
        if (json.fieldErrors) {
          setFieldErrors(json.fieldErrors);
        } else {
          setGlobalError(json.error ?? 'Une erreur est survenue.');
        }
        return;
      }

      setSuccess(true);
      setPrenom(''); setAge(''); setScamType(''); setIncidentDate(''); setContent('');
      onSuccess?.();

    } catch {
      setGlobalError('Impossible de contacter le serveur. Vérifiez votre connexion.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div id="temoignage-form" className="rounded-2xl border-2 border-slate-200 bg-white p-6 sm:p-8">
      <h2 className="text-2xl font-bold text-slate-900 mb-2">Partager votre témoignage</h2>
      <p className="text-slate-600 mb-6">
        Votre expérience peut aider d&apos;autres personnes à éviter cette arnaque.
        Tous les champs sont obligatoires.
      </p>

      {globalError && (
        <div
          className="mb-6 flex items-start gap-3 rounded-lg border-l-4 border-red-400 bg-red-50 p-4"
          role="alert"
          aria-live="assertive"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <p className="text-sm font-semibold text-red-900">{globalError}</p>
        </div>
      )}

      {success && (
        <div
          className="mb-6 flex items-start gap-3 rounded-lg border-l-4 border-emerald-400 bg-emerald-50 p-4"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          <p className="text-sm font-semibold text-emerald-900">
            Témoignage enregistré. Il sera publié après modération.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Prénom */}
        <div>
          <label htmlFor="temoignage-prenom" className="block text-sm font-semibold text-slate-700 mb-2">
            Prénom *
          </label>
          <Input
            id="temoignage-prenom"
            type="text"
            value={prenom}
            onChange={setPrenom}
            placeholder="Votre prénom"
            aria-describedby={fieldError('prenom') ? 'error-prenom' : undefined}
            required
          />
          {fieldError('prenom') && (
            <p id="error-prenom" className="mt-1 text-xs text-red-600">{fieldError('prenom')}</p>
          )}
        </div>

        {/* Âge */}
        <div>
          <label htmlFor="temoignage-age" className="block text-sm font-semibold text-slate-700 mb-2">
            Âge *
          </label>
          <Input
            id="temoignage-age"
            type="number"
            inputMode="numeric"
            min={10}
            max={120}
            value={age}
            onChange={setAge}
            placeholder="Votre âge"
            aria-describedby={fieldError('age') ? 'error-age' : undefined}
            required
          />
          {fieldError('age') && (
            <p id="error-age" className="mt-1 text-xs text-red-600">{fieldError('age')}</p>
          )}
        </div>

        {/* Type d'arnaque */}
        <div>
          <label htmlFor="temoignage-scam-type" className="block text-sm font-semibold text-slate-700 mb-2">
            Type d&apos;arnaque *
          </label>
          <Select
            id="temoignage-scam-type"
            value={scamType}
            onChange={setScamType}
            options={SCAM_TYPE_OPTIONS}
            aria-describedby={fieldError('scamType') ? 'error-scamType' : undefined}
            required
          />
          {fieldError('scamType') && (
            <p id="error-scamType" className="mt-1 text-xs text-red-600">{fieldError('scamType')}</p>
          )}
        </div>

        {/* Date de l'incident */}
        <div>
          <label htmlFor="temoignage-date" className="block text-sm font-semibold text-slate-700 mb-2">
            Date de l&apos;incident *
          </label>
          <Input
            id="temoignage-date"
            type="date"
            value={incidentDate}
            onChange={setIncidentDate}
            aria-describedby={fieldError('incidentDate') ? 'error-date' : undefined}
            required
          />
          {fieldError('incidentDate') && (
            <p id="error-date" className="mt-1 text-xs text-red-600">{fieldError('incidentDate')}</p>
          )}
        </div>

        {/* Contenu */}
        <div>
          <label htmlFor="temoignage-content" className="block text-sm font-semibold text-slate-700 mb-2">
            Votre témoignage *
          </label>
          <TextArea
            id="temoignage-content"
            value={content}
            onChange={setContent}
            rows={8}
            placeholder="Décrivez ce qui s'est passé : comment avez-vous été contacté(e), ce qui vous a mis la puce à l'oreille, comment l'arnaque a été découverte..."
            aria-describedby="content-counter"
            required
          />
          {(() => {
            let className = 'mt-2 text-xs ';
            if (contentRemaining < 0) className += 'text-red-500 font-semibold';
            else if (contentRemaining < 200) className += 'text-amber-600';
            else className += 'text-slate-500';
            return (
              <p id="content-counter" className={className}>
                {contentRemaining >= 0
                  ? `${contentRemaining} caractères restants (minimum 20)`
                  : `Dépassement de ${Math.abs(contentRemaining)} caractères`}
              </p>
            );
          })()}
          {fieldError('content') && (
            <p className="mt-1 text-xs text-red-600">{fieldError('content')}</p>
          )}
        </div>

        <div className="space-y-4">
          <CloudflareTurnstile
            onSuccess={(token) => {
              setTurnstileToken(token);
              setGlobalError(null);
            }}
            onExpire={() => setTurnstileToken('')}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-4">
          <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting} disabled={isSubmitting}>
            {isSubmitting ? (
              'Envoi en cours…'
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                Envoyer mon témoignage
              </>
            )}
          </Button>
        </div>

        <p className="text-xs text-slate-500">
          Votre témoignage sera examiné avant publication. Nous protégeons la vie privée de chacun :
          seul votre prénom et votre âge seront affichés.
        </p>
      </form>
    </div>
  );
}
