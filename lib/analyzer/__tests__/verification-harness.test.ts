import { effectiveOllamaAssessment, verifyOllamaText, verifyOllamaVision } from "../verification-harness";
import { calculateFinalScore } from "../scoring";

const input = "Une demande de paiement figure dans ce message de test.";
const reply = { score: 95, risk: "critical", type: "phishing", confidence: 90, explanation: "Demande à vérifier." };
const grounding = [{ excerpt: "demande de paiement" }];
const clean = { score: 0, triggers: [], details: {} };
const localWarning = { score: 75, triggers: [], details: {} };

it("discards out-of-bounds excerpts without promoting an unsupported warning", () => {
  const paragraph = "Texte de recette. ".repeat(12);
  const evidence = [{ excerpt: paragraph }, { excerpt: "Texte" }];
  const answer = verifyOllamaText(JSON.stringify({ ...reply, evidence }), paragraph);
  expect(answer.verification?.groundedQuotes).toBe(0);
  expect(effectiveOllamaAssessment(answer).score).toBe(29);
});

it("rejects malformed, truncated or score-inconsistent model responses", () => {
  for (const response of ["texte non JSON", '{"score":', JSON.stringify({ ...reply, risk: "safe" })]) {
    expect(() => verifyOllamaText(response, input)).toThrow();
  }
});

it("accepts only quotes present in the submitted text and does not expose them", () => {
  const valid = verifyOllamaText(JSON.stringify({ ...reply, evidence: [...grounding, ...grounding, { excerpt: "citation inventée par le modèle" }] }), input);
  expect(valid.verification?.groundedQuotes).toBe(1);
  expect(valid).not.toHaveProperty("evidence");
  expect(effectiveOllamaAssessment(valid)).toMatchObject({ score: 50, risk: "suspicious" });
  expect(calculateFinalScore(clean, valid, "message", "").risk).toBe("suspicious");
});

it.each([{ evidence: [] }, { evidence: [{ excerpt: "une prétendue preuve absente" }] }])("cannot turn an unsupported opinion into a warning (%j)", ({ evidence }) => {
  const valid = verifyOllamaText(JSON.stringify({ ...reply, evidence }), input);
  expect(effectiveOllamaAssessment(valid)).toMatchObject({ score: 29, risk: "low" });
  expect(calculateFinalScore(clean, valid, "message", "")).toMatchObject({ ai: null, scamTypes: [] });
});

it("does not grant authority to arbitrary model flags and masks echoed contact information", () => {
  const valid = verifyOllamaText(JSON.stringify({ ...reply, verification: { groundedQuotes: 99 },
    explanation: "Contacter exemple@example.com", indicators: ["Téléphone 06 12 34 56 78"] }), input);
  expect(valid.verification?.groundedQuotes).toBe(0);
  expect(JSON.stringify(valid)).not.toMatch(/exemple@example\.com|06 12 34 56 78/);
});

it("keeps local alerts even when the model claims the message is safe", () => {
  const valid = verifyOllamaText(JSON.stringify({ ...reply, score: 0, risk: "safe" }), input);
  const local = calculateFinalScore(localWarning, null, "message", "");
  const merged = calculateFinalScore(localWarning, valid, "message", "");
  expect(merged.score).toBe(local.score);
  expect(merged.risk).toBe(local.risk);
});

it("cannot use its own OCR to elevate a vision opinion above suspicious", () => {
  const vision = verifyOllamaVision(JSON.stringify({ ...reply, extractedText: input, evidence: grounding }));
  expect(vision.extractedText).toBe(input);
  expect(effectiveOllamaAssessment(vision)).toMatchObject({ score: 50, risk: "suspicious" });
});
