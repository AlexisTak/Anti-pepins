import type { NextRequest } from 'next/server';
import { GET, POST } from './route';
import { analyzeImageWithAI } from '@/lib/analyzer';
import { getRecommendations } from '@/lib/analyzer/scoring';
import { scoreToRisk } from '@/lib/analyzer/constants';

jest.mock('@/lib/analyzer', () => ({
  ...jest.requireActual('@/lib/analyzer'),
  analyzeImageWithAI: jest.fn(),
}));

const link = 'https://total-travel.com/cl/12527_rd/170/0/3730/831/69ea6499582628a3102f329b';
const imageBase64 = 'data:image/png;base64,dGVzdA==';
const vision = jest.mocked(analyzeImageWithAI);
const originalKey = process.env.OLLAMA_API_KEY;

async function submit(body: Record<string, unknown>) {
  return POST(new Request('http://localhost/api/analyze', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'analyze', value: 'Bonjour', ...body }),
  }) as NextRequest);
}

beforeEach(() => {
  delete process.env.OLLAMA_API_KEY;
  jest.clearAllMocks();
  vision.mockResolvedValue({
    score: 5, risk: 'safe', type: 'unknown', confidence: 90,
    explanation: 'Texte sans lien visible.', extractedText: 'Votre compte PayPal',
    source: 'ollama', indicators: [],
  });
});
afterAll(() => {
  if (originalKey !== undefined) process.env.OLLAMA_API_KEY = originalKey;
});

describe('analyse sans stockage', () => {
  it('accepte une requête JSON sans CAPTCHA et refuse les autres formats', async () => {
    expect((await submit({type:'text', value:'Bonjour'})).status).toBe(200);
    const wrong = new Request('http://localhost/api/analyze', {method:'POST', body:'bonjour'});
    expect((await POST(wrong as NextRequest)).status).toBe(415);
  });

  it('refuse un corps trop grand avant de lire ou traiter le contenu', async () => {
    const response = await POST(new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': '4000001' },
      body: JSON.stringify({ value: 'Entrée synthétique' }),
    }) as NextRequest);
    expect(response.status).toBe(413);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(vision).not.toHaveBeenCalled();
  });

  it('laisse le verdict du registre indéterminé lorsque la recherche réseau est désactivée', async () => {
    const env = jest.replaceProperty(process, 'env', { NODE_ENV: 'test' });
    const outbound = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Réseau non autorisé dans ce test'));
    try {
      const response = await GET(new Request('http://localhost/api/analyze?action=verify-siret&siret=73282932000074') as NextRequest);
      expect(response.status).toBe(200);
      expect((await response.json()).data).toMatchObject({
        luhnValid: true, risk: 'uncertain', inseeVerified: false, exists: null,
      });
      expect(outbound).not.toHaveBeenCalled();
    } finally {
      outbound.mockRestore();
      env.restore();
    }
  });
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

  it('borne une alerte vision non étayée par la capture en mode email', async () => {
    vision.mockResolvedValueOnce({
      score: 90, risk: 'critical', type: 'phishing', confidence: 95,
      explanation: 'Faux formulaire.', extractedText: '', source: 'ollama',
    });
    const response = await submit({ type: 'email', value: '  ', imageBase64 });
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.score).toBe(29);
    expect(data.risk).toBe('uncertain');
  });

  it('analyse un lien seul en mode email', async () => {
    const response = await submit({ type: 'email', value: '', emailLinks: ['https://amaz0n.com'] });
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.score).toBe(100);
  });

  it('ne met pas en cache la réponse contenant du texte OCR', async () => {
    const response = await submit({ type: 'email', value: '', imageBase64 });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await response.json()).verificationCount).toBeUndefined();
  });

  it.each(['history', 'reported', 'blacklist', 'whitelist', 'export', 'siret-alerts'])(
    'retire l’ancienne action GET %s',
    async (action) => {
      const response = await GET(new Request('http://localhost/api/analyze?action=' + action) as NextRequest);
      expect(response.status).toBe(410);
      expect(response.headers.get('cache-control')).toBe('no-store');
    },
  );

  it('demande de vérifier séparément une image avec un numéro de registre', async () => {
    const response = await submit({ type: 'siret', value: '12345678901234', imageBase64 });
    expect(response.status).toBe(422);
    expect(vision).not.toHaveBeenCalled();
  });

  it('retire les anciens signalements effectués sur l’analyseur', async () => {
    const response = await submit({ action: 'report', analysisId: 'reference-fictive' });
    expect(response.status).toBe(410);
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

  it.each(['email', 'image'])('traite la vision étayée comme un indice, pas une preuve (%s)', async (type) => {
    vision.mockResolvedValueOnce({
      score: 90, risk: 'critical', type: 'phishing', confidence: 95,
      explanation: 'Faux formulaire bancaire.', extractedText: 'Bonjour, demande inhabituelle.',
      source: 'ollama', indicators: ['Faux formulaire bancaire'], verification: { groundedQuotes: 1 },
    });
    const response = await submit({ type, imageBase64 });
    const { data } = await response.json();
    expect(data.score).toBe(50);
    expect(data.risk).toBe('suspicious');
    expect(data.recommendation).toBe(getRecommendations('suspicious').text);
    expect(data.actions).toEqual(getRecommendations('suspicious').actions);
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
      explanation: 'Vérification nécessaire', extractedText: 'Bonjour, demande inhabituelle.', source: 'ollama',
      verification: { groundedQuotes: 1 },
    });
    const { data } = await (await submit({ type: 'image', imageBase64 })).json();
    expect(data.risk).toBe(scoreToRisk(30));
  });
});

