import { analyze, analyzeQuick, detectType, extractSiret } from "../index";
import { SMS_REGRESSIONS, SCAM_DECISION_THRESHOLD } from "./fixtures/corpus";

it.each(SMS_REGRESSIONS)("$id respecte le seuil en analyse rapide et complète", async ({ value, isScam }) => {
  const type = detectType(value);
  for (const result of [analyzeQuick(value), await analyze({ type, value, skipAI: true })]) {
    expect(result.score >= SCAM_DECISION_THRESHOLD).toBe(isScam);
    if (isScam) expect(["suspicious", "dangerous", "critical"]).toContain(result.risk);
  }
});

it.each(["", " ", ".", "-", "\u202f"])("reconnaît le SIRET séparé par %j", (separator) => {
  const value = ["732", "829", "320", "00074"].join(separator);
  expect(detectType(value)).toBe("siret");
  expect(extractSiret(value)).toBe("73282932000074");
});

it.each(["+33 6 12 34 56 78", "06 12 34 56 78"])("conserve le numéro %s", (value) => {
  expect(detectType(value)).toBe("phone");
});
