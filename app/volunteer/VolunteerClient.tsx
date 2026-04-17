'use client';

import { useState } from 'react';
import { MainLayout, SectionHeader } from '@/components/layout';
import { CloudflareTurnstile } from '@/components/CloudflareTurnstile';

interface FormData {
  firstName:   string;
  lastName:    string;
  email:       string;
  phone:       string;
  experience:  string;
  availability: string;
  motivation:  string;
  agreeTerms: boolean;
}

const BENEFITS = [
  {
    icon: '💬',
    title: 'Aide directe aux victimes',
    description: 'Répondez aux messages des visiteurs en temps réel via notre chat support.',
  },
  {
    icon: '📚',
    title: 'Formations gratuites',
    description: 'Accès à des ressources et formations pour mieux reconnaître et combattre les arnaques.',
  },
  {
    icon: '🤝',
    title: 'Communauté solidaire',
    description: 'Rejoignez une équipe engagée et faites partie d\'un mouvement collectif contre les fraudes.',
  },
  {
    icon: '📊',
    title: 'Impact mesurable',
    description: 'Voyez l\'impact concret de votre engagement à travers les statistiques et retours.',
  },
] as const;

const REQUIREMENTS = [
  'Avoir au moins 18 ans',
  'Être disponible au moins 2-3 heures par semaine',
  'Avoir de bonnes compétences en communication',
  'Être patient et empathique envers les victimes potentielles',
  'Parler couramment le français',
] as const;

const INITIAL_FORM: FormData = {
  firstName:   '',
  lastName:    '',
  email:       '',
  phone:       '',
  experience:  '',
  availability: '',
  motivation:  '',
  agreeTerms: false,
};

