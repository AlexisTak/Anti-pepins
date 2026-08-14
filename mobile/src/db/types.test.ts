import { rowToHistoryEntry, type HistoryRow } from './types';

describe('rowToHistoryEntry', () => {
  it('maps snake_case SQLite columns to a camelCase domain entry', () => {
    const row: HistoryRow = {
      id: 'abc-123',
      created_at: 1700000000000,
      input_type: 'message',
      input_value: 'Votre colis est bloqué',
      score: 82,
      risk: 'dangerous',
      scam_types: '["fake-delivery","phishing"]',
      recommendation: 'Ne cliquez pas sur le lien.',
    };

    expect(rowToHistoryEntry(row)).toEqual({
      id: 'abc-123',
      createdAt: 1700000000000,
      inputType: 'message',
      inputValue: 'Votre colis est bloqué',
      score: 82,
      risk: 'dangerous',
      scamTypes: ['fake-delivery', 'phishing'],
      recommendation: 'Ne cliquez pas sur le lien.',
    });
  });

  it('parses an empty scam_types array', () => {
    const row: HistoryRow = {
      id: 'abc-124',
      created_at: 1700000000000,
      input_type: 'text',
      input_value: 'bonjour',
      score: 0,
      risk: 'safe',
      scam_types: '[]',
      recommendation: 'Aucun signal détecté.',
    };

    expect(rowToHistoryEntry(row).scamTypes).toEqual([]);
  });
});
