import sharp from "sharp";
import { analyze, analyzeImageWithAI, analyzeWithAI, isAIConfigured, isAIVisionConfigured, resetAICredentialState } from "../index";
import { OllamaChatError, requestOllamaChat } from "../ollama-cloud";

jest.mock("../ollama-cloud", () => ({
  ...jest.requireActual("../ollama-cloud"),
  requestOllamaChat: jest.fn(),
}));

const request = jest.mocked(requestOllamaChat);
const output = { score: 0, risk: "safe", type: "unknown", confidence: 99, explanation: "Aucun autre indice." };

beforeEach(() => {
  jest.replaceProperty(process, "env", { NODE_ENV: "test", AI_PROVIDER: "ollama", OLLAMA_API_KEY: "test-fixture" });
  resetAICredentialState();
  request.mockReset().mockResolvedValue(JSON.stringify(output));
});

afterEach(() => jest.restoreAllMocks());

it("no key or provider selection means no request", async () => {
  delete process.env.OLLAMA_API_KEY;
  expect(isAIConfigured()).toBe(false);
  await expect(analyzeWithAI("essai")).resolves.toMatchObject({ source: "heuristic" });
  process.env.OLLAMA_API_KEY = "test-fixture";
  delete process.env.AI_PROVIDER;
  await expect(analyzeWithAI("essai")).resolves.toMatchObject({ source: "heuristic" });
  expect(request).not.toHaveBeenCalled();
});

it("uses Gemma by default, receives only minimized text and keeps weak conclusions uncertain", async () => {
  const result = await analyze({ type: "text", value: "Bonjour, appellez-moi au 06 12 34 56 78 pour confirmer." });
  expect(request).toHaveBeenCalledTimes(1);
  const arg = request.mock.calls[0][0];
  expect(arg.model).toBe("gemma4:31b");
  expect(arg.prompt).not.toContain("06 12 34 56 78");
  expect(result.risk).toBe("uncertain");
});

it("doesn't lower a local warning, resubmit OCR, or examine a standalone phone in the cloud", async () => {
  const value = "Pouvez-vous me dicter les six chiffres que vous venez de recevoir ?";
  const local = await analyze({ type: "text", value, skipAI: true });
  const result = await analyze({ type: "text", value });
  expect(result.score).toBeGreaterThanOrEqual(local.score);
  expect(request).toHaveBeenCalledTimes(1);
  await analyze({ type: "phone", value: "0612345678" });
  await analyze({ type: "text", value, skipAI: true });
  expect(request).toHaveBeenCalledTimes(1);
});

it("handles an inconsistent response and stops dispatching after rejected credentials", async () => {
  request.mockResolvedValueOnce(JSON.stringify({ ...output, score: 95 }));
  await expect(analyzeWithAI("essai")).resolves.toMatchObject({ source: "heuristic" });
  request.mockRejectedValueOnce(new OllamaChatError("unauthorized"));
  await analyzeWithAI("essai");
  expect(isAIConfigured()).toBe(false);
  await analyzeWithAI("essai");
  expect(request).toHaveBeenCalledTimes(2);
});


it("uses the chosen vision model with bare base64 and checks OCR", async () => {
  process.env.OLLAMA_VISION_MODEL = "qwen3-vl:235b";
  const png = await sharp({ create: { width: 7, height: 7, channels: 3, background: "white" } }).png().toBuffer();
  const data = "data:image/png;base64," + png.toString("base64");
  request.mockResolvedValueOnce(JSON.stringify({ ...output, extractedText: "Capture fictive" }));
  await expect(analyzeImageWithAI(data)).resolves.toMatchObject({ source: "ollama", extractedText: "Capture fictive" });
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toMatchObject({ model: "qwen3-vl:235b", imageBase64: expect.stringMatching(/^[A-Za-z0-9+/=]+$/) });
});

it("keeps vision off separately in production with text configured", () => {
  jest.replaceProperty(process, "env", { NODE_ENV:"production", AI_PROVIDER:"ollama", OLLAMA_API_KEY:"fixture", AI_PROVIDER_LIMITS_CONFIRMED:"true", AI_PUBLIC_RATE_LIMIT_CONFIRMED:"true", AI_DAILY_CALL_LIMIT:"40", AI_MAX_CONCURRENT_CALLS:"1" });
  expect(isAIConfigured()).toBe(true);
  expect(isAIVisionConfigured()).toBe(false);
  process.env.OLLAMA_VISION_ENABLED = "true";
  expect(isAIVisionConfigured()).toBe(true);
});
