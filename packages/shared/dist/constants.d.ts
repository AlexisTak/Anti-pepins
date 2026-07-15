import type { MobileAnalyzableType, RiskLevel } from './types';
/** Labels traduits des niveaux de risque. */
export declare const RISK_LABELS: Record<RiskLevel, string>;
/** Labels traduits des types d'entrée. */
export declare const TYPE_LABELS: Record<MobileAnalyzableType, string>;
/** Longueurs maximales validées côté client et serveur. */
export declare const MOBILE_LIMITS: {
    readonly value: 10000;
    readonly context: 5000;
    readonly details: 2000;
    readonly pushToken: 200;
};
//# sourceMappingURL=constants.d.ts.map