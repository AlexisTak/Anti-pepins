'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileText,
  Lock,
  Paperclip,
  PartyPopper,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Siren,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import ScamTypesSection from '@/components/ScamTypesSection';
import { CloudflareTurnstile } from '@/components/CloudflareTurnstile';
import { reportTypes } from '@/lib/scam-types';

interface FormData {
  scamType:     string;
  incidentDate: string;
  description:  string;
  amount:       string;
  contactEmail: string;
  receiveCopy:  boolean;
  needHelp:     boolean;
}

interface ReportStep {
  step: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const STEPS: readonly ReportStep[] = [
  { step: '1', title: 'Décrivez l\'arnaque',        description: 'Expliquez en détail comment l\'arnaque s\'est produite, les messages reçus et les méthodes utilisées.', icon: FileText },
  { step: '2', title: 'Joignez les preuves',        description: 'Ajoutez des captures d\'écran, emails, messages ou tout autre élément pertinent.',                    icon: Paperclip },
  { step: '3', title: 'Soumettez votre signalement', description: 'Notre équipe analysera votre cas et vous répondra dans les plus brefs délais.',                    icon: Send },
  { step: '4', title: 'Suivi et actions',          description: 'Vous recevrez un retour sur votre signalement et les actions entreprises.',                         icon: Search },
];

const INITIAL_FORM: FormData = {
  scamType:     '',
  incidentDate: '',
  description:  '',
  amount:       '',
  contactEmail: '',
  receiveCopy:  false,
  needHelp:     false,
};

const TRUST_BULLETS: ReadonlyArray<{ label: string; emphasis: string; tail: string }> = [
  { label: '100% anonyme',   emphasis: 'pas d\'inscription, pas d\'e-mail requis', tail: '' },
  { label: '3 minutes',      emphasis: 'suffisent pour remplir le formulaire',     tail: '' },
  { label: 'Détection auto', emphasis: 'Chaque signalement', tail: ' améliore notre détection automatique' },
];

export default function ReportClient(): React.JSX.Element {
  const [formData,     setFormData]     = useState<FormData>(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'success' | 'error' | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    setErrorMessage('');

    if (!formData.scamType) {
      setSubmitStatus('error');
      setErrorMessage("Veuillez sélectionner un type d'arnaque.");
      setIsSubmitting(false);
      return;
    }
    if (!formData.incidentDate) {
      setSubmitStatus('error');
      setErrorMessage("Veuillez indiquer la date de l'incident.");
      setIsSubmitting(false);
      return;
    }
    if (!formData.description || formData.description.trim().length < 20) {
      setSubmitStatus('error');
      setErrorMessage('La description doit contenir au moins 20 caractères.');
      setIsSubmitting(false);
      return;
    }

    if (!turnstileToken) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez valider le captcha anti-robot avant d\'envoyer votre signalement.');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/report', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          ...formData,
          turnstileToken,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const detail = Array.isArray(data.details)
          ? data.details.join(' ')
          : data.error ?? "Erreur lors de l'envoi.";
        throw new Error(detail);
      }

