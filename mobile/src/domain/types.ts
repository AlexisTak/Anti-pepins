// Miroir local du contrat POST /api/sdk/v1/analyze (repo web `Anti-pepins`, lib/analyzer/types.ts).
// Copié plutôt qu'importé : les deux repos sont séparés (plan_mobile.md section 2), un test de
// contrat (src/api/analyze.contract.test.ts) rattrape toute dérive entre les deux définitions.

export type AnalyzableType = 'url' | 'email' | 'phone' | 'message' | 'text';

export type RiskLevel = 'uncertain' | 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';

export type ScamType =
  | 'phishing'
  | 'fake-website'
  | 'scam-call'
  | 'investment'
  | 'romance'
  | 'social-engineering'
  | 'tech-support'
  | 'fake-delivery'
  | 'brouteur'
  | 'lottery'
  | 'crypto-scam'
  | 'impersonation'
  | 'fake-company'
  | 'gaming-scam'
  | 'unknown';

export interface AnalysisResult {
  readonly analysisId: string;
  readonly inputType: AnalyzableType;
  readonly inputValue: string;
  readonly score: number;
  readonly risk: RiskLevel;
  readonly scamTypes: readonly ScamType[];
  readonly recommendation: string;
  readonly actions: readonly string[];
  readonly triggers: readonly string[];
}
