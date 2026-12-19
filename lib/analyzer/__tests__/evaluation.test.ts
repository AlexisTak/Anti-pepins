/**
 * @file evaluation.test.ts
 * Mesure la qualité de détection sur le corpus étiqueté.
 *
 * Chaque entrée doit recevoir le bon verdict : une régression nomme l'entrée
 * fautive au lieu de se cacher sous un seuil global. Le type d'escroquerie
 * attendu (`expectedTypes`) est mesuré à part, avec un plancher à cliquet.
 * Tout ajustement de poids, de regex ou de mots-clés se juge ici.
 *
 * L'IA n'est volontairement pas sollicitée (OLLAMA_API_KEY absent en test) :
 * on mesure la couche déterministe seule, ce qui rend le résultat reproductible.
 */

import { analyze } from "../index";
import type { ScamType } from "../types";
import {
  CORPUS,
  SCAM_DECISION_THRESHOLD,
  type CorpusEntry,
} from "./fixtures/corpus";

interface Prediction {
  readonly entry: CorpusEntry;
  readonly score: number;
  readonly predictedScam: boolean;
  readonly scamTypes: readonly ScamType[];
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

// Cliquet : à relever dès qu'un type manquant est corrigé, jamais à baisser.
const MIN_TYPED_ENTRIES = 40;

function typeMatches(p: Prediction): boolean {
  return p.entry.expectedTypes?.some((t) => p.scamTypes.includes(t)) ?? true;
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
          scamTypes: result.scamTypes,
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

    const typeMisses = predictions.filter((p) => !typeMatches(p));
    const typed = predictions.filter((p) => p.entry.expectedTypes?.length);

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
      "",
      `Types attendus : ${typed.length - typeMisses.length}/${typed.length}`,
      ...typeMisses.map(
        (p) => `  - ${p.entry.id} : attendu ${p.entry.expectedTypes?.join("|")}, obtenu ${p.scamTypes.join("|") || "aucun"}`,
      ),
      "═══════════════════════════",
      "",
    ].join("\n");

    console.log(report);
    expect(predictions).toHaveLength(CORPUS.length);
  });

  it.each(CORPUS.map((e) => [e.id, e] as const))("%s reçoit le bon verdict", (id, entry) => {
    const p = predictions.find((x) => x.entry.id === id);
    expect({ id, score: p?.score, flagged: p?.predictedScam }).toEqual({
      id,
      score: p?.score,
      flagged: entry.isScam,
    });
  });

  it("garde la précision et le rappel à 100 %", () => {
    expect({ precision: metrics.precision, recall: metrics.recall }).toEqual({ precision: 1, recall: 1 });
  });

  it(`attribue le type attendu à au moins ${MIN_TYPED_ENTRIES} entrées`, () => {
    const typed = predictions.filter((p) => p.entry.expectedTypes?.length && typeMatches(p));
    expect(typed.length).toBeGreaterThanOrEqual(MIN_TYPED_ENTRIES);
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
