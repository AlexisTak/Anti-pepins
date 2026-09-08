import type { NextRequest } from 'next/server';
import { POST } from './route';
import { analyzeImageWithAI } from '@/lib/analyzer';
import { getRecommendations } from '@/lib/analyzer/scoring';
import { scoreToRisk } from '@/lib/analyzer/constants';

jest.mock('@/lib/turnstile', () => ({
  isTurnstileToken: () => true,
  verifyTurnstileToken: jest.fn().mockResolvedValue({ success: true }),
}));
jest.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: () => ({
    from: () => ({ select: () => ({ eq: () => ({ eq: async () => ({ count: 0 }) }) }) }),
  }),
}));
jest.mock('@/lib/analyzer', () => ({
  ...jest.requireActual('@/lib/analyzer'),
  analyzeImageWithAI: jest.fn(),
  loadListsFromSupabase: jest.fn().mockResolvedValue(undefined),
  addToHistory: jest.fn().mockResolvedValue(undefined),
}));

const link = 'https://total-travel.com/cl/12527_rd/170/0/3730/831/69ea6499582628a3102f329b';
const imageBase64 = 'data:image/png;base64,dGVzdA==';
const vision = jest.mocked(analyzeImageWithAI);
const originalKey = process.env.MISTRAL_API_KEY;

async function submit(body: Record<string, unknown>) {
  return POST(new Request('http://localhost/api/analyze', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'analyze', value: 'Bonjour', turnstileToken: 'test', ...body }),
  }) as NextRequest);
}

beforeEach(() => {
  delete process.env.MISTRAL_API_KEY;
  jest.clearAllMocks();
  vision.mockResolvedValue({
    score: 5, risk: 'safe', type: 'unknown', confidence: 90,
    explanation: 'Texte sans lien visible.', extractedText: 'Votre compte PayPal',
    source: 'mistral', indicators: [],
  });
});
afterAll(() => {
  if (originalKey !== undefined) process.env.MISTRAL_API_KEY = originalKey;
});

describe('analyse des liens et captures', () => {
  it('analyse un email composé uniquement d’une capture et d’un lien', async () => {
    const response = await submit({ type: 'email', value: '', emailLinks: [link], imageBase64 });
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.score).toBeGreaterThanOrEqual(60);
    expect(data.imageAnalysis).toBeDefined();
    expect(data.linkAnalysis).toHaveLength(1);
    expect(vision).toHaveBeenCalledWith(imageBase64);
  });

  it('analyse une capture frauduleuse seule en mode email', async () => {
    vision.mockResolvedValueOnce({
      score: 90, risk: 'critical', type: 'phishing', confidence: 95,
      explanation: 'Faux formulaire.', extractedText: '', source: 'mistral',
    });
    const response = await submit({ type: 'email', value: '  ', imageBase64 });
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.score).toBe(90);
    expect(data.risk).toBe('critical');
  });

  it('analyse un lien seul en mode email', async () => {
    const response = await submit({ type: 'email', value: '', emailLinks: ['https://amaz0n.com'] });
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.score).toBe(100);
  });

  it('refuse un email sans aucune donnée', async () => {
    expect((await submit({ type: 'email', value: '  ' })).status).toBe(400);
  });

  it('ne transforme pas un échec vision sans texte en verdict sûr', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      vision.mockRejectedValueOnce(new Error('Vision indisponible'));
      expect((await submit({ type: 'email', value: '', imageBase64 })).status).toBe(422);
    } finally {
      log.mockRestore();
    }
  });

  it('croise la marque de la capture avec le lien fourni', async () => {
    // Le texte OCR est simulé : la capture réelle de cet exemple reste à fournir.
    const response = await submit({ type: 'email', emailLinks: [link], imageBase64 });
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.score).toBeGreaterThanOrEqual(60);
    expect(data.regex.triggers).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'brand-domain-mismatch' }),
    ]));
    expect(data.aiVerdict?.isScam).not.toBe(false);
    expect(data.ai).toBeNull();
    expect(data.recommendation).toBe(getRecommendations(data.risk).text);
    expect(data.linkAnalysis).toHaveLength(1);
    expect(data.imageAnalysis).toBeDefined();
  });

  it('ne pénalise pas le lien officiel correspondant à la capture', async () => {
    const response = await submit({ type: 'email', emailLinks: ['https://paypal.com'], imageBase64 });
    const { data } = await response.json();
    expect(data.score).toBeLessThan(30);
    expect(data.regex.triggers).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'brand-domain-mismatch' }),
    ]));
  });

  it('croise aussi le corps du message avec les liens ajoutés', async () => {
    const response = await submit({ type: 'email', value: 'Votre compte PayPal', emailLinks: [link] });
    const { data } = await response.json();
    expect(data.score).toBeGreaterThanOrEqual(60);
  });

  it.each(['email', 'image'])('actualise les conseils quand la vision seule détecte le danger (%s)', async (type) => {
    vision.mockResolvedValueOnce({
      score: 90, risk: 'critical', type: 'phishing', confidence: 95,
      explanation: 'Faux formulaire bancaire.', extractedText: 'Bonjour',
      source: 'mistral', indicators: ['Faux formulaire bancaire'],
    });
    const response = await submit({ type, imageBase64 });
    const { data } = await response.json();
    expect(data.score).toBe(90);
    expect(data.risk).toBe('critical');
    expect(data.recommendation).toBe(getRecommendations('critical').text);
    expect(data.actions).toEqual(getRecommendations('critical').actions);
    expect(data.aiVerdict.isScam).toBe(true);
  });

  it('conserve le danger du lien même si la capture paraît anodine', async () => {
    const response = await submit({ type: 'email', emailLinks: ['https://amaz0n.com'], imageBase64 });
    const { data } = await response.json();
    expect(data.score).toBe(100);
    expect(data.recommendation).toBe(getRecommendations('critical').text);
    expect(data.aiVerdict?.isScam).not.toBe(false);
  });

  it('signale explicitement une capture non analysée', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    vision.mockRejectedValueOnce(new Error('Vision indisponible'));
    const response = await submit({ type: 'email', imageBase64 });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: expect.stringContaining("n'a pas pu être analysée") });
    jest.restoreAllMocks();
  });

  it('refuse de sauter les pièces jointes en mode rapide', async () => {
    expect((await submit({ type: 'email', quick: true, imageBase64 })).status).toBe(400);
  });

  it('signale un lien fourni invalide au lieu de l’ignorer', async () => {
    const response = await submit({ type: 'email', emailLinks: ['pas un lien'] });
    expect(response.status).toBe(400);
  });

  it('utilise les mêmes seuils pour une image et pour le moteur', async () => {
    vision.mockResolvedValueOnce({
      score: 30, risk: 'suspicious', type: 'phishing', confidence: 90,
      explanation: 'Vérification nécessaire', extractedText: 'Bonjour', source: 'mistral',
    });
    const { data } = await (await submit({ type: 'image', imageBase64 })).json();
    expect(data.risk).toBe(scoreToRisk(30));
  });
});