it('returns a retry hint when the instance analysis window is exhausted', async () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(Date.UTC(2027, 0, 1));
  try {
    // A future clock must not leave the shared route limiter exhausted for later tests.
    await jest.isolateModulesAsync(async () => {
      const { POST: limitedPost } = await import('./route');
      let response: Response | undefined;
      for (let i = 0; i <= 120; i++) {
        response = await limitedPost(new Request('http://localhost/api/analyze', { method:'POST', body:'invalid format' }) as NextRequest);
      }
      expect(response?.status).toBe(429);
      expect(response?.headers.get('retry-after')).toBe('60');
      expect(response?.headers.get('cache-control')).toBe('no-store');
    });
    expect(vision).not.toHaveBeenCalled();
  } finally { clock.mockRestore(); }
});

const raw = 'Une somme liée à votre dossier est en attente. Elle concerne des soins déjà réalisés.\nMerci d’ouvrir votre espace assuré pour en consulter le détail. Les informations seront actualisées après traitement.';
const subject = 'Une somme liée à votre dossier est en attente';
const imitator = { senderName: 'lnfosAmeIi', senderEmail: 'contact@expediteur.example', subject };
const nonOfficial = 'https://mon-espace-sante-dossier.example/';
const signalType = 'health-sender-link-mismatch';

describe('usurpation d’un expéditeur de santé', () => {
  it.each([false, true])('croise le nom affiché, l’adresse et le lien (lien joint : %s)', async (attached) => {
    const outbound = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Réseau interdit dans cette recette'));
    try {
      const response = await submit({
        type: 'email',
        value: attached ? raw : raw + '\n' + nonOfficial,
        emailLinks: attached ? [nonOfficial] : [],
        contextFields: imitator,
      });
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data.regex.triggers).toEqual(expect.arrayContaining([
        expect.objectContaining({ type: signalType }),
      ]));
      expect(data.score).toBeGreaterThanOrEqual(30);
      expect(data.risk).not.toBe('uncertain');
      expect(outbound).not.toHaveBeenCalled();
    } finally { outbound.mockRestore(); }
  });

  it.each([
    [{...imitator, senderEmail: 'contact@info.ameli.fr'}, [nonOfficial]],
    [imitator, ['https://www.monespacesante.fr/']],
    [{...imitator, senderName: 'Service adhérents'}, [nonOfficial]],
    [{...imitator, senderEmail: ''}, [nonOfficial]],
    [imitator, []],
  ])('ne déduit pas une usurpation quand une preuve manque (%j, %j)', async (contextFields, emailLinks) => {
    const outbound = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Réseau interdit dans cette recette'));
    try {
      const response = await submit({type:'email', value:raw, contextFields, emailLinks});
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data.regex.triggers).not.toEqual(expect.arrayContaining([expect.objectContaining({type:signalType})]));
      expect(outbound).not.toHaveBeenCalled();
    } finally { outbound.mockRestore(); }
  });
});

