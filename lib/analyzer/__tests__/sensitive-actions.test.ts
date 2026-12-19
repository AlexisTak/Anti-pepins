import { analyze, analyzeQuick } from "../index";

const cases = [
  ["code reçu", "Pouvez-vous me dicter les six chiffres que vous venez de recevoir ?", "secret-sharing-request"],
  ["code unique", "Merci de me lire le code à usage unique affiché à l’écran.", "secret-sharing-request"],
  ["connexion", "Un conseiller vous demande de valider la notification de connexion dans votre application.", "login-approval-request"],
  ["recharge", "Merci de prendre deux recharges prépayées et de me lire les références imprimées.", "prepaid-payment-request"],
] as const;

it.each(cases)("met en évidence la demande : %s", async (_label, value, trigger) => {
  for (const result of [analyzeQuick(value, "text"), await analyze({ value, type: "text" })]) {
    expect(result.score).toBeGreaterThanOrEqual(30);
    expect(result.regex?.triggers).toEqual(expect.arrayContaining([expect.objectContaining({ type: trigger, match: "" })]));
  }
});

it.each([
  "Votre code à usage unique est 123456. Ne le partagez jamais.",
  "Ne me dictez jamais votre code à usage unique.",
  "Si vous venez de lancer la connexion, vérifiez la notification dans votre application.",
  "Merci de me lire les six chiffres du numéro de commande.",
  "Pour son anniversaire, on lui a offert une carte cadeau.",
  "Aucun conseiller ne vous demandera de lire le code affiché à l’écran.",
])("évite une alerte sur un contexte informatif : %s", (value) => {
  expect(analyzeQuick(value, "text").score).toBeLessThan(30);
});

it("ne laisse pas un rappel légitime effacer une demande distincte", () => {
  const result = analyzeQuick("Ne partagez jamais votre code à usage unique. Merci de me lire le code à usage unique.", "text");
  expect(result.regex?.triggers.some(({type}) => type === "secret-sharing-request")).toBe(true);
});

