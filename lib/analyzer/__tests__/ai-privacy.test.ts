import { analyzeImageWithAI, analyzeWithAI } from "../ai";
import { AIBudgetError, withAIBudget } from "../ai-budget";

jest.mock("../ai-budget", () => {
  const { AIBudgetError } = jest.requireActual<typeof import("../ai-budget")>("../ai-budget");
  return { AIBudgetError, isAIDispatchConfigured: () => true, withAIBudget: jest.fn(async (dispatch: () => Promise<unknown>) => dispatch()) };
});

const fixtureText = "Texte synthétique privé à ne pas enregistrer";
const originalEnv = process.env;
beforeEach(() => {
  jest.clearAllMocks();
  process.env = { NODE_ENV: "test", AI_PROVIDER: "ollama", OLLAMA_API_KEY: "synthetic-only" };
});
afterEach(() => {
  process.env = originalEnv;
  jest.restoreAllMocks();
});

function mockReply(content: string, status = 200) {
  return jest.spyOn(globalThis, "fetch").mockImplementation(async () =>
    new Response(status === 200 ? JSON.stringify({ done: true, message: { role: "assistant", content } }) : content, { status }),
  );
}

function validReply() {
  return JSON.stringify({
    score: 0,
    risk: "safe",
    type: "unknown",
    explanation: "Aucun signal détecté dans le test.",
    confidence: 90,
    language: "fr",
    indicators: [],
    extractedText: fixtureText,
  });
}

// Image PNG de test de 3 × 2 px, sans donnée utilisateur.
const image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEElEQVQImWP4oBEFQQxwFgBaUAitSyAuYAAAAABJRU5ErkJggg==";

it("retourne l’OCR à l’appelant sans lire ni écrire le cache", async () => {
  const fetchMock = mockReply(validReply());

  await expect(analyzeImageWithAI(image)).resolves.toMatchObject({ extractedText: fixtureText });
  await expect(analyzeImageWithAI(image)).resolves.toMatchObject({ extractedText: fixtureText });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("ne réutilise pas une analyse de texte même si la demande est identique", async () => {
  const fetchMock = mockReply(validReply());

  await expect(analyzeWithAI(fixtureText)).resolves.toMatchObject({ source: "ollama" });
  await expect(analyzeWithAI(fixtureText)).resolves.toMatchObject({ source: "ollama" });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ cache: "no-store" });
});

it("ne journalise ni la réponse vision malformée ni le corps d’une erreur fournisseur", async () => {
  const logs = jest.spyOn(console, "error").mockImplementation(() => {});
  mockReply(fixtureText);
  await expect(analyzeImageWithAI(image)).rejects.toThrow("La capture");

  const visionLogArgs = JSON.stringify(logs.mock.calls);
  jest.restoreAllMocks();
  const providerLogs = jest.spyOn(console, "error").mockImplementation(() => {});
  mockReply(fixtureText, 500);
  await expect(analyzeWithAI(fixtureText)).resolves.toMatchObject({ source: "heuristic" });

  expect(visionLogArgs).not.toContain(fixtureText);
  expect(JSON.stringify(providerLogs.mock.calls)).not.toContain(fixtureText);
});

it("ne contacte pas le fournisseur si le budget refuse la réservation", async () => {
  const fetchMock = mockReply(validReply());
  const reserve = jest.mocked(withAIBudget);
  reserve.mockRejectedValueOnce(new AIBudgetError("daily_limit"));
  await expect(analyzeWithAI(fixtureText)).resolves.toMatchObject({ source: "heuristic" });

  reserve.mockRejectedValueOnce(new AIBudgetError("concurrent_limit"));
  await expect(analyzeImageWithAI(image)).rejects.toThrow("La capture");
  expect(reserve).toHaveBeenCalledTimes(2);
  expect(fetchMock).not.toHaveBeenCalled();
});
