/**
 * Schémas Zod partagés pour le contrat /api/mobile/v1.
 *
 * Ils sont utilisés à la fois :
 *  - côté serveur pour valider les corps de requête,
 *  - côté mobile pour typer les payloads envoyés (et éventuellement les valider
 *    avant l'envoi).
 */

import { z } from 'zod';
import { MOBILE_LIMITS } from './constants';

export const mobileAnalyzableTypeSchema = z.enum([
  'url',
  'email',
  'phone',
  'message',
  'text',
]);

export const mobileAnalyzeBodySchema = z.object({
  type: mobileAnalyzableTypeSchema.optional(),
  value: z.string().min(1).max(MOBILE_LIMITS.value),
  context: z.string().max(MOBILE_LIMITS.context).optional(),
});

export type MobileAnalyzeBody = z.infer<typeof mobileAnalyzeBodySchema>;

export const mobileReportBodySchema = z.object({
  analysisId: z.string().min(1),
  details: z.string().max(MOBILE_LIMITS.details).optional(),
});

export type MobileReportBody = z.infer<typeof mobileReportBodySchema>;

/**
 * Token push Expo : `ExponentPushToken[...]` (Expo Go / builds classiques)
 * ou `ExpoPushToken[...]`. On valide le format pour rejeter les valeurs
 * arbitraires sans dépendre du SDK Expo côté serveur.
 */
export const mobilePushTokenBodySchema = z.object({
  token: z
    .string()
    .max(MOBILE_LIMITS.pushToken)
    .regex(/^Expo(nent)?PushToken\[.+\]$/, 'Token push Expo invalide'),
  platform: z.enum(['ios', 'android']),
});

export type MobilePushTokenBody = z.infer<typeof mobilePushTokenBodySchema>;

export const mobileConfigFeaturesSchema = z.object({
  analyze: z.boolean(),
  report: z.boolean(),
  blacklistSync: z.boolean(),
});

export type MobileConfigFeatures = z.infer<typeof mobileConfigFeaturesSchema>;

export const mobileConfigResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    minAppVersion: z.string(),
    features: mobileConfigFeaturesSchema,
  }),
});

export type MobileConfigResponse = z.infer<typeof mobileConfigResponseSchema>;
