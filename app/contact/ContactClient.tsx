'use client';

import { useState } from 'react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { LinkButton } from '@/components/ui';
import { CloudflareTurnstile } from '@/components/CloudflareTurnstile';
import { FormWizard, FieldGroup, SuccessMessage, HelpBox, Counter } from '@/components/FormComponents';

interface FormData {
  email:       string;
  subject:     string;
  message:     string;
  acceptTerms: boolean;
}


const SUBJECT_OPTIONS = [
  { value: 'question',    label: 'Question générale' },
  { value: 'suggestion',  label: "Suggestion d'amélioration" },
  { value: 'partenariat', label: 'Partenariat' },
  { value: 'media',       label: 'Presse / Médias' },
  { value: 'autre',       label: 'Autre' },
] as const;

const FAQS = [
  {
    question: 'Comment signaler une Escroquerie ?',
    answer:   "Rendez-vous sur la page « Signaler une Escroquerie » et remplissez le formulaire en indiquant tous les détails de l'Escroquerie.",
  },
  {
    question: 'Est-ce que mes informations sont sécurisées ?',
    answer:   'Absolument. Nous utilisons les derniers standards de sécurité pour protéger vos données.',
  },
  {
    question: 'Puis-je rester anonyme ?',
    answer:   'Oui, vous pouvez signaler une Escroquerie de manière anonyme.',
  },
  {
    question: 'Combien de temps pour une réponse ?',
    answer:   'Nous nous engageons à répondre dans un délai de 24 à 48 heures maximum.',
  },
] as const;

const INITIAL_FORM: FormData = {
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

  // Données structurées Organization schema.org
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Anti Pepins",
    "url": "https://anti-pepins.fr",
    "logo": "https://anti-pepins.fr/logo.webp",
    "description": "Collectif de lutte contre les Escroqueries et escroqueries en ligne",
    "email": "contact@anti-pepins.fr",
    "address": {
      "@type": "PostalAddress",
      "addressCountry": "FR"
    },
    "sameAs": [
      "https://twitter.com/antipepins",
      "https://facebook.com/antipepins"
    ]
  };

  // Données structurées FAQ schema.org
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": FAQS.map((faq) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };

  if (submitStatus === 'success') {
    return (
      <MainLayout>
        <div className="py-12 bg-slate-50">
          <div className="max-w-2xl mx-auto px-4">
            <SuccessMessage
              title="Message reçu ! 🎉"
              description="Merci de nous avoir contacté. Notre équipe examinera votre message et vous répondra dans les 24h à 48h."
              actionLabel="← Retour à l&apos;accueil"
              onAction={() => { globalThis.location.href = '/'; }}
              icon="📬"
            />
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      {/* Données structurées JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <section className="py-12 bg-slate-50" aria-labelledby="main-heading">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader title="📧 Nous contacter" subtitle="Nous vous répondrons au plus vite" />

          {submitStatus === 'error' && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-400 rounded">
              <p className="text-red-900"><strong>❌ Erreur:</strong> {errorMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {step === 'intro' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <h2 className="text-2xl font-bold text-slate-900">De quel type de message s&apos;agit-il ?</h2>
                  <p className="text-slate-600">Cela nous aidera à vous répondre plus rapidement</p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {SUBJECT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, subject: opt.value }));
                        setStep('details');
                      }}
                      className="p-4 text-left border-2 border-slate-300 rounded-xl hover:border-emerald-500 hover:bg-emerald-50 transition font-semibold text-slate-900"
                    >
                      ▶️ {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 'details' && (
              <FormWizard
                currentStep={2}
                totalSteps={3}
                stepTitle="Décrivez votre message"
                stepDescription={`Sujet: ${SUBJECT_OPTIONS.find((o) => o.value === formData.subject)?.label ?? ''}`}
                onPrevious={() => setStep('intro')}
                onNext={() => step === 'details' && formData.message.length >= 10 && setStep('contact')}
                nextDisabled={formData.message.length < 10}
              >
                <FieldGroup label="Votre message" hint="Soyez aussi détaillé que possible" icon="✍️" required>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    maxLength={maxMessageLength}
                    rows={6}
                    placeholder="Décrivez en détail votre demande, suggestion ou question..."
                    className="w-full p-3 border-2 border-slate-300 rounded-lg focus:border-emerald-500 focus:outline-none resize-none"
                  />
                  <div className="mt-2 flex justify-between items-center">
                    <Counter current={formData.message.length} max={maxMessageLength} label="caractères" />
                    {formData.message.length < 10 && (
                      <span className="text-xs text-red-600">Minimum 10 caractères requis</span>
                    )}
                  </div>
                </FieldGroup>

                <HelpBox title="Comment bien décrire ?" variant="tip">
                  <ul className="space-y-1 list-disc list-inside text-sm">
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
                <FieldGroup label="Email" icon="📧" hint="Nous ne partagerons votre email avec personne" required>
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="votre@email.com"
                    className="w-full p-3 border-2 border-slate-300 rounded-lg focus:border-emerald-500 focus:outline-none"
                  />
                </FieldGroup>

                <label className="flex items-start gap-3 cursor-pointer p-3 bg-blue-50 rounded-lg border-2 border-blue-200">
                  <input
                    type="checkbox"
                    name="acceptTerms"
                    required
                    checked={formData.acceptTerms}
                    onChange={handleChange}
                    className="h-5 w-5 mt-0.5 text-emerald-600 rounded shrink-0 border-2 border-slate-300"
                  />
                  <span className="text-sm text-slate-900">
                    J&apos;accepte que mes informations soient utilisées pour répondre à ma demande conformément à notre <LinkButton href="/rgpd" className="p-0! text-blue-600!">politique de confidentialité</LinkButton>.
                  </span>
                </label>

                <div className="space-y-4">
                  <CloudflareTurnstile
                    onSuccess={(token) => setTurnstileToken(token)}
                    onExpire={() => setTurnstileToken('')}
                  />
                  {errorMessage && errorMessage.includes('captcha') && (
                    <p className="text-sm text-red-600">⚠️ {errorMessage}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !formData.acceptTerms}
                  className="w-full mt-6 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl transition"
                >
                  {isSubmitting ? '📤 Envoi en cours...' : '📤 Envoyer le message'}
                </button>
              </FormWizard>
            )}
          </form>
        </div>
      </section>

      <section className="py-16" aria-labelledby="faq-heading">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            id="faq-heading"
            title="Questions fréquentes"
            subtitle="Retrouvez les réponses aux questions les plus courantes"
          />
          <div className="space-y-4">
            {FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group bg-white border border-slate-200 rounded-lg"
              >
                <summary className="flex justify-between items-center font-medium cursor-pointer list-none p-6 text-slate-900">
                  <span>{faq.question}</span>
                  <span className="transition-transform group-open:rotate-45 select-none text-emerald-600 text-xl" aria-hidden="true">+</span>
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