/**
 * Ré-exports des types partagés entre le backend et l'app mobile.
 *
 * Source de vérité : packages/shared/
 */

export type {
  MobileAnalyzableType as AnalyzableType,
  MobileAnalysisResult as AnalysisResult,
  MobileApiError as ApiError,
  MobileApiSuccess as ApiSuccess,
  LocalHistoryEntry,
  RiskLevel,
  ScamType,
} from '@anti-pepins/shared';
