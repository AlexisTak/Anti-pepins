import type { AnalysisResult } from "./types";
import { scoreToRisk } from "./constants";
import { calculateFinalScore, getRecommendations } from "./scoring";
import { analyzeBrandUsage, detectBrandSenderPrizeMismatch, detectHealthSenderMismatch, standaloneWeightFor } from "./brand";
import { extractEntities } from "./extract";
import { sanitize } from "./sanitize";

/** Fusion monotone : les pièces jointes ne peuvent pas blanchir le contenu. */
export function mergeAnalysisEvidence(
  base: AnalysisResult,
  evidence: readonly AnalysisResult[],
): AnalysisResult {
  const results = [base, ...evidence];
  const score = Math.max(...results.map((result) => result.score));
  const risk = score < 30 && results.some(r => r.risk === "uncertain") ? "uncertain" : scoreToRisk(score);
  const guidance = getRecommendations(risk);
  const strongestAI = results
    .filter((result) => result.ai && result.ai.source !== "heuristic")
    .sort((a, b) => (b.ai?.score ?? 0) - (a.ai?.score ?? 0))[0];
  // Ne pas présenter un avis rassurant sur le seul texte comme l'avis global.
  const aiSource = risk === "uncertain" || (score >= 30 && (strongestAI?.ai?.score ?? 0) < 30)
    ? undefined : strongestAI;
  return {
    ...base,
    score,
    risk,
    recommendation: risk !== base.risk ? guidance.text : base.recommendation,
    actions: risk !== base.risk ? guidance.actions : base.actions,
    ai: aiSource?.ai ?? null,
    aiVerdict: aiSource?.aiVerdict,
    scamTypes: [...new Set(results.flatMap((result) => result.scamTypes))],
    triggers: [...new Set(results.flatMap((result) => result.triggers))],
    regex: {
      score: Math.max(...results.map((result) => result.regex.score)),
      triggers: results.flatMap((result) => result.regex.triggers),
      details: base.regex.details,
    },
  };
}

/** Une marque peut être dans la capture et sa destination dans le champ liens. */
export function analyzeEvidenceContext(
  texts: readonly string[],
  links: readonly string[],
  sender?: Readonly<{ senderName?: string; senderEmail?: string }>,
): AnalysisResult {
  const text = texts.filter((value) => value.trim()).map((value) => sanitize(value, "text")).join("\n");
  const urls = [...new Set([...links, ...extractEntities(text, 10).urls])];
  const base = analyzeBrandUsage(text, urls);
  const senderMismatch = sender
    ? detectHealthSenderMismatch(sender, text, urls) ?? detectBrandSenderPrizeMismatch(sender, text, urls)
    : null;
  const triggers = senderMismatch ? [...base.triggers, senderMismatch] : base.triggers;
  return calculateFinalScore({
    score: Math.max(0, ...triggers.map((trigger) => standaloneWeightFor(trigger.type))),
    triggers,
    details: {},
  }, null, "message", "");
}
