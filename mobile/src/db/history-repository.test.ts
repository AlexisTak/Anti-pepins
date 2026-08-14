import type { SQLiteDatabase } from 'expo-sqlite';

import type { AnalysisResult } from '@/domain/types';
import { clearHistory, deleteHistoryEntry, getHistoryEntry, insertHistoryEntry, listHistoryEntries } from './history-repository';
import type { HistoryRow } from './types';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'fixed-uuid' }));

function fakeDb(overrides: Partial<SQLiteDatabase> = {}): SQLiteDatabase {
  return {
    runAsync: jest.fn(),
    getAllAsync: jest.fn(),
    getFirstAsync: jest.fn(),
    ...overrides,
  } as unknown as SQLiteDatabase;
}

const result: AnalysisResult = {
  analysisId: 'a-1',
  inputType: 'message',
  inputValue: 'texte suspect',
  score: 70,
  risk: 'dangerous',
  scamTypes: ['phishing'],
  recommendation: 'Méfiance.',
  actions: [],
  triggers: [],
};

describe('history-repository', () => {
  it('insertHistoryEntry writes every column with a generated id and timestamp', async () => {
    const db = fakeDb();

    await insertHistoryEntry(db, result);

    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO history'),
      'fixed-uuid',
      expect.any(Number),
      'message',
      'texte suspect',
      70,
      'dangerous',
      '["phishing"]',
      'Méfiance.',
    );
  });

  it('listHistoryEntries maps rows through rowToHistoryEntry', async () => {
    const row: HistoryRow = {
      id: 'x',
      created_at: 1,
      input_type: 'text',
      input_value: 'v',
      score: 0,
      risk: 'safe',
      scam_types: '[]',
      recommendation: 'r',
    };
    const db = fakeDb({ getAllAsync: jest.fn().mockResolvedValue([row]) });

    const entries = await listHistoryEntries(db);

    expect(db.getAllAsync).toHaveBeenCalledWith(expect.stringContaining('ORDER BY created_at DESC'));
    expect(entries).toEqual([{ id: 'x', createdAt: 1, inputType: 'text', inputValue: 'v', score: 0, risk: 'safe', scamTypes: [], recommendation: 'r' }]);
  });

  it('getHistoryEntry returns null when no row matches', async () => {
    const db = fakeDb({ getFirstAsync: jest.fn().mockResolvedValue(null) });

    await expect(getHistoryEntry(db, 'missing')).resolves.toBeNull();
    expect(db.getFirstAsync).toHaveBeenCalledWith(expect.stringContaining('WHERE id = ?'), 'missing');
  });

  it('deleteHistoryEntry deletes by id', async () => {
    const db = fakeDb();
    await deleteHistoryEntry(db, 'abc');
    expect(db.runAsync).toHaveBeenCalledWith(expect.stringContaining('DELETE FROM history WHERE id = ?'), 'abc');
  });

  it('clearHistory deletes every row', async () => {
    const db = fakeDb();
    await clearHistory(db);
    expect(db.runAsync).toHaveBeenCalledWith('DELETE FROM history');
  });
});
