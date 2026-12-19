import { compareClefSyntheticText } from "../ollama-clef";
const fixture = "Banque Exemple : urgent. OTP : 654321";
const opts = { allowNetwork: true, apiKey: "test-key-not-real" };

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it("never touches the network without explicit opt in", async () => {
  const mock = jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network disabled"));
  await expect(compareClefSyntheticText(fixture)).resolves.toEqual({ ok: false, reason: "disabled" });
  expect(mock).not.toHaveBeenCalled();
});

it("posts a minimized fixture on fixed System One endpoint and returns a signal only", async () => {
  const mock = jest.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ model: "clef-2", answers: { solicitation_signal: { type: "noul", noul: 0.8, verdict: "ignored" } } }),
  );
  await expect(compareClefSyntheticText(fixture, opts)).resolves.toEqual({ ok: true, signalProbability: 0.8 });
  const [url, init] = mock.mock.calls[0];
  expect(url).toBe("https://ollama.com/v1/systemone");
  expect(init).toMatchObject({ redirect: "error", cache: "no-store" });
  const body = JSON.parse(String(init?.body));
  expect(body).toMatchObject({ model: "clef-2", state: "Banque Exemple : urgent. OTP : [code masqué]" });
});

it.each([
  JSON.stringify({ answers: { solicitation_signal: { type: "noul", noul: 1.1 } } }),
  "x".repeat(16_385),
])("rejects malformed or oversized responses", async (body) => {
  jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body));
  await expect(compareClefSyntheticText(fixture, opts)).resolves.toEqual({ ok: false, reason: "invalid_response" });
});

it("limits response-read time even after headers arrive", async () => {
  jest.useFakeTimers();
  jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response(new ReadableStream()));
  const pending = compareClefSyntheticText(fixture, opts);
  await jest.advanceTimersByTimeAsync(5000);
  await expect(pending).resolves.toEqual({ ok: false, reason: "timeout" });
});
