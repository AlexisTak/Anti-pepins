import { mapToReportScamType } from './map-scam-type';

describe('mapToReportScamType', () => {
  it('maps a known analyzer scam type to its closest report category', () => {
    expect(mapToReportScamType(['phishing'])).toBe('phishing');
    expect(mapToReportScamType(['fake-delivery'])).toBe('sms-livraison');
    expect(mapToReportScamType(['crypto-scam'])).toBe('investment');
  });

  it('uses the first scam type when several are detected', () => {
    expect(mapToReportScamType(['lottery', 'phishing'])).toBe('lottery');
  });

  it('falls back to "other" when nothing was detected', () => {
    expect(mapToReportScamType([])).toBe('other');
    expect(mapToReportScamType(['unknown'])).toBe('other');
  });
});
