import type { MobileAnalyzableType, RiskLevel } from './types';

/** Labels traduits des niveaux de risque. */
export const RISK_LABELS: Record<RiskLevel, string> = {
  safe: 'Sûr',
  low: 'Risque faible',
  suspicious: 'Suspect',
  dangerous: 'Dangereux',
  critical: 'Critique',
};

/** Labels traduits des types d'entrée. */
export const TYPE_LABELS: Record<MobileAnalyzableType, string> = {
  url: 'Lien',
  email: 'E-mail',
  phone: 'Téléphone',
  message: 'Message',
  text: 'Texte',
};

/** Longueurs maximales validées côté client et serveur. */
export const MOBILE_LIMITS = {
  value: 10_000,
  context: 5_000,
  details: 2_000,
  pushToken: 200,
} as const;
