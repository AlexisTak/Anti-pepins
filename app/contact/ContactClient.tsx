'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Inbox,
  Lightbulb,
  Mail,
  PartyPopper,
  PenLine,
  Send,
  ShieldCheck,
  User,
  type LucideIcon,
} from 'lucide-react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { CloudflareTurnstile } from '@/components/CloudflareTurnstile';
import { FormWizard, FieldGroup, SuccessMessage, HelpBox, Counter } from '@/components/FormComponents';

interface FormData {
  fullname:    string;
  email:       string;
  subject:     string;
  message:     string;
  acceptTerms: boolean;
}

const SUBJECT_OPTIONS: ReadonlyArray<{ value: string; label: string; icon: LucideIcon }> = [
  { value: 'question',    label: 'Question générale',          icon: Mail },
  { value: 'suggestion',  label: "Suggestion d'amélioration", icon: Lightbulb },
  { value: 'partenariat', label: 'Partenariat',               icon: ShieldCheck },
  { value: 'media',       label: 'Presse / Médias',           icon: Inbox },
  { value: 'autre',       label: 'Autre',                     icon: ChevronRight },
];

const FAQS = [
  {
    question: 'Comment signaler une arnaque ?',
    answer:
      "Rendez-vous sur la page « Signaler une arnaque » et remplissez le formulaire en indiquant tous les détails.",
  },
  {
    question: 'Est-ce que mes informations sont sécurisées ?',
    answer:
      'Absolument. Nous utilisons les derniers standards de sécurité pour protéger vos données.',
  },
  {
    question: 'Puis-je rester anonyme ?',
    answer:
      'Vous pouvez signaler une arnaque sans créer de compte et sans fournir d\'email. Seule l\'adresse IP est conservée temporairement pour la lutte contre les abus.',
  },
  {
    question: 'Combien de temps pour une réponse ?',
    answer:
      'Nous nous engageons à répondre dans un délai de 24 à 48 heures maximum.',
  },
] as const;

const INITIAL_FORM: FormData = {
  fullname:    '',
  email:       '',
  subject:     '',
  message:     '',
  acceptTerms: false,
};

