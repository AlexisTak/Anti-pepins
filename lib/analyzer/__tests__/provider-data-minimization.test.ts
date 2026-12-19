import { minimizeProviderText } from "../provider-data-minimization";

it("masque un code de connexion avant tout envoi", () => {
  expect(minimizeProviderText("Votre code de connexion est 123456."))
    .toBe("Votre code de connexion est [code masqué].");
});

const raw = "Banque Exemple : urgent, confirmez 24,50 € avant 18 h. "
  + "Écrivez à test-contact@banque.example ou ouvrez https://login:synthetique@avis.example/aide?token=texte-prive&motif=urgence. "
  + "IBAN FR14 2004 1010 0505 0001 3M02 606. Carte 4111 1111 1111 1111 ; OTP : 654321.";

function expectSafeEvidence(text: string) {
  expect(text).toContain("Banque Exemple : urgent, confirmez 24,50 € avant 18 h");
  expect(text).toContain("@banque.example");
  expect(text).toContain("@avis.example/aide?token=[valeur masquée]&motif=urgence");
  expect(text).toContain("IBAN [IBAN masqué]");
  expect(text).toContain("Carte [numéro de carte masqué]");
  expect(text).toContain("OTP : [code masqué]");
  for (const value of ["test-contact", "login:synthetique", "texte-prive", "FR14", "4111", "654321"]) {
    expect(text).not.toContain(value);
  }
}

it("retire les identifiants ciblés sans effacer domaine, urgence ni demande de paiement", () => {
  expectSafeEvidence(minimizeProviderText(raw));
});

it("ne change pas une demande de code sans valeur, un code postal ou un numéro de registre", () => {
  const ordinary = "Communiquez votre code de confirmation. Code postal : 75000. SIRET : 30000000000004.";
  expect(minimizeProviderText(ordinary)).toBe(ordinary);
});

it("masque aussi un IBAN compact saisi en minuscules", () => {
  expect(minimizeProviderText("IBAN de destination : fr1420041010050500013m02606")).toBe(
    "IBAN de destination : [IBAN masqué]",
  );
});

const reply = JSON.stringify({
  score: 0, risk: "safe", type: "unknown", confidence: 90,
  explanation: "Réponse simulée", language: "fr", indicators: [],
});

beforeEach(() => {
  jest.resetModules();
  jest.replaceProperty(process, "env", { NODE_ENV: "test", AI_PROVIDER: "ollama", OLLAMA_API_KEY: "synthetic-test-only" });
  jest.doMock("../ai-budget", () => ({
    isAIDispatchConfigured: () => true,
    withAIBudget: async (dispatch: () => Promise<unknown>) => dispatch(),
    AIBudgetError: class extends Error {},
  }));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.dontMock("../ai-budget");
});

it("n’envoie que le texte minimisé à l’API de complétion", async () => {
  const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(JSON.stringify({ done: true, message: { role: "assistant", content: reply } })),
  );
  const { analyzeWithAI } = await import("../ai");

  await expect(analyzeWithAI(raw)).resolves.toMatchObject({ source: "ollama" });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const request = fetchMock.mock.calls[0]?.[1];
  const prompt = JSON.parse(String(request?.body)).messages[1].content;
  expectSafeEvidence(JSON.parse(prompt).untrustedContent);
});
