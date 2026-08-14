import type { SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';

import type { AnalysisResult } from '@/domain/types';
import { type HistoryEntry, type HistoryRow, rowToHistoryEntry } from './types';

export async function insertHistoryEntry(db: SQLiteDatabase, result: AnalysisResult): Promise<void> {
  await db.runAsync(
    `INSERT INTO history (id, created_at, input_type, input_value, score, risk, scam_types, recommendation)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    Date.now(),
    result.inputType,
    result.inputValue,
    result.score,
    result.risk,
    JSON.stringify(result.scamTypes),
    result.recommendation,
  );
}

export async function listHistoryEntries(db: SQLiteDatabase): Promise<HistoryEntry[]> {
  const rows = await db.getAllAsync<HistoryRow>('SELECT * FROM history ORDER BY created_at DESC');
  return rows.map(rowToHistoryEntry);
}

export async function getHistoryEntry(db: SQLiteDatabase, id: string): Promise<HistoryEntry | null> {
  const row = await db.getFirstAsync<HistoryRow>('SELECT * FROM history WHERE id = ?', id);
  return row ? rowToHistoryEntry(row) : null;
}

export async function deleteHistoryEntry(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM history WHERE id = ?', id);
}

export async function clearHistory(db: SQLiteDatabase): Promise<void> {
  await db.runAsync('DELETE FROM history');
}