describe("portail de santé imité sans contexte d’expéditeur", () => {
  it.each([
    { value: "https://monespaces-santes.example/" },
    { value: "Un remboursement de soins est en attente. Consultez https://monespaces-santes.example/" },
  ])("détecte le lien depuis le mode Auto, sans visiter la destination", async (sample) => {
    const outbound = jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Réseau interdit"));
    try {
      const response = await submit(sample);
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data.risk).not.toBe("uncertain");
      expect(data.regex.triggers).toEqual(expect.arrayContaining([expect.objectContaining({ type: "health-portal-lookalike" })]));
      expect(outbound).not.toHaveBeenCalled();
    } finally { outbound.mockRestore(); }
  });

  it.each(["https://www.monespacesante.fr/", "https://centre-sante.example/"])(
    "ne déclenche pas la règle sur le portail officiel ou un domaine générique (%s)", async (value) => {
      const outbound = jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Réseau interdit"));
      try {
        const response = await submit({value, type:"url"});
        expect(response.status).toBe(200);
        const { data } = await response.json();
        expect((data.regex.triggers as { type: string }[]).map(t => t.type)).not.toContain("health-portal-lookalike");
        expect(outbound).not.toHaveBeenCalled();
      } finally { outbound.mockRestore(); }
    },
  );
});

describe("lot inattendu avec une identité Doctolib incohérente", () => {
  const subject = "Confirmez maintenant avant expiration";
  const value = "Vous avez été sélectionné parmi les gagnants. Nous avons le plaisir de vous offrir un kit de premiers secours.";
  const sender = { senderName: "Doctolib", senderEmail: "notification@expediteur-fictif.example", subject };
  const outside = "https://offre-fictive.example/confirmation";
  const signal = "brand-sender-prize-mismatch";

  it.each([{ links: [outside] }, { links: ["https://www.doctolib.fr/", outside] }])(
    "détecte le scénario complet sans contacter les domaines (%j)", async ({ links }) => {
      const outbound = jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Réseau interdit"));
      try {
        const response = await submit({
          type: "email", value, contextFields: sender, emailLinks: links,
        });
        expect(response.status).toBe(200);
        const { data } = await response.json();
        expect(data.risk).toBe("dangerous");
        expect(data.regex.triggers).toEqual(expect.arrayContaining([expect.objectContaining({ type: signal })]));
        expect(outbound).not.toHaveBeenCalled();
      } finally { outbound.mockRestore(); }
    },
  );

  it.each([
    { email: "rendez-vous@doctolib.fr", body: value, links: [outside] },
    { email: "news@email.doctolib.com", body: value, links: [outside] },
    { email: sender.senderEmail, body: value, links: ["https://www.doctolib.fr/"] },
    { email: sender.senderEmail, body: "Votre rendez-vous est confirmé pour jeudi.", links: [outside] },
    { email: sender.senderEmail, body: value, links: [outside], name: "Cabinet du Parc" },
    { email: sender.senderEmail, body: value, links: [] },
  ])("n’ajoute pas le signal quand il manque un indice (%j)", async ({ email, body, links, name }) => {
    const outbound = jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Réseau interdit"));
    try {
      const response = await submit({
        type: "email", value: body, contextFields: { ...sender, subject: "", senderName: name ?? sender.senderName, senderEmail: email }, emailLinks: links,
      });
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(data.regex.triggers).not.toEqual(expect.arrayContaining([expect.objectContaining({ type: signal })]));
      expect(outbound).not.toHaveBeenCalled();
    } finally { outbound.mockRestore(); }
  });
});
