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

  function mockMistral(status: number, body: string) {
    fetchSpy = jest.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(body, { status }),
    );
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
