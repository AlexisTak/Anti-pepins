import sharp from "sharp";
import { CORPUS } from "./fixtures/corpus";
import { minimizeProviderText } from "../provider-data-minimization";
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

function alertWithQuote(value: string) {
  request.mockResolvedValueOnce(JSON.stringify({
    ...output, type: "phishing", score: 95, risk: "critical",
    evidence: [{ excerpt: minimizeProviderText(value).slice(0, 60).trim() }],
  }));
}

it.each([
  "sms-colis-sans-lien", "sms-otp", "sms-laposte", "sms-voisin",
  "legit-msg-01", "legit-msg-02", "legit-msg-03", "legit-msg-brand-02", "legit-msg-poste-01",
])("une citation exacte ne suffit pas à rendre suspect %s", async id => {
  const entry = CORPUS.find(row => row.id === id && !row.isScam)!;
  alertWithQuote(entry.value);
  const result = await analyze({ type: entry.type, value: entry.value });
  expect(request).toHaveBeenCalledTimes(1);
  expect(result.score).toBeLessThan(30);
  expect(result.risk).toBe("uncertain");
  expect(result.aiVerdict).toBeUndefined();
});

it.each([
  "Votre colis est arrivé. Consultez https://suivi-express.example/retrait",
  "Es-tu libre pour un entretien ? Envoie une copie de ta pièce d’identité.",
  "Virement effectué hier. Merci de payer le solde.",
])("conserve un avis étayé en présence d’une demande risquée : %s", async value => {
  alertWithQuote(value);
  expect((await analyze({ type: "message", value, skipAI: true })).score).toBeLessThan(30);
  expect((await analyze({ type: "message", value })).score).toBe(50);
});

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
  request.mockResolvedValueOnce(JSON.stringify({ ...output, confidence: 35 }));
  const result = await analyze({ type: "text", value: "Bonjour, appellez-moi au 06 12 34 56 78 pour confirmer." });
  expect(request).toHaveBeenCalledTimes(1);
  const arg = request.mock.calls[0][0];
  expect(arg.model).toBe("gemma4:31b");
  expect(arg.prompt).not.toContain("06 12 34 56 78");
  expect(result.risk).toBe("uncertain");
});

it.each([[5, "safe"], [22, "low"]] as const)("conserve le verdict fiable à %i", async (score, risk) => {
  request.mockResolvedValueOnce(JSON.stringify({ ...output, score, risk }));
  const result = await analyze({ type: "message", value: "On se retrouve demain à la gare ?" });
  expect(result).toMatchObject({ score, risk, reviewMethod: "ollama" });
});

it("distingue l’échec du fournisseur du mode local", async () => {
  const input = { type: "message" as const, value: "On se retrouve demain à la gare ?" };
  request.mockRejectedValueOnce(new OllamaChatError("timeout"));
  expect(await analyze(input)).toMatchObject({ risk: "uncertain", reviewMethod: "fallback" });
  expect(await analyze({ ...input, skipAI: true })).toMatchObject({ risk: "uncertain", reviewMethod: "local" });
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
  process.env.OLLAMA_VISION_MODEL = "gemma4:31b";
  const png = await sharp({ create: { width: 7, height: 7, channels: 3, background: "white" } }).png().toBuffer();
  const data = "data:image/png;base64," + png.toString("base64");
  request.mockResolvedValueOnce(JSON.stringify({ ...output, extractedText: "Capture fictive" }));
  await expect(analyzeImageWithAI(data)).resolves.toMatchObject({ source: "ollama", extractedText: "Capture fictive" });
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toMatchObject({ model: "gemma4:31b", imageBase64: expect.stringMatching(/^[A-Za-z0-9+/=]+$/) });
});

it("keeps vision off separately in production with text configured", () => {
  jest.replaceProperty(process, "env", { NODE_ENV:"production", AI_PROVIDER:"ollama", OLLAMA_API_KEY:"fixture", AI_PROVIDER_LIMITS_CONFIRMED:"true", AI_PUBLIC_RATE_LIMIT_CONFIRMED:"true", AI_DAILY_CALL_LIMIT:"40", AI_MAX_CONCURRENT_CALLS:"1" });
  expect(isAIConfigured()).toBe(true);
  expect(isAIVisionConfigured()).toBe(false);
  process.env.OLLAMA_VISION_ENABLED = "true";
  expect(isAIVisionConfigured()).toBe(true);
});

function clefResponse(noul: number) {
  return Response.json({ answers: { solicitation_signal: { type: "noul", noul } } });
}

it("adds a strong Clef signal to the eligible text result without changing its verdict", async () => {
  jest.replaceProperty(process, "env", {
    NODE_ENV: "development", AI_PROVIDER: "ollama", OLLAMA_API_KEY: "test-fixture",
    OLLAMA_TEXT_MODEL: "gpt-oss:120b", OLLAMA_CLEF_ENABLED: "true",
  });
  const external = jest.spyOn(globalThis, "fetch").mockResolvedValue(clefResponse(0.94));
  const value = "Bonjour, tu peux appeler le 06 12 34 56 78 pour confirmer la date ?";
  const withClef = await analyze({ type: "text", value });
  process.env.OLLAMA_CLEF_ENABLED = "false";
  const withoutClef = await analyze({ type: "text", value });
  expect(withClef.clefSolicitation).toBe(true);
  expect(withoutClef.clefSolicitation).toBeUndefined();
  expect(withClef).toMatchObject({ score: withoutClef.score, risk: withoutClef.risk, recommendation: withoutClef.recommendation });
  expect(request.mock.calls[0][0].model).toBe("gpt-oss:120b");
  expect(external).toHaveBeenCalledTimes(1);
  expect(external.mock.calls[0][0]).toBe("https://ollama.com/v1/systemone");
  expect(String(external.mock.calls[0][1]?.body)).not.toContain("06 12 34 56 78");
});

it("does not accept an uncorroborated, failed or primary-model supplied Clef signal", async () => {
  jest.replaceProperty(process, "env", {
    NODE_ENV: "development", AI_PROVIDER: "ollama", OLLAMA_API_KEY: "test-fixture",
    OLLAMA_CLEF_ENABLED: "true",
  });
  request.mockResolvedValue(JSON.stringify({ ...output, clefSolicitation: true }));
  const external = jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(clefResponse(0.89))
    .mockRejectedValueOnce(new Error("network unavailable"));
  await expect(analyzeWithAI("Texte de recette.", { includeClef: true })).resolves.toEqual(
    expect.not.objectContaining({ clefSolicitation: true }),
  );
  await expect(analyzeWithAI("Texte de recette.", { includeClef: true })).resolves.toMatchObject({ source: "ollama" });
  expect(external).toHaveBeenCalledTimes(2);
});

it.each(["production", "vercel", "one-slot", "no-budget"])(
  "skips Clef instead of bypassing protection: %s", async (mode) => {
    jest.replaceProperty(process, "env", {
      NODE_ENV: mode === "production" ? "production" : "development",
      VERCEL: mode === "vercel" ? "1" : undefined,
      AI_PROVIDER: "ollama", OLLAMA_API_KEY: "test-fixture", OLLAMA_CLEF_ENABLED: "true",
      AI_PROVIDER_LIMITS_CONFIRMED: "true", AI_PUBLIC_RATE_LIMIT_CONFIRMED: "true",
      AI_DAILY_CALL_LIMIT: mode === "no-budget" ? "0" : "100000",
      AI_MAX_CONCURRENT_CALLS: mode === "one-slot" ? "1" : "2",
    });
    const external = jest.spyOn(globalThis, "fetch").mockResolvedValue(clefResponse(0.99));
    const result = await analyzeWithAI("Texte de recette.", { includeClef: true });
    expect(result.source).toBe(mode === "no-budget" ? "heuristic" : "ollama");
    expect(result.clefSolicitation).toBeUndefined();
    expect(external).not.toHaveBeenCalled();
  },
);

it("does not send OCR, context or a skipAI request to Clef", async () => {
  jest.replaceProperty(process, "env", {
    NODE_ENV: "development", AI_PROVIDER: "ollama", OLLAMA_API_KEY: "test-fixture",
    OLLAMA_CLEF_ENABLED: "true",
  });
  const external = jest.spyOn(globalThis, "fetch").mockResolvedValue(clefResponse(0.99));
  await analyze({ type: "text", value: "Bonjour.", skipAI: true });
  await analyze({ type: "text", value: "Bonjour.", context: "Contexte fictif." });
  const png = await sharp({ create: { width: 7, height: 7, channels: 3, background: "white" } }).png().toBuffer();
  request.mockResolvedValueOnce(JSON.stringify({ ...output, extractedText: "Capture fictive" }));
  await analyzeImageWithAI("data:image/png;base64," + png.toString("base64"));
  expect(external).not.toHaveBeenCalled();
});

it("routes the production defaults to GPT-OSS for text and Gemma for vision, without Clef", async () => {
  jest.replaceProperty(process, "env", {
    NODE_ENV: "production", AI_PROVIDER: "ollama", OLLAMA_API_KEY: "test-fixture",
    AI_PROVIDER_LIMITS_CONFIRMED: "true", AI_PUBLIC_RATE_LIMIT_CONFIRMED: "true",
    AI_DAILY_CALL_LIMIT: "100000", AI_MAX_CONCURRENT_CALLS: "2",
    OLLAMA_VISION_ENABLED: "true", OLLAMA_CLEF_ENABLED: "true",
  });
  const external = jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("No non-mocked provider calls"));
  await analyzeWithAI("Recette fictive.", { includeClef: true });
  const image = await sharp({ create: { width: 7, height: 7, channels: 3, background: "white" } }).png().toBuffer();
  request.mockResolvedValueOnce(JSON.stringify({ ...output, extractedText: "Capture fictive" }));
  await analyzeImageWithAI("data:image/png;base64," + image.toString("base64"));
  expect(request.mock.calls.map(([args]) => args.model)).toEqual(["gpt-oss:120b", "gemma4:31b"]);
  expect(external).not.toHaveBeenCalled();
});
