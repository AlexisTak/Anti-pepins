import { ficheUrlForScamType, LEARN_HUB_URL } from './learn-links';

describe('ficheUrlForScamType', () => {
  it('links to the dedicated cocon page for a mapped scam type', () => {
    expect(ficheUrlForScamType('phishing')).toBe('https://anti-pepins.biscuits-ia.com/phishing');
    expect(ficheUrlForScamType('fake-delivery')).toBe('https://anti-pepins.biscuits-ia.com/arnaque-colis');
  });

  it('falls back to the Apprendre hub for a scam type without a dedicated page', () => {
    expect(ficheUrlForScamType('gaming-scam')).toBe(LEARN_HUB_URL);
    expect(ficheUrlForScamType('unknown')).toBe(LEARN_HUB_URL);
  });
});