      setSubmitStatus('success');
      setFormData(INITIAL_FORM);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MainLayout>
      {/* Hero */}
      <section className="bg-brand-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <h1 className="mb-4 text-4xl font-bold text-slate-900 lg:text-5xl">
                Signaler une arnaque
              </h1>
              <p className="mb-3 text-lg leading-relaxed text-slate-700">
                Votre signalement aide des milliers de personnes à éviter la même arnaque.
              </p>
              <ul className="mb-6 space-y-2 text-sm text-slate-600">
                {TRUST_BULLETS.map((b) => (
                  <li key={b.label} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    <span>
                      <strong>{b.emphasis || b.label}</strong>
                      {b.tail}
                      {b.label !== 'Détection auto' ? ` — ${b.label}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-4 sm:flex-row">
                <LinkButton href="#report-form" variant="primary" size="lg">
                  Remplir le formulaire
                </LinkButton>
                <LinkButton href="/support" variant="outline" size="lg">
                  Besoin d&apos;aide immédiate
                </LinkButton>
              </div>
            </div>
            <div className="flex justify-center">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-brand-200 opacity-50 blur-2xl"
                />
                <div className="relative rounded-full border-2 border-brand-200 bg-white p-8 text-center shadow-xl">
                  <span
                    aria-hidden="true"
                    className="mb-4 inline-flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-brand-700"
                  >
                    <Siren className="h-10 w-10" />
                  </span>
                  <div className="mb-1 text-2xl font-bold text-brand-600">Signalement</div>
                  <div className="flex items-center justify-center gap-1.5 text-sm text-slate-600">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Anonyme &amp; sécurisé
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ScamTypesSection />

      <section id="report-form" className="bg-slate-50 py-12">
        <SectionHeader
          title="Formulaire de signalement"
          subtitle="Remplissez ce formulaire pour nous aider à comprendre votre situation"
        />
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
            <p className="mb-6 flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-slate-700">
              <Lock className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span>
                <strong className="text-emerald-900">Anonymat garanti</strong> — aucune
                donnée personnelle n&apos;est requise. Nous ne collectons pas votre adresse IP.
              </span>
            </p>

            {submitStatus === 'success' ? (
              <div
                role="alert"
                className="mb-6 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800"
              >
                <PartyPopper className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  Votre signalement a été envoyé avec succès. Nous l&apos;analyserons dans les plus brefs délais.
                </span>
              </div>
            ) : null}
            {submitStatus === 'error' ? (
              <div
                role="alert"
                className="mb-6 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-800"
              >
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div>
                <label htmlFor="scamType" className="mb-2 block text-sm font-semibold text-slate-700">
                  Type d&apos;arnaque <span className="text-red-500">*</span>
                </label>
                <select
                  id="scamType"
                  name="scamType"
                  required
                  value={formData.scamType}
                  onChange={handleChange}
                  className="w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 transition-colors hover:border-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500"
                >
                  <option value="">Sélectionnez le type d&apos;arnaque</option>
                  {reportTypes.map((type) => (
                    <option key={type.id} value={type.id}>{type.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="incidentDate" className="mb-2 block text-sm font-semibold text-slate-700">
                  Date de l&apos;incident <span className="text-red-500">*</span>
                </label>
                <input
                  id="incidentDate"
                  name="incidentDate"
                  type="date"
                  required
                  max={new Date().toISOString().split('T')[0]}
                  value={formData.incidentDate}
                  onChange={handleChange}
                  className="w-full cursor-pointer rounded-lg border border-slate-300 px-4 py-3 text-slate-900 transition-colors hover:border-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label htmlFor="description" className="mb-2 block text-sm font-semibold text-slate-700">
                  Description détaillée <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={5}
                  required
                  minLength={20}
                  placeholder="Décrivez ce qui s'est passé, comment vous avez été contacté, ce qui vous a été demandé…"
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-slate-900 transition-colors hover:border-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {formData.description.trim().length} / 20 min.
                </p>
              </div>

              <div>
                <label htmlFor="amount" className="mb-2 block text-sm font-semibold text-slate-700">
                  Montant perdu (si applicable)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-500">€</span>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={formData.amount}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 pl-8 pr-4 text-slate-900 transition-colors hover:border-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contactEmail" className="mb-2 block text-sm font-semibold text-slate-700">
                  Email de contact <span className="font-normal text-slate-400">(optionnel)</span>
                </label>
                <input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  autoComplete="email"
                  placeholder="votre@email.com"
                  value={formData.contactEmail}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 transition-colors hover:border-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500"
                />
                <p className="mt-1 text-xs text-slate-500">Pour recevoir un suivi de votre signalement.</p>
              </div>

              <div className="space-y-4 rounded-lg border border-slate-100 bg-slate-50 p-4">
                <label htmlFor="receiveCopy" className="flex cursor-pointer items-center gap-3">
                  <input
                    id="receiveCopy"
                    name="receiveCopy"
                    type="checkbox"
                    checked={formData.receiveCopy}
                    onChange={handleChange}
                    className="h-5 w-5 cursor-pointer rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-sm font-medium text-slate-700">
                    Recevoir une copie de confirmation par email
                  </span>
                </label>

                <div>
                  <label htmlFor="needHelp" className="flex cursor-pointer items-center gap-3">
                    <input
                      id="needHelp"
                      name="needHelp"
                      type="checkbox"
                      checked={formData.needHelp}
                      onChange={handleChange}
                      className="h-5 w-5 cursor-pointer rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      Je souhaite recevoir de l&apos;aide et un accompagnement
                    </span>
                  </label>
                  <p className="ml-8 mt-1 text-xs text-slate-500">
                    Notre équipe vous contactera pour vous guider.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <CloudflareTurnstile
                  onSuccess={(token) => setTurnstileToken(token)}
                  onExpire={() => setTurnstileToken('')}
                />
                {errorMessage && errorMessage.includes('captcha') ? (
                  <p className="flex items-center gap-1.5 text-sm text-red-600">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    {errorMessage}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 py-3 font-bold text-white shadow-lg transition-all hover:bg-brand-700 hover:shadow-xl focus:ring-4 focus:ring-brand-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <LoaderIcon />
                    Envoi en cours…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Envoyer mon signalement
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="bg-white py-12">
        <SectionHeader
          title="Comment fonctionne le signalement ?"
          subtitle="Un processus simple et sécurisé en 4 étapes"
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.step}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white shadow-lg"
                    >
                      {step.step}
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-brand-700"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <h3 className="mb-2 font-bold text-slate-900">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-brand-600 py-12">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <ShieldCheck className="mx-auto mb-4 h-10 w-10 text-brand-100" aria-hidden="true" />
          <h2 className="mb-4 text-3xl font-bold text-white lg:text-4xl">
            Ensemble, luttons contre les arnaques
          </h2>
          <p className="mb-8 text-lg leading-relaxed text-brand-100">
            Chaque signalement compte. En partageant votre expérience, vous aidez
            à protéger des milliers de personnes et à rendre internet plus sûr.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <LinkButton
              href="/analyze"
              variant="secondary"
              size="lg"
              className="bg-white text-brand-600 hover:bg-brand-50"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Analyser un message suspect
            </LinkButton>
            <LinkButton
              href="/faq"
              variant="outline"
              size="lg"
              className="border-2 border-white text-white hover:bg-white hover:text-brand-600"
            >
              Consulter la FAQ
            </LinkButton>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}

function LoaderIcon(): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
    />
  );
}
