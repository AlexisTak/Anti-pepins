/**
 * Types sérialisables partagés entre le backend Next.js et l'app mobile.
 *
 * Ce fichier contient UNIQUEMENT le sous-ensemble de données qui transitent
 * sur le réseau (/api/mobile/v1) ou qui sont persistés localement sur le
 * mobile. Il ne doit pas dépendre de modules spécifiques au backend (Supabase,
 * Mistral, etc.) ni du runtime React Native.
 */
/** Types d'entrée supportés par l'API mobile v1. */
export type MobileAnalyzableType = 'url' | 'email' | 'phone' | 'message' | 'text';
/** Niveaux de risque renvoyés par l'analyseur. */
export type RiskLevel = 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';
/** Familles d'arnaques reconnues par le moteur. */
export type ScamType = 'phishing' | 'fake-website' | 'scam-call' | 'investment' | 'romance' | 'social-engineering' | 'tech-support' | 'fake-delivery' | 'brouteur' | 'lottery' | 'crypto-scam' | 'impersonation' | 'fake-company' | 'gaming-scam' | 'unknown';
/** Résultat d'analyse tel que renvoyé au mobile (forme allégée). */
export interface MobileAnalysisResult {
    readonly analysisId: string;
    readonly inputType: MobileAnalyzableType;
    readonly inputValue: string;
    readonly score: number;
    readonly risk: RiskLevel;
    readonly scamTypes: readonly ScamType[];
    readonly recommendation: string;
    readonly actions: readonly string[];
    readonly triggers: readonly string[];
}
/** Enveloppe de succès de l'API mobile. */
export interface MobileApiSuccess<T> {
    readonly success: true;
    readonly data: T;
}
/** Enveloppe d'erreur de l'API mobile. */
export interface MobileApiError {
    readonly success?: false;
    readonly error: string;
}
/** Entrée d'historique stockée localement sur l'appareil. */
export interface LocalHistoryEntry {
    readonly analysisId: string;
    readonly inputType: MobileAnalyzableType;
    /** Valeur tronquée pour l'affichage — pas la donnée complète. */
    readonly preview: string;
    readonly score: number;
    readonly risk: RiskLevel;
    readonly analyzedAt: string;
    readonly reported: boolean;
}
//# sourceMappingURL=types.d.ts.map