export default function VolunteerClient(): React.JSX.Element {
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

    // Validation
    if (!formData.firstName?.trim()) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez entrer votre prénom.');
      setIsSubmitting(false);
      return;
    }
    if (!formData.lastName?.trim()) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez entrer votre nom.');
      setIsSubmitting(false);
      return;
    }
    if (!formData.email?.trim()) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez entrer votre adresse email.');
      setIsSubmitting(false);
      return;
    }
    if (!formData.phone?.trim()) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez entrer votre numéro de téléphone.');
      setIsSubmitting(false);
      return;
    }
    if (!formData.availability?.trim()) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez indiquer votre disponibilité.');
      setIsSubmitting(false);
      return;
    }
    if (!formData.motivation?.trim() || formData.motivation.length < 20) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez nous expliquer pourquoi vous souhaitez devenir bénévole (au minimum 20 caractères).');
      setIsSubmitting(false);
      return;
    }
    if (!formData.agreeTerms) {
      setSubmitStatus('error');
      setErrorMessage('Vous devez accepter les conditions pour continuer.');
      setIsSubmitting(false);
      return;
    }

    if (!turnstileToken) {
      setSubmitStatus('error');
      setErrorMessage('Veuillez valider le captcha anti-robot avant d\'envoyer votre candidature.');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/volunteer', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          ...formData,
          turnstileToken,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSubmitStatus('success');
        setFormData(INITIAL_FORM);
        setTurnstileToken('');
      } else {
        const detail = Array.isArray(data.details)
          ? data.details.join(' ')
          : data.error || 'Une erreur est survenue lors de la soumission de votre candidature.';
        setSubmitStatus('error');
        setErrorMessage(detail);
      }
    } catch (err) {
      console.error('Submit error:', err);
      setSubmitStatus('error');
      setErrorMessage('Une erreur est survenue. Veuillez réessayer plus tard.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <section className="bg-slate-50 py-16" aria-labelledby="hero-heading">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 id="hero-heading" className="text-4xl lg:text-5xl font-bold text-slate-900 mb-6">
            Devenez Bénévole
          </h1>
          <p className="text-lg text-slate-600 leading-relaxed">
            Rejoignez notre équipe de bénévoles engagés dans la lutte contre les arnaques.
            Aidez les victimes potentielles en temps réel via notre chat support et participez
            à la protection de notre communauté.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Pourquoi devenir bénévole ?"
            subtitle="Découvrez les avantages de rejoindre notre équipe"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {BENEFITS.map((benefit) => (
              <div
                key={benefit.title}
                className="bg-slate-50 rounded-xl p-8 border border-slate-200 hover:shadow-md transition-all"
              >
                <div className="text-4xl mb-4" aria-hidden="true">{benefit.icon}</div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">{benefit.title}</h3>
                <p className="text-slate-600 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Critères"
            subtitle="Ce que nous demandons aux bénévoles"
          />
          <div className="bg-white rounded-xl p-8 border border-slate-200">
            <ul className="space-y-4">
            {REQUIREMENTS.map((req) => (
              <li key={req} className="flex items-start gap-4">
                <span className="shrink-0 w-6 h-6 bg-emerald-600 text-white rounded-full flex items-center justify-center font-semibold text-sm">
                    ✓
                  </span>
                  <span className="text-slate-600 leading-relaxed">{req}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            title="Candidature"
            subtitle="Remplissez ce formulaire pour postuler"
          />

          <form onSubmit={handleSubmit} className="space-y-8 bg-slate-50 rounded-xl p-8 border border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="firstName" className="block text-sm font-semibold text-slate-900 mb-2">
                  Prénom <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Votre prénom"
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label htmlFor="lastName" className="block text-sm font-semibold text-slate-900 mb-2">
                  Nom <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Votre nom"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-slate-900 mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="votre.email@example.com"
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label htmlFor="phone" className="block text-sm font-semibold text-slate-900 mb-2">
                  Téléphone <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="06 00 00 00 00"
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div>
              <label htmlFor="experience" className="block text-sm font-semibold text-slate-900 mb-2">
                Expérience préalable (optionnel)
              </label>
              <textarea
                id="experience"
                name="experience"
                value={formData.experience}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Avez-vous une expérience en support client, modération ou lutte contre les arnaques ?"
                rows={3}
                disabled={isSubmitting}
              />
            </div>

            <div>
              <label htmlFor="availability" className="block text-sm font-semibold text-slate-900 mb-2">
                Disponibilité <span className="text-red-500">*</span>
              </label>
              <select
                id="availability"
                name="availability"
                value={formData.availability}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                disabled={isSubmitting}
              >
                <option value="">Sélectionnez votre disponibilité</option>
                <option value="2-5">2-5 heures par semaine</option>
                <option value="5-10">5-10 heures par semaine</option>
                <option value="10+">Plus de 10 heures par semaine</option>
                <option value="weekends">Principalement les week-ends</option>
                <option value="evenings">Principalement en soirée</option>
              </select>
            </div>

            <div>
              <label htmlFor="motivation" className="block text-sm font-semibold text-slate-900 mb-2">
                Pourquoi souhaitez-vous devenir bénévole ? <span className="text-red-500">*</span>
              </label>
              <textarea
                id="motivation"
                name="motivation"
                value={formData.motivation}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                placeholder="Partagez vos motivations..."
                rows={4}
                disabled={isSubmitting}
              />
            </div>

            <CloudflareTurnstile onToken={setTurnstileToken} disabled={isSubmitting} />

            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="agreeTerms"
                name="agreeTerms"
                checked={formData.agreeTerms}
                onChange={handleChange}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                disabled={isSubmitting}
              />
              <label htmlFor="agreeTerms" className="text-sm text-slate-600 leading-relaxed cursor-pointer">
                J&apos;accepte les <a href="/mentions-legales" className="underline text-emerald-600 hover:text-emerald-700">conditions générales</a> et confirme que je suis majeur et que les informations fournies sont exactes.
              </label>
            </div>

            {submitStatus === 'error' && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm">{errorMessage}</p>
              </div>
            )}

            {submitStatus === 'success' && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                <p className="text-emerald-700 font-semibold">✓ Votre candidature a été envoyée avec succès !</p>
                <p className="text-emerald-600 text-sm mt-1">Nous vous contacterons sous peu pour discuter de votre engagement.</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-emerald-600 text-white font-bold py-3 rounded-lg hover:bg-emerald-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Envoi en cours...' : 'Soumettre ma candidature'}
            </button>
          </form>
        </div>
      </section>
    </MainLayout>
  );
}
