import type { AnalyzableType, RiskLevel, ScamType } from '@/domain/types';

export interface HistoryEntry {
  readonly id: string;
  readonly createdAt: number;
  readonly inputType: AnalyzableType;
  readonly inputValue: string;
  readonly score: number;
  readonly risk: RiskLevel;
  readonly scamTypes: readonly ScamType[];
  readonly recommendation: string;
}

/** Forme brute d'une ligne SQLite (colonnes snake_case, scamTypes en JSON). */
export interface HistoryRow {
  readonly id: string;
  readonly created_at: number;
  readonly input_type: string;
  readonly input_value: string;
  readonly score: number;
  readonly risk: string;
  readonly scam_types: string;
  readonly recommendation: string;
}

export function rowToHistoryEntry(row: HistoryRow): HistoryEntry {
  return {
    id: row.id,
    createdAt: row.created_at,
    inputType: row.input_type as AnalyzableType,
    inputValue: row.input_value,
    score: row.score,
    risk: row.risk as RiskLevel,
    scamTypes: JSON.parse(row.scam_types) as ScamType[],
    recommendation: row.recommendation,
  };
}
