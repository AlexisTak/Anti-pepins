'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from './ui';
import Notification from './Notification';
import { CloudflareTurnstile } from '@/components/CloudflareTurnstile';

const newsletterSchema = z.object({
  email: z.string().email('Adresse e-mail invalide').max(254, 'Adresse e-mail trop longue'),
});

type NewsletterFormData = z.infer<typeof newsletterSchema>;

export function NewsletterForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    success?: boolean;
    message?: string;
    error?: string;
  } | null>(null);
  const [turnstileToken, setTurnstileToken] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<NewsletterFormData>({
    resolver: zodResolver(newsletterSchema),
  });

  const onSubmit = async (data: NewsletterFormData) => {
    setIsSubmitting(true);
    setSubmitStatus(null);

    if (!turnstileToken) {
      setSubmitStatus({
        success: false,
        error: 'Veuillez valider le captcha anti-robot avant de vous abonner.',
      });
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          turnstileToken,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Une erreur est survenue');
      }

      setSubmitStatus({
        success: true,
        message: result.message || 'Abonnement réussi !',
      });
      reset();
    } catch (error) {
      setSubmitStatus({
        success: false,
        error: error instanceof Error ? error.message : 'Une erreur est survenue',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="newsletter-form">
      <h3 className="text-lg font-semibold mb-4">Abonnez-vous à notre newsletter</h3>
      <p className="text-sm text-gray-600 mb-4">
        Recevez les dernières mises à jour sur les Escroqueries et les conseils de sécurité directement dans votre boîte mail.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Adresse e-mail
          </label>
          <input
            id="email"
            type="email"
            {...register('email')}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.email ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="votre@email.com"
            disabled={isSubmitting}
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-4">
          <CloudflareTurnstile
            onSuccess={(token) => setTurnstileToken(token)}
            onExpire={() => setTurnstileToken('')}
          />
          {submitStatus?.error && submitStatus.success === false && (
            <p className="text-sm text-red-600">{submitStatus.error}</p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? 'En cours...' : "S'abonner"}
        </Button>
      </form>

      {submitStatus && (
        <div className="mt-4">
          <Notification
            type={submitStatus.success ? 'success' : 'error'}
            message={submitStatus.success ? submitStatus.message || 'Abonnement réussi !' : submitStatus.error || 'Une erreur est survenue'}
          />
        </div>
      )}
    </div>
  );
}