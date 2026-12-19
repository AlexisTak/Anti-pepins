import { getRecommendations } from "../scoring";

const originalEnv = process.env;
const message = "Achète deux coupons et lis-moi les chiffres au dos.";

beforeEach(() => {
  jest.resetModules();
  process.env = { NODE_ENV: "test", AI_PROVIDER: "ollama", OLLAMA_API_KEY: "mock" };
  jest.doMock("../ai-budget", () => ({ isAIDispatchConfigured: () => true, withAIBudget: async (dispatch: () => Promise<unknown>) => dispatch() }));
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  process.env = originalEnv;
  jest.restoreAllMocks();
  jest.dontMock("../ai-budget");
});

function reply(score: number, risk: string, confidence: number) {
  return JSON.stringify({ score, risk, confidence, type: "unknown", explanation: "Test" });
}

function mockCompletion(content: string) {
  return jest.spyOn(globalThis, "fetch").mockImplementation(async () =>
    Response.json({ done: true, message: { role: "assistant", content } })
  );
}

it.each([
  ["désactivée", ""],
  ["JSON tronqué", '{"score":'],
  ["score contradictoire", reply(0, "critical", 100)],
  ["danger à faible confiance", reply(95, "critical", 20)],
])("ne rassure pas après une analyse IA %s", async (_, content) => {
  if (!content) delete process.env.OLLAMA_API_KEY;
  const fetch = mockCompletion(content);
  const { analyze } = await import("../index");
  const result = await analyze({ type: "message", value: message });
  expect(result.risk).toBe("uncertain");
  expect(result.recommendation).toBe(getRecommendations("uncertain").text);
  expect(result.aiVerdict).toBeUndefined();
  expect(fetch.mock.calls.length).toBe(content ? 1 : 0);
});

it("analyse le contexte bancaire même sur un domaine répertorié", async () => {
  const fetch = mockCompletion(reply(2, "safe", 95));
  const { analyze } = await import("../index");
  const result = await analyze({
    type: "url", value: "https://forms.google.com/",
    context: "Donnez votre code secret et votre numéro de carte bancaire.",
  });
  expect(fetch).toHaveBeenCalled();
  expect(result.score).toBeGreaterThanOrEqual(30);
});

it("ne présente pas un verdict tronqué comme complet", async () => {
  mockCompletion(reply(2, "safe", 95));
  const { analyze, analyzeQuick } = await import("../index");
  expect((await analyze({ type: "text", value: "bonjour ".repeat(1100) })).risk).toBe("uncertain");
  expect(analyzeQuick("https://forms.google.com/", "url").risk).not.toBe("safe");
  expect(analyzeQuick("https://amaz0n.com/", "url").risk).toBe("critical");
});
