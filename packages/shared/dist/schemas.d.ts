/**
 * Schémas Zod partagés pour le contrat /api/mobile/v1.
 *
 * Ils sont utilisés à la fois :
 *  - côté serveur pour valider les corps de requête,
 *  - côté mobile pour typer les payloads envoyés (et éventuellement les valider
 *    avant l'envoi).
 */
import { z } from 'zod';
export declare const mobileAnalyzableTypeSchema: z.ZodEnum<{
    url: "url";
    email: "email";
    phone: "phone";
    message: "message";
    text: "text";
}>;
export declare const mobileAnalyzeBodySchema: z.ZodObject<{
    type: z.ZodOptional<z.ZodEnum<{
        url: "url";
        email: "email";
        phone: "phone";
        message: "message";
        text: "text";
    }>>;
    value: z.ZodString;
    context: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type MobileAnalyzeBody = z.infer<typeof mobileAnalyzeBodySchema>;
export declare const mobileReportBodySchema: z.ZodObject<{
    analysisId: z.ZodString;
    details: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type MobileReportBody = z.infer<typeof mobileReportBodySchema>;
/**
 * Token push Expo : `ExponentPushToken[...]` (Expo Go / builds classiques)
 * ou `ExpoPushToken[...]`. On valide le format pour rejeter les valeurs
 * arbitraires sans dépendre du SDK Expo côté serveur.
 */
export declare const mobilePushTokenBodySchema: z.ZodObject<{
    token: z.ZodString;
    platform: z.ZodEnum<{
        ios: "ios";
        android: "android";
    }>;
}, z.core.$strip>;
export type MobilePushTokenBody = z.infer<typeof mobilePushTokenBodySchema>;
export declare const mobileConfigFeaturesSchema: z.ZodObject<{
    analyze: z.ZodBoolean;
    report: z.ZodBoolean;
    blacklistSync: z.ZodBoolean;
}, z.core.$strip>;
export type MobileConfigFeatures = z.infer<typeof mobileConfigFeaturesSchema>;
export declare const mobileConfigResponseSchema: z.ZodObject<{
    success: z.ZodLiteral<true>;
    data: z.ZodObject<{
        minAppVersion: z.ZodString;
        features: z.ZodObject<{
            analyze: z.ZodBoolean;
            report: z.ZodBoolean;
            blacklistSync: z.ZodBoolean;
        }, z.core.$strip>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type MobileConfigResponse = z.infer<typeof mobileConfigResponseSchema>;
//# sourceMappingURL=schemas.d.ts.map