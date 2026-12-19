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
    source: "ollama",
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

  it("ne retire pas une alerte lexicale sur un avis Ollama rassurant", () => {
    const lexical: RegexResult = {
      score: 45,
      triggers: [
        { type: "urgency", pattern: "", match: "urgent", severity: "medium", description: "" },
      ],
      details: {},
    };

    const withoutAi = calculateFinalScore(lexical, null, "message", "x");
    const withAi = calculateFinalScore(lexical, confidentButWrongAi(5, 92), "message", "x");

    expect(withAi.score).toBe(withoutAi.score);
  });

  it("ne transforme pas un risque local élevé en preuve critique par la confiance du modèle", () => {
    const highConfidenceScamAi: AIResult = {
      score: 95,
      risk: "critical",
      type: "phishing",
      explanation: "Demande de paiement urgent avec usurpation de marque.",
      confidence: 92,
      source: "ollama",
    };

    const result = calculateFinalScore(
      REGEX_SCORE_ADJUSTED_FOR_MESSAGE,
      highConfidenceScamAi,
      "message",
      "email de phishing colis",
    );

    const withoutAi = calculateFinalScore(REGEX_SCORE_ADJUSTED_FOR_MESSAGE, null, "message", "email de phishing colis");
    expect(result.score).toBe(withoutAi.score);
  });
});

/**
 * Un constat vérifiable — lien qui n'appartient pas à la marque invoquée, URL
 * en liste noire, identifiants dans l'adresse — n'est pas une interprétation.
 * L'IA n'y dispose d'aucune information que nous n'ayons déjà, et se tromper
 * lui arrive : seule, elle ne peut ni retirer ni amplifier un fait établi.
 */
describe("constats opposables face à une IA qui se trompe", () => {
  function factual(type: string, score: number): RegexResult {
    return {
      score,
      triggers: [{ type, pattern: "", match: "", severity: "critical", description: "" }],
      details: {},
    };
  }

  const cases: readonly [string, string, number][] = [
    ["entité en liste noire", "blacklisted-entity", 100],
    ["marque vs domaine du lien", "brand-domain-mismatch", 60],
    ["identifiants dans l'URL", "url-credentials", 55],
    ["signalement Safe Browsing", "threat-intel", 70],
    ["homoglyphes non latins", "homoglyph", 65],
  ];

  it.each(cases)("%s : l'IA ne peut pas faire baisser le score", (_label, trigger, score) => {
    const regexResult = factual(trigger, score);

    const withoutAi = calculateFinalScore(regexResult, null, "message", "x");
    const withAi = calculateFinalScore(
      regexResult,
      confidentButWrongAi(5, 92),
      "message",
      "x",
    );

    expect(withAi.score).toBe(withoutAi.score);
  });

  it("ne laisse pas un avis Ollama alarmant aggraver seul un constat", () => {
    const regexResult = factual("brand-domain-mismatch", 60);
    const alarmingAi: AIResult = {
      score: 99,
      risk: "critical",
      type: "phishing",
      explanation: "Usurpation manifeste avec demande de paiement.",
      confidence: 95,
      source: "ollama",
    };

    const withoutAi = calculateFinalScore(regexResult, null, "message", "x");
    const withAi = calculateFinalScore(regexResult, alarmingAi, "message", "x");

    expect(withAi.score).toBe(withoutAi.score);
  });
});
