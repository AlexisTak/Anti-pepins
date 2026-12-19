import { z } from "zod";
import { scoreToRisk } from "./constants";
import { extractEntities } from "./extract";
import { extractDomain, isTrustedDomain } from "./url";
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
// Le fournisseur peut citer un paragraphe entier. Écarter cette citation
// sans la tronquer en un fragment qui semblerait constituer une preuve.
const TextAnswer = Fields.extend({
  evidence: z.array(z.object({ excerpt: z.string() })).max(5).default([])
    .transform(items => items.filter(({ excerpt }) => excerpt.length >= 8 && excerpt.length <= 160)),
}).refine(checks, "Score et risque incohérents");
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

// Une citation de suivi, de recrutement ou de remise de code peut être
// authentique sans justifier une alerte. Vérifier tout le message, y compris
// une éventuelle demande ajoutée après une première phrase rassurante.
function isRoutineNotice(text: string): boolean {
  const prose = normalizeEvidence(text).normalize("NFD").replace(/\p{M}/gu, "");
  const receipt = /\b(?:virement|paiement)\b(?=[^.!?]{0,80}\b(?:effectue|realise|recu)\b)/;
  const notification = receipt.test(prose)
    || /\b(?:colis|expediee?|suivi|entretien|order has shipped|releve de compte)\b/.test(prose)
    || /\bcode (?:de (?:connexion|verification|confirmation|securite) )?(?:est|:)\s*(?:\d{4,8}|\[code masque\])/.test(prose);
  if (!notification) return false;
  const sensitive = /\b(?:frais|paiement|payer|payez|reglez|virement|iban|rib|carte|argent|euros?|mot de passe|identifiants?|identite|passeport|urgence|urgent|suspendu|bloque|whatsapp|telegram|installez|telechargez|scanner|appelez|rappelez|envoyez?|envoie|transmettez|donnez|partagez|saisissez|validez|confirmez|cliquez|payment|password|send|verify)\b|[€$]|\[telephone masque\]/;
  const requests = prose.replace(receipt, "operation")
    .replace(/\bne le (?:communiquez?|partagez?|donnez?) (?:a personne|jamais)\b/g, " ")
    .replace(/\bjustificatif de paiement\b/, "justificatif");
  if (sensitive.test(requests) || /\b(?:dicte|donne|transmets|communique|partage|lis|recopie|renvoie|envoie|fais|verse|regle|rembourse|retourne|transfere)(?:z|r)?\b/.test(requests)) return false;
  const { urls, phones, emails } = extractEntities(text, 10);
  return !phones.length && !emails.length && urls.length < 10 &&
    urls.every(url => isTrustedDomain(extractDomain(url).replace(/^www\./, "")));
}

export function verifyOllamaText(content: string, submittedText: string): AIResult {
  const answer = verifiedAnswer(TextAnswer.parse(readJson(content)), submittedText);
  if (answer.score < 30 || !isRoutineNotice(submittedText)) return answer;
  return { ...answer, score: 29, risk: scoreToRisk(29) };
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
