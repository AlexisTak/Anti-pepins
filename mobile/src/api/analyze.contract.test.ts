/**
 * Test de contrat (plan_mobile.md section 9) : appelle le VRAI serveur pour
 * détecter une dérive entre son contrat et ce que le client mobile attend —
 * les deux repos sont séparés, rien d'autre ne rattrape ça.
 *
 * Jamais dans la suite par défaut (voir jest.config.js) : réseau, consomme le
 * quota de la clé API, casse sans connexion. Lancer à la main :
 *
 *   EXPO_PUBLIC_API_KEY=ap_sk_... npm run test:contract
 *
 * (Jest ne lit pas .env — contrairement au CLI Expo — il faut exporter la
 * variable soi-même.)
 */
import { analyzeValue } from './client';

const hasApiKey = Boolean(process.env.EXPO_PUBLIC_API_KEY);
const describeIfKey = hasApiKey ? describe : describe.skip;

describeIfKey('POST /api/sdk/v1/analyze — contrat serveur réel', () => {
  it('renvoie un AnalysisResult dont la forme correspond au type mobile', async () => {
    const result = await analyzeValue({ type: 'text', value: 'bonjour, comment allez-vous ?' });

    expect(typeof result.analysisId).toBe('string');
    expect(result.analysisId.length).toBeGreaterThan(0);
    expect(result.inputType).toBe('text');
    expect(typeof result.inputValue).toBe('string');
    expect(typeof result.score).toBe('number');
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(['safe', 'low', 'suspicious', 'dangerous', 'critical']).toContain(result.risk);
    expect(Array.isArray(result.scamTypes)).toBe(true);
    expect(typeof result.recommendation).toBe('string');
    expect(Array.isArray(result.actions)).toBe(true);
    expect(Array.isArray(result.triggers)).toBe(true);
  }, 20_000);

  it('détecte le type "phone" pour un numéro français', async () => {
    const result = await analyzeValue({ type: 'phone', value: '0612345678' });
    expect(result.inputType).toBe('phone');
  }, 20_000);
});

if (!hasApiKey) {
  // Un describe.skip() silencieux est facile à ignorer par erreur — un test qui échoue
  // explicitement rappelle que le contrat n'a pas été vérifié contre le vrai serveur.
  describe('POST /api/sdk/v1/analyze — contrat serveur réel', () => {
    it.skip('EXPO_PUBLIC_API_KEY manquante — test de contrat non exécuté', () => {});
  });
}
