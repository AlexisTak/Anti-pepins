import { z } from "zod";
import { scoreToRisk } from "./constants";
import { minimizeProviderText } from "./provider-data-minimization";
import type { AIResult } from "./types";

const Fields = z.object({
  score: z.number().int().min(0).max(100),
  risk: z.enum(["safe", "low", "suspicious", "dangerous", "critical"]),
  type: z.enum([
    "phishing", "fake-website", "scam-call", "investment", "romance",
    "social-engineering", "tech-support", "fake-delivery", "brouteur",
    "lottery", "crypto-scam", "impersonation", "unknown",
  ]),
  explanation: z.string().max(1500),
  confidence: z.number().min(0).max(100),
  language: z.enum(["fr", "en", "other", "unknown"])
    .transform((value): "fr" | "en" | "unknown" => value === "other" ? "unknown" : value)
    .default("unknown"),
  indicators: z.array(z.string().max(200)).max(20).default([]),
  evidence: z.array(z.object({ excerpt: z.string().min(8).max(160) })).max(5).default([]),
});
const checks = ({ score, risk }: z.infer<typeof Fields>) => risk === scoreToRisk(score);
const TextAnswer = Fields.refine(checks, "Score et risque incohérents");
const VisionAnswer = Fields.extend({ extractedText: z.string().max(5000) })
  .refine(checks, "Score et risque incohérents");

function readJson(content: string): unknown {
  const clean = content.trim();
  const fenced = /^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i.exec(clean);
  return JSON.parse(fenced ? fenced[1] : clean) as unknown;
}

function normalizeEvidence(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

function verifiedAnswer(
  answer: z.infer<typeof Fields>,
  submittedText: string,
): AIResult {
  const { evidence, ...fields } = answer;
  const source = normalizeEvidence(submittedText);
  const hits = new Set(evidence
    .map(({ excerpt }) => normalizeEvidence(excerpt))
    .filter(excerpt => excerpt.length >= 8 && /\p{L}/u.test(excerpt) && source.includes(excerpt)));
  return {
    ...fields,
    // These are display strings, not facts, instructions or actions.
    explanation: minimizeProviderText(fields.explanation).slice(0, 1500),
    indicators: fields.indicators.map(indicator => minimizeProviderText(indicator).slice(0, 200)),
    source: "ollama",
    verification: { groundedQuotes: hits.size },
  };
}

export function verifyOllamaText(content: string, submittedText: string): AIResult {
  return verifiedAnswer(TextAnswer.parse(readJson(content)), submittedText);
}

export function verifyOllamaVision(content: string): AIResult & { extractedText: string } {
  const { extractedText, ...answer } = VisionAnswer.parse(readJson(content));
  // OCR and the assessment come from the same model: not independent evidence.
  return { ...verifiedAnswer(answer, extractedText), extractedText };
}

/** A cloud opinion is never strong proof on its own and cannot erase local facts. */
export function effectiveOllamaAssessment<T extends AIResult>(assessment: T): T {
  if (assessment.source !== "ollama") return assessment;
  const grounded = (assessment.verification?.groundedQuotes ?? 0) > 0;
  const score = Math.min(assessment.score, grounded && assessment.confidence >= 60 ? 50 : 29);
  return { ...assessment, score, risk: scoreToRisk(score) };
}
