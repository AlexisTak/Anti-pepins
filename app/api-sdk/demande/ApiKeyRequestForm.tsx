'use client';

import React, { useState, useCallback } from 'react';

interface FormData {
  organizationName: string;
  contactName: string;
  email: string;
  website: string;
  useCase: string;
  expectedVolume: 'low' | 'medium' | 'high';
  comments: string;
}

interface FormErrors {
  organizationName?: string;
  contactName?: string;
  email?: string;
  website?: string;
  useCase?: string;
}

const EXPECTED_VOLUMES = {
  low: { label: 'Faible (< 1 000 requêtes/jour)', value: 'low' as const },
  medium: { label: 'Moyen (1 000 - 10 000 requêtes/jour)', value: 'medium' as const },
  high: { label: 'Élevé (> 10 000 requêtes/jour)', value: 'high' as const },
};

export default function ApiKeyRequestForm() {
  const [formData, setFormData] = useState<FormData>({
    organizationName: '',
    contactName: '',
    email: '',
    website: '',
    useCase: '',
    expectedVolume: 'low',
    comments: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const validateForm = useCallback((): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.organizationName.trim()) {
      newErrors.organizationName = 'Le nom de l\'organisation est requis';
    }

    if (!formData.contactName.trim()) {
      newErrors.contactName = 'Le nom du contact est requis';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'L\'email est requis';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Format d\'email invalide';
    }

    if (!formData.website.trim()) {
      newErrors.website = 'Le site web est requis';
    } else if (!/^https?:\/\/.+$/.test(formData.website)) {
      newErrors.website = 'Le site web doit commencer par http:// ou https://';
    }

    if (!formData.useCase.trim()) {
      newErrors.useCase = 'La description de l\'usage est requise';
    } else if (formData.useCase.trim().length < 20) {
      newErrors.useCase = 'Veuillez décrire votre usage plus en détail (20 caractères minimum)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleChange = useCallback((
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  }, [errors]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('');

    try {
      const response = await fetch('/api/sdk/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Une erreur est survenue');
      }

      setSubmitStatus('success');
      setFormData({
        organizationName: '',
        contactName: '',
        email: '',
        website: '',
        useCase: '',
        expectedVolume: 'low',
        comments: '',
      });
    } catch (error) {
      setSubmitStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Une erreur est survenue');
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, validateForm]);

  if (submitStatus === 'success') {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Demande envoyée avec succès !
        </h2>
        <p className="text-gray-600 mb-6">
          Nous avons bien reçu votre demande de clé API. Notre équipe va l&apos;examiner et vous contactera
          par email sous 48 heures maximum.
        </p>
        <button
          onClick={() => setSubmitStatus('idle')}
          className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
        >
          Nouvelle demande
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Formulaire de demande
      </h2>

      {submitStatus === 'error' && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="font-medium text-red-900">Erreur lors de l&apos;envoi</p>
            <p className="text-sm text-red-700 mt-1">{errorMessage}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Organisation */}
        <div>
          <label htmlFor="organizationName" className="block text-sm font-medium text-gray-700 mb-1">
            Nom de l&apos;organisation *
          </label>
          <input
            type="text"
            id="organizationName"
            name="organizationName"
            value={formData.organizationName}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors ${
              errors.organizationName ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder="Ex: Ma Société SAS"
            disabled={isSubmitting}
          />
          {errors.organizationName && (
            <p className="mt-1 text-sm text-red-600">{errors.organizationName}</p>
          )}
        </div>

        {/* Contact */}
        <div>
          <label htmlFor="contactName" className="block text-sm font-medium text-gray-700 mb-1">
            Nom du contact *
          </label>
          <input
            type="text"
            id="contactName"
            name="contactName"
            value={formData.contactName}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors ${
              errors.contactName ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder="Ex: Jean Dupont"
            disabled={isSubmitting}
          />
          {errors.contactName && (
            <p className="mt-1 text-sm text-red-600">{errors.contactName}</p>
          )}
        </div>

        {/* Email */}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email professionnel *
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors ${
              errors.email ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder="jean@masociete.fr"
            disabled={isSubmitting}
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email}</p>
          )}
        </div>

        {/* Website */}
        <div>
          <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-1">
            Site web *
          </label>
          <input
            type="url"
            id="website"
            name="website"
            value={formData.website}
            onChange={handleChange}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors ${
              errors.website ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder="https://masociete.fr"
            disabled={isSubmitting}
          />
          {errors.website && (
            <p className="mt-1 text-sm text-red-600">{errors.website}</p>
          )}
        </div>

        {/* Expected Volume */}
        <div>
          <label htmlFor="expectedVolume" className="block text-sm font-medium text-gray-700 mb-1">
            Volume de requêtes estimé
          </label>
          <select
            id="expectedVolume"
            name="expectedVolume"
            value={formData.expectedVolume}
            onChange={handleChange}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
            disabled={isSubmitting}
          >
            {Object.values(EXPECTED_VOLUMES).map(vol => (
              <option key={vol.value} value={vol.value}>
                {vol.label}
              </option>
            ))}
          </select>
        </div>

        {/* Use Case */}
        <div>
          <label htmlFor="useCase" className="block text-sm font-medium text-gray-700 mb-1">
            Description de l&apos;usage *
          </label>
          <textarea
            id="useCase"
            name="useCase"
            value={formData.useCase}
            onChange={handleChange}
            rows={4}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors resize-none ${
              errors.useCase ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder="Décrivez comment vous comptez utiliser l'API (type d'application, public cible, etc.)"
            disabled={isSubmitting}
          />
          {errors.useCase && (
            <p className="mt-1 text-sm text-red-600">{errors.useCase}</p>
          )}
        </div>

        {/* Comments */}
        <div>
          <label htmlFor="comments" className="block text-sm font-medium text-gray-700 mb-1">
            Commentaires (optionnel)
          </label>
          <textarea
            id="comments"
            name="comments"
            value={formData.comments}
            onChange={handleChange}
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors resize-none"
            placeholder="Toute information supplémentaire utile..."
            disabled={isSubmitting}
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 px-6 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Envoi en cours...
            </>
          ) : (
            <>
              Envoyer ma demande
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-xs text-gray-500 text-center">
        En soumettant ce formulaire, vous acceptez nos{' '}
        <a href="/cgu" className="text-green-600 hover:underline">CGU</a>
        {' '}et notre{' '}
        <a href="/rgpd" className="text-green-600 hover:underline">politique de confidentialité</a>.
      </p>
    </div>
  );
}
