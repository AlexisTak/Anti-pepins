import type { ScamType } from './types';
import type { ReportScamType } from './report-types';

// Meilleure estimation pour pré-sélectionner une catégorie du formulaire de
// signalement à partir du verdict de l'analyseur — les deux taxonomies ne
// correspondent pas terme à terme, l'utilisateur peut toujours corriger.
const MAPPING: Readonly<Record<ScamType, ReportScamType>> = {
  phishing: 'phishing',
  'fake-website': 'phishing',
  'scam-call': 'other',
  investment: 'investment',
  romance: 'romance',
  'social-engineering': 'other',
  'tech-support': 'tech-support',
  'fake-delivery': 'sms-livraison',
  brouteur: 'romance',
  lottery: 'lottery',
  'crypto-scam': 'investment',
  impersonation: 'identity',
  'fake-company': 'fake-job',
  'gaming-scam': 'other',
  unknown: 'other',
};

export function mapToReportScamType(scamTypes: readonly ScamType[]): ReportScamType {
  return scamTypes.length > 0 ? MAPPING[scamTypes[0]] : 'other';
}
