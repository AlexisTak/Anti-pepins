/**
 * @file scoring.test.ts
 * Fusion regex/IA — en particulier le plancher qui empêche une IA confiante
 * mais erronée d'effacer complètement un signal structural réel.
 */

import { calculateFinalScore } from "../scoring";
import type { AIResult, RegexResult } from "../types";

// Reproduit le déclencheur "delivery-scam" tel qu'observé sur un email
// d'hameçonnage réel (faux avis de livraison DHL) : un seul trigger de
// sévérité "medium", donc un score structural modeste.
const DELIVERY_SCAM_REGEX: RegexResult = {
  score: 8,
  triggers: [
    {
      type: "delivery-scam",
      pattern: "colis (?:en attente|bloqu[ée])",
      match: "colis en attente",
      severity: "medium",
      description: "Thème faux colis/livraison",
    },
  ],
  details: {},
};

// Score gonflé par le bonus "message" (x1.3) appliqué en amont dans
// calculateFinalScore, comme pour un vrai message/texte.
const REGEX_SCORE_ADJUSTED_FOR_MESSAGE: RegexResult = {
  ...DELIVERY_SCAM_REGEX,
  score: 49.67,
};

function confidentButWrongAi(score: number, confidence: number): AIResult {
  return {
    score,
    risk: "safe",
    type: "unknown",
    explanation: "Semble être une notification de livraison légitime.",
    confidence,
    source: "mistral",
  };
}

describe("calculateFinalScore — plancher anti-écrasement IA", () => {
  it("ne classe pas 'safe' un signal structural réel quand l'IA confiante se trompe", () => {
    const result = calculateFinalScore(
      REGEX_SCORE_ADJUSTED_FOR_MESSAGE,
      confidentButWrongAi(0, 90),
      "message",
      "email de phishing colis",
    );

    // Avant le correctif : score ≈ 11 (bande "safe" [0,15]) malgré le
    // déclencheur "delivery-scam" — l'IA confiante écrasait le signal.
    expect(result.risk).not.toBe("safe");
    expect(result.score).toBeGreaterThanOrEqual(16);
  });

  it("laisse l'IA confiante réduire un score sans le forcer à zéro (pas de plancher artificiel)", () => {
    // Cas inverse : rien détecté côté regex/structural, l'IA confiante dit
    // "safe" — le plancher (basé sur regex+structural) doit être nul et ne
    // doit rien pousser vers le haut.
    const noSignalRegex: RegexResult = { score: 0, triggers: [], details: {} };

    const result = calculateFinalScore(
      noSignalRegex,
      confidentButWrongAi(2, 95),
      "message",
      "bonjour, tu es libre ce soir ?",
    );

    expect(result.risk).toBe("safe");
  });

  it("laisse l'IA confiante et correcte confirmer un score élevé", () => {
    const highConfidenceScamAi: AIResult = {
      score: 95,
      risk: "critical",
      type: "phishing",
      explanation: "Demande de paiement urgent avec usurpation de marque.",
      confidence: 92,
      source: "mistral",
    };

    const result = calculateFinalScore(
      REGEX_SCORE_ADJUSTED_FOR_MESSAGE,
      highConfidenceScamAi,
      "message",
      "email de phishing colis",
    );

    expect(result.risk).toBe("critical");
  });
});
