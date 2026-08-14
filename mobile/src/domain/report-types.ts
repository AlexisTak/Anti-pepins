// Miroir de lib/validation/report.ts (repo web) — taxonomie du FORMULAIRE de
// signalement, distincte de ScamType (domain/types.ts) qui est la taxonomie que
// l'analyseur détecte automatiquement. Les deux existent côté serveur pour des
// raisons différentes ; on ne les confond pas ici non plus.
export type ReportScamType =
  | 'phishing'
  | 'romance'
  | 'fake-shop'
  | 'investment'
  | 'tech-support'
  | 'sms-livraison'
  | 'lottery'
  | 'fake-job'
  | 'identity'
  | 'harassment'
  | 'other';

export const ReportScamTypeLabels: Readonly<Record<ReportScamType, string>> = {
  phishing: 'Hameçonnage',
  romance: 'Arnaque sentimentale',
  'fake-shop': 'Faux site marchand',
  investment: "Arnaque à l'investissement",
  'tech-support': 'Faux support technique',
  'sms-livraison': 'Faux SMS de livraison',
  lottery: 'Fausse loterie/héritage',
  'fake-job': "Fausse offre d'emploi",
  identity: "Usurpation d'identité",
  harassment: 'Harcèlement',
  other: 'Autre',
};

export interface ReportInput {
  readonly scamType: ReportScamType;
  readonly incidentDate: string;
  readonly description: string;
  readonly amount?: number;
  readonly contactEmail?: string;
}