export default function ContactClient(): React.JSX.Element {
  const [formData,     setFormData]     = useState<FormData>(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'success' | 'error' | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [step, setStep] = useState<'intro' | 'details' | 'contact'>('intro');
  const maxMessageLength = 2000;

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

    if (!formData.acceptTerms) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez accepter les conditions avant d\'envoyer.');
      setIsSubmitting(false);
      return;
    }

    if (!turnstileToken) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez valider le captcha anti-robot avant d\'envoyer.');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/contact', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          fullname:      formData.fullname,
          email:         formData.email,
          subject:       formData.subject,
          message:       formData.message,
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
    } catch (err) {
      setSubmitStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitStatus === 'success') {
    return (
      <MainLayout>
        <div className="bg-slate-50 py-12">
          <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
            <SuccessMessage
              title="Message reçu"
              description="Merci de nous avoir contacté. Notre équipe examinera votre message et vous répondra dans les 24h à 48h."
              actionLabel="← Retour à l'accueil"
              onAction={() => { globalThis.location.href = '/'; }}
              icon={PartyPopper}
            />
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <section className="bg-slate-50 py-12" aria-labelledby="main-heading">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            as="h1"
            id="main-heading"
            title="Nous contacter"
            subtitle="Nous vous répondrons au plus vite"
          />

          {submitStatus === 'error' ? (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-lg border-l-4 border-red-400 bg-red-50 p-4"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
              <p className="text-red-900"><strong>Erreur&nbsp;:</strong> {errorMessage}</p>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {step === 'intro' && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-slate-900">
                    De quel type de message s&apos;agit-il&nbsp;?
                  </h2>
                  <p className="text-slate-600">Cela nous aidera à vous répondre plus rapidement.</p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {SUBJECT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({ ...prev, subject: opt.value }));
                          setStep('details');
                        }}
                        className="flex items-center gap-3 rounded-xl border-2 border-slate-300 p-4 text-left font-semibold text-slate-900 transition hover:border-brand-500 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="flex-1">{opt.label}</span>
                        <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 'details' && (
              <FormWizard
                currentStep={2}
                totalSteps={3}
                stepTitle="Décrivez votre message"
                stepDescription={`Sujet : ${SUBJECT_OPTIONS.find((o) => o.value === formData.subject)?.label ?? ''}`}
                onPrevious={() => setStep('intro')}
                onNext={() => step === 'details' && formData.message.length >= 10 && setStep('contact')}
                nextDisabled={formData.message.length < 10}
              >
                <FieldGroup label="Votre message" hint="Soyez aussi détaillé que possible" icon={PenLine} required>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    maxLength={maxMessageLength}
                    rows={6}
                    placeholder="Décrivez en détail votre demande, suggestion ou question..."
                    className="w-full resize-none rounded-lg border-2 border-slate-300 p-3 focus:border-brand-500 focus:outline-none"
                  />
                  <div className="mt-2 flex items-center justify-between">
                    <Counter current={formData.message.length} max={maxMessageLength} label="caractères" />
                    {formData.message.length < 10 ? (
                      <span className="text-xs text-red-600">Minimum 10 caractères requis</span>
                    ) : null}
                  </div>
                </FieldGroup>

                <HelpBox title="Comment bien décrire ?" variant="tip" icon={Lightbulb}>
                  <ul className="ml-4 list-disc space-y-1 text-sm">
                    <li>Donnez le contexte (date, heure, personnes impliquées)</li>
                    <li>Incluez les détails pertinents (noms, URLs, numéros)</li>
                    <li>Décrivez ce que vous avez déjà tenté</li>
                    <li>Expliquez l&apos;impact sur vous</li>
                  </ul>
                </HelpBox>
              </FormWizard>
            )}

            {step === 'contact' && (
              <FormWizard
                currentStep={3}
                totalSteps={3}
                stepTitle="Vos coordonnées"
                stepDescription="Pour que nous puissions vous recontacter"
                isLastStep
                onPrevious={() => setStep('details')}
                onNext={() => handleSubmit({ preventDefault: () => {} } as React.SyntheticEvent<HTMLFormElement>)}
              >
                <FieldGroup label="Nom" icon={User} hint="Pour personnaliser notre réponse" required>
                  <input
                    name="fullname"
                    type="text"
                    autoComplete="name"
                    value={formData.fullname}
                    onChange={handleChange}
                    placeholder="Prénom Nom"
                    maxLength={100}
                    className="w-full rounded-lg border-2 border-slate-300 p-3 focus:border-brand-500 focus:outline-none"
                  />
                </FieldGroup>

                <FieldGroup label="Email" icon={Mail} hint="Nous ne partagerons votre email avec personne" required>
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="votre@email.com"
                    className="w-full rounded-lg border-2 border-slate-300 p-3 focus:border-brand-500 focus:outline-none"
                  />
                </FieldGroup>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg border-2 border-blue-200 bg-blue-50 p-3">
                  <input
                    type="checkbox"
                    name="acceptTerms"
                    required
                    checked={formData.acceptTerms}
                    onChange={handleChange}
                    className="mt-0.5 h-5 w-5 shrink-0 rounded border-2 border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-sm text-slate-900">
                    J&apos;accepte que mes informations soient utilisées pour
                    répondre à ma demande conformément à notre{' '}
                    <LinkButton href="/rgpd" className="!p-0 !text-blue-600 hover:underline">
                      politique de confidentialité
                    </LinkButton>
                    .
                  </span>
                </label>

                <div className="space-y-4">
                  <CloudflareTurnstile
                    onSuccess={(token) => setTurnstileToken(token)}
                    onExpire={() => setTurnstileToken('')}
                  />
                  {errorMessage && errorMessage.includes('captcha') ? (
                    <p className="flex items-center gap-1.5 text-sm text-amber-700">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                      {errorMessage}
                    </p>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !formData.acceptTerms}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 py-3 font-bold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Send className="h-4 w-4 animate-pulse" aria-hidden="true" />
                      Envoi en cours…
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Envoyer le message
                    </>
                  )}
                </button>
              </FormWizard>
            )}
          </form>
        </div>
      </section>

      <section className="py-16" aria-labelledby="faq-heading">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="faq-heading"
            title="Questions fréquentes"
            subtitle="Retrouvez les réponses aux questions les plus courantes"
          />
          <div className="space-y-4">
            {FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-lg border border-slate-200 bg-white open:shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between p-6 font-medium text-slate-900">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    {faq.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className="select-none text-xl text-brand-600 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="px-6 pb-6 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
