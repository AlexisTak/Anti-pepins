/**
 * @file evaluation.test.ts
 * Mesure la qualité de détection sur le corpus étiqueté.
 *
 * Ce test ne vérifie pas un comportement ponctuel : il mesure précision et
 * rappel globaux et échoue si l'un des deux passe sous le seuil de référence.
 * Tout ajustement de poids, de regex ou de mots-clés se juge ici.
 *
 * L'IA n'est volontairement pas sollicitée (MISTRAL_API_KEY absent en test) :
 * on mesure la couche déterministe seule, ce qui rend le résultat reproductible.
 */

import { analyze } from "../index";
import {
  CORPUS,
  SCAM_DECISION_THRESHOLD,
  type CorpusEntry,
} from "./fixtures/corpus";

interface Prediction {
  readonly entry: CorpusEntry;
  readonly score: number;
  readonly predictedScam: boolean;
}

interface Metrics {
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly trueNegatives: number;
  readonly falseNegatives: number;
  readonly precision: number;
  readonly recall: number;
  readonly f1: number;
  readonly accuracy: number;
}

function computeMetrics(predictions: readonly Prediction[]): Metrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const p of predictions) {
    if (p.entry.isScam && p.predictedScam) tp++;
    else if (!p.entry.isScam && p.predictedScam) fp++;
    else if (!p.entry.isScam && !p.predictedScam) tn++;
    else fn++;
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 =
    precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const accuracy = predictions.length > 0 ? (tp + tn) / predictions.length : 0;

  return {
    truePositives: tp,
    falsePositives: fp,
    trueNegatives: tn,
    falseNegatives: fn,
    precision,
    recall,
    f1,
    accuracy,
  };
}

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

describe("évaluation du système d'analyse sur le corpus étiqueté", () => {
  let predictions: Prediction[];
  let metrics: Metrics;

  beforeAll(async () => {
    predictions = await Promise.all(
      CORPUS.map(async (entry) => {
        const result = await analyze({ type: entry.type, value: entry.value });
        return {
          entry,
          score: result.score,
          predictedScam: result.score >= SCAM_DECISION_THRESHOLD,
        };
      }),
    );
    metrics = computeMetrics(predictions);
  });

  it("affiche le rapport de performance", () => {
    const falsePositives = predictions.filter(
      (p) => !p.entry.isScam && p.predictedScam,
    );
    const falseNegatives = predictions.filter(
      (p) => p.entry.isScam && !p.predictedScam,
    );

    const report = [
      "",
      "═══ Rapport d'évaluation ═══",
      `Corpus            : ${CORPUS.length} entrées (${metrics.truePositives + metrics.falseNegatives} arnaques, ${metrics.trueNegatives + metrics.falsePositives} légitimes)`,
      `Seuil de décision : score >= ${SCAM_DECISION_THRESHOLD}`,
      "",
      `Précision : ${pct(metrics.precision)}  (parmi les alertes, combien sont de vraies arnaques)`,
      `Rappel    : ${pct(metrics.recall)}  (parmi les arnaques, combien sont détectées)`,
      `F1        : ${pct(metrics.f1)}`,
      `Exactitude: ${pct(metrics.accuracy)}`,
      "",
      `Vrais positifs : ${metrics.truePositives}   Faux positifs : ${metrics.falsePositives}`,
      `Vrais négatifs : ${metrics.trueNegatives}   Faux négatifs : ${metrics.falseNegatives}`,
      "",
      falsePositives.length > 0
        ? `FAUX POSITIFS (légitime classé arnaque) :\n${falsePositives.map((p) => `  - [${p.score}] ${p.entry.id}`).join("\n")}`
        : "Aucun faux positif.",
      "",
      falseNegatives.length > 0
        ? `FAUX NÉGATIFS (arnaque non détectée) :\n${falseNegatives.map((p) => `  - [${p.score}] ${p.entry.id}`).join("\n")}`
        : "Aucun faux négatif.",
      "═══════════════════════════",
      "",
    ].join("\n");

    console.log(report);
    expect(predictions).toHaveLength(CORPUS.length);
  });

  it("détecte au moins 85 % des arnaques du corpus (rappel)", () => {
    expect(metrics.recall).toBeGreaterThanOrEqual(0.85);
  });

  it("garde au moins 80 % de précision (peu de faux positifs)", () => {
    expect(metrics.precision).toBeGreaterThanOrEqual(0.8);
  });

  it("ne classe aucun site institutionnel légitime comme arnaque", () => {
    const institutional = predictions.filter((p) =>
      ["legit-url-01", "legit-url-03", "legit-url-04", "legit-url-05"].includes(
        p.entry.id,
      ),
    );

    for (const p of institutional) {
      expect({ id: p.entry.id, score: p.score, flagged: p.predictedScam }).toEqual({
        id: p.entry.id,
        score: p.score,
        flagged: false,
      });
    }
  });

  it("classe les arnaques les plus flagrantes en risque élevé (score >= 60)", () => {
    const blatant = predictions.filter((p) =>
      [
        "scam-msg-colis-01",
        "scam-msg-banque-01",
        "scam-msg-brouteur-01",
        "scam-msg-tech-support-01",
        "scam-msg-crypto-01",
      ].includes(p.entry.id),
    );

    for (const p of blatant) {
      expect({ id: p.entry.id, highRisk: p.score >= 60 }).toEqual({
        id: p.entry.id,
        highRisk: true,
      });
    }
  });
});
