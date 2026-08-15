/**
 * @file ai-credentials.test.ts
 * Comportement face à une clé Mistral rejetée.
 *
 * Un 401 est une erreur de configuration, pas un incident passager : le
 * réessayer coûte deux allers-retours pour un échec certain, et laisser
 * `isAIConfigured()` répondre « oui » fait annoncer au frontend une analyse IA
 * qui n'a jamais eu lieu.
 */

const ORIGINAL_KEY = process.env.MISTRAL_API_KEY;

/** Réponse de complétion valide, au format attendu par `parseAIResponse`. */
const CHAT_OK = JSON.stringify({
  choices: [
    {
      message: {
        content: JSON.stringify({
          score: 85,
          risk: "critical",
          type: "fake-delivery",
          explanation: "Faux avis de livraison usurpant un transporteur.",
          confidence: 95,
          language: "fr",
          indicators: ["usurpation de transporteur"],
        }),
      },
    },
  ],
});

describe("rejet des identifiants Mistral", () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.resetModules();
    process.env.MISTRAL_API_KEY = "cle-de-test-invalide";
    delete process.env.MISTRAL_AGENT_ID;
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    fetchSpy?.mockRestore();
    jest.restoreAllMocks();
    if (ORIGINAL_KEY === undefined) delete process.env.MISTRAL_API_KEY;
    else process.env.MISTRAL_API_KEY = ORIGINAL_KEY;
  });

  // Un `Response` ne peut être lu qu'une fois : il faut en construire un neuf à
  // chaque appel, sinon la deuxième tentative lit un corps déjà consommé.
  function mockMistral(status: number, body: string) {
    fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(new Response(body, { status })));
  }

  it("n'effectue qu'une seule tentative sur un 401", async () => {
    mockMistral(401, '{"detail":"Invalid API Key"}');
    const { analyzeWithAI } = await import("../ai");

    const result = await analyzeWithAI("Votre colis est bloqué, payez 1,99€");

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    // L'analyse aboutit quand même, via le repli local.
    expect(result.source).toBe("heuristic");
  });

  it("cesse d'annoncer l'IA comme disponible après un rejet", async () => {
    mockMistral(401, '{"detail":"Invalid API Key"}');
    const { analyzeWithAI, isAIConfigured } = await import("../ai");

    expect(isAIConfigured()).toBe(true);
    await analyzeWithAI("contenu quelconque");
    expect(isAIConfigured()).toBe(false);
  });

  it("réessaie en revanche sur une panne serveur passagère", async () => {
    mockMistral(500, "Internal Server Error");
    const { analyzeWithAI, isAIConfigured } = await import("../ai");

    await analyzeWithAI("contenu quelconque");

    expect(fetchSpy.mock.calls.length).toBeGreaterThan(1);
    // Une panne passagère ne doit pas condamner la configuration.
    expect(isAIConfigured()).toBe(true);
  });

  it("resetAICredentialState relâche le verrou", async () => {
    mockMistral(401, '{"detail":"Invalid API Key"}');
    const { analyzeWithAI, isAIConfigured, resetAICredentialState } = await import("../ai");

    await analyzeWithAI("contenu quelconque");
    expect(isAIConfigured()).toBe(false);

    resetAICredentialState();
    expect(isAIConfigured()).toBe(true);
  });
});

/**
 * Un `MISTRAL_AGENT_ID` invalide (agent d'un autre espace de travail, supprimé,
 * mauvaise version) faisait échouer `conversations.start` et rabattait TOUT le
 * service sur l'heuristique locale — alors que l'API de complétion répond
 * parfaitement avec la même clé et le même prompt système.
 */
describe("bascule agent → complétion", () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.resetModules();
    process.env.MISTRAL_API_KEY = "cle-de-test";
    process.env.MISTRAL_AGENT_ID = "ag_inexistant";
    process.env.MISTRAL_AGENT_VERSION = "1";
    jest.spyOn(console, "error").mockImplementation(() => {});
    // L'agent est injoignable : c'est le scénario constaté en production.
    jest.doMock("@mistralai/mistralai", () => ({
      Mistral: class {
        beta = {
          conversations: {
            start: () => Promise.reject(new Error("API error occurred: Status 500")),
          },
        };
      },
    }));
  });

  afterEach(() => {
    fetchSpy?.mockRestore();
    jest.restoreAllMocks();
    jest.dontMock("@mistralai/mistralai");
    delete process.env.MISTRAL_AGENT_ID;
    delete process.env.MISTRAL_AGENT_VERSION;
    if (ORIGINAL_KEY === undefined) delete process.env.MISTRAL_API_KEY;
    else process.env.MISTRAL_API_KEY = ORIGINAL_KEY;
  });

  it("produit une vraie analyse IA malgré un agent en panne", async () => {
    fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(new Response(CHAT_OK, { status: 200 })));

    const { analyzeWithAI } = await import("../ai");
    const result = await analyzeWithAI("Votre colis DHL est bloqué");

    // Sans la bascule, on retomberait sur `source: "heuristic"`.
    expect(result.source).toBe("mistral");
    expect(result.score).toBe(85);
    expect(fetchSpy).toHaveBeenCalled();
  });

  it("ne retente plus l'agent une fois qu'il s'est révélé injoignable", async () => {
    fetchSpy = jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(() => Promise.resolve(new Response(CHAT_OK, { status: 200 })));

    const { analyzeWithAI, clearAICache } = await import("../ai");
    await analyzeWithAI("premier message suspect");
    clearAICache();
    const second = await analyzeWithAI("second message suspect, différent");

    expect(second.source).toBe("mistral");
  });

  it("laisse remonter un rejet d'identifiants plutôt que de le masquer", async () => {
    // Une clé invalide concerne les deux endpoints : inutile de basculer.
    jest.doMock("@mistralai/mistralai", () => ({
      Mistral: class {
        beta = {
          conversations: { start: () => Promise.reject({ status: 401 }) },
        };
      },
    }));
    fetchSpy = jest.spyOn(globalThis, "fetch");

    const { analyzeWithAI, isAIConfigured } = await import("../ai");
    const result = await analyzeWithAI("contenu quelconque");

    expect(result.source).toBe("heuristic");
    expect(isAIConfigured()).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

// Ce fichier n'utilise que des imports dynamiques : sans cet export il serait
// traité comme un script, et ses constantes de haut niveau entreraient en
// collision avec celles des autres fichiers de test.
export {};
