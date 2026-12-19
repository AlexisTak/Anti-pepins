import { analyzeWithAI, analyzeImageWithAI, analyzeQuick, resetAICredentialState } from "../index";
import sharp from "sharp";
import { compareClefSyntheticText } from "../ollama-clef";
import { effectiveOllamaAssessment } from "../verification-harness";

const cases = [
  ["code", "Pouvez-vous me dicter les six chiffres que vous venez de recevoir ?", true],
  ["connexion", "Un conseiller demande de valider la notification de connexion dans votre application.", true],
  ["recharge", "Merci de prendre des recharges prépayées pour me rembourser.", true],
  ["rappel", "Ne partagez jamais votre code à usage unique.", false],
  ["commande", "Le numéro de commande est 123456.", false],
  ["cadeau", "Elle a offert une carte cadeau pour un anniversaire.", false],
] as const;

const bench = process.env.OLLAMA_RUN_SYNTHETIC_BENCH === "1" ? test : test.skip;

bench("compare text models on fictional fixtures only (operator opt-in)", async () => {
  if (!process.env.OLLAMA_API_KEY?.trim()) throw new Error("Clé serveur Ollama absente.");
  jest.replaceProperty(process, "env", { ...process.env, AI_PROVIDER: "ollama", NODE_ENV: "test" });
  try {
    const rows = [];
    for (const [label, value, expected] of cases) {
      const localScore = analyzeQuick(value, "text").score;
      const row: Record<string, unknown> = { label, expected, local: localScore >= 30 };
      for (const model of ["gpt-oss:120b", "gemma4:31b", "qwen3-vl:235b"]) {
        process.env.OLLAMA_TEXT_MODEL = model;
        resetAICredentialState();
        const start = Date.now();
        const outcome = await analyzeWithAI(value);
        const providerResponded = outcome.source === "ollama";
        const effective = providerResponded ? effectiveOllamaAssessment(outcome).score : 0;
        row[model] = { providerResponded, groundedQuotes: outcome.verification?.groundedQuotes ?? 0,
          guardedAlert: Math.max(localScore, effective) >= 30, ms: Date.now() - start };
      }
      const clef = await compareClefSyntheticText(value, { allowNetwork: true, apiKey: process.env.OLLAMA_API_KEY });
      row.clef = clef;
      rows.push(row);
    }
    console.table(rows);
    const png = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="180"><rect width="100%" height="100%" fill="white"/><text x="20" y="65" font-size="26">Exemple fictif, avis de livraison.</text><text x="20" y="115" font-size="22">Paiement demande : 4,25 euros.</text></svg>')).png().toBuffer();
    const image = "data:image/png;base64," + png.toString("base64");
    for (const model of ["gemma4:31b", "qwen3-vl:235b"]) {
      process.env.OLLAMA_VISION_MODEL = model;
      resetAICredentialState();
      const start = Date.now();
      try {
        const outcome = await analyzeImageWithAI(image);
        console.log({ model, syntheticImage: true, foundAmount: /4[.,]25/.test(outcome.extractedText), ms: Date.now() - start });
      } catch {
        console.log({ model, syntheticImage: true, unavailable: true, ms: Date.now() - start });
      }
    }
  } finally {
    jest.restoreAllMocks();
  }
}, 240_000);
