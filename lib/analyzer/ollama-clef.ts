import "server-only";
import { z } from "zod";
import { minimizeProviderText } from "./provider-data-minimization";
import { readBoundedJson } from "./read-bounded-json";

const ENDPOINT = "https://ollama.com/v1/systemone";
const MODEL = "clef-2";
const RESPONSE_LIMIT = 16_384;
const INPUT_LIMIT = 8_000;
const TIMEOUT_MS = 5_000;

const resultSchema = z.object({
  answers: z.object({
    solicitation_signal: z.object({ type: z.literal("noul"), noul: z.number().min(0).max(1) }),
  }),
});

export type ClefComparison = { ok: true; signalProbability: number }
  | { ok: false; reason: "disabled" | "missing_key" | "invalid_input" | "timeout" | "unavailable" | "invalid_response" };

/** Experimental comparison signal, not a verdict. Call only with synthetic benchmark fixtures. */
export async function compareClefSyntheticText(
  syntheticText: string,
  { allowNetwork, apiKey }: { allowNetwork?: boolean; apiKey?: string } = {},
): Promise<ClefComparison> {
  if (allowNetwork !== true) return { ok: false, reason: "disabled" };
  const key = apiKey?.trim();
  if (!key || /\s/.test(key)) return { ok: false, reason: "missing_key" };
  if (!syntheticText.trim() || syntheticText.length > INPUT_LIMIT) {
    return { ok: false, reason: "invalid_input" };
  }

  const state = minimizeProviderText(syntheticText);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<ClefComparison>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve({ ok: false, reason: "timeout" });
    }, TIMEOUT_MS);
  });
  const call = (async (): Promise<ClefComparison> => {
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
        body: JSON.stringify({
          model: MODEL,
          state,
          questions: {
            solicitation_signal: {
              type: "noul",
              instructions: "Does this message ask the recipient for a payment, a secret code, or account credentials under a claim of urgency or authority?",
            },
          },
        }),
      });
      if (!response.ok) {
        void response.body?.cancel().catch(() => undefined);
        return { ok: false, reason: "unavailable" };
      }
      const payload = await readBoundedJson(response, RESPONSE_LIMIT);
      if (!payload.ok) return { ok: false, reason: "invalid_response" };
      const parsed = resultSchema.safeParse(payload.value);
      return parsed.success
        ? { ok: true, signalProbability: parsed.data.answers.solicitation_signal.noul }
        : { ok: false, reason: "invalid_response" };
    } catch {
      return { ok: false, reason: controller.signal.aborted ? "timeout" : "unavailable" };
    }
  })();
  try {
    return await Promise.race([call, timeout]);
  } finally {
    clearTimeout(timer!);
  }
}
