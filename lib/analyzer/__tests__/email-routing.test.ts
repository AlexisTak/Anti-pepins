/**
 * @file email-routing.test.ts
 * Réconciliation du type « email ».
 *
 * Pour l'utilisateur, « Email » désigne un email REÇU — un contenu. Pour le
 * moteur, cela désignait une ADRESSE : un corps d'email collé en entier était
 * tronqué à 320 caractères et confronté aux seuls motifs d'adresse.
 *
 * L'IA est volontairement hors-jeu ici (pas de MISTRAL_API_KEY) : c'est
 * précisément quand elle est indisponible que le défaut devenait visible.
 */

const ORIGINAL_KEY = process.env.MISTRAL_API_KEY;

const FAUX_CADEAU =
  "Félicitations ! Vous avez été sélectionné par Intermarché. " +
  "Votre carte cadeau de 500€ vous attend. Il ne reste que 2 lots disponibles ! " +
  "Cliquez ici pour réclamer votre récompense avant ce soir : " +
  "https://intermarche-recompense.top/gagnant";

describe("type « email » soumis avec un corps de message", () => {
  beforeAll(() => {
    delete process.env.MISTRAL_API_KEY;
  });

  afterAll(() => {
    if (ORIGINAL_KEY !== undefined) process.env.MISTRAL_API_KEY = ORIGINAL_KEY;
  });

  it("analyse le contenu, pas l'adresse", async () => {
    const { analyze } = await import("../index");
    const result = await analyze({ type: "email", value: FAUX_CADEAU });

    expect(result.inputType).toBe("message");
    // 43/100 avant la réconciliation : sous le seuil d'alerte du corpus.
    expect(result.score).toBeGreaterThanOrEqual(60);
  });

  it("conserve l'analyse d'adresse pour une adresse nue", async () => {
    const { analyze } = await import("../index");
    const result = await analyze({
      type: "email",
      value: "service.client.securite@yopmail.com",
    });

    expect(result.inputType).toBe("email");
    expect(result.scamTypes.length).toBeGreaterThan(0);
  });

  it("n'ampute plus le contenu à la longueur d'une adresse", async () => {
    const { analyze } = await import("../index");
    // Le signal probant est placé au-delà des 320 caractères d'une adresse RFC.
    const long = `${"Bonjour, ceci est un message de courtoisie sans aucun signal. ".repeat(8)} ` +
      "Cliquez ici pour réclamer votre carte cadeau : https://faux-lot.top/gagnant";

    expect(long.length).toBeGreaterThan(320);
    const result = await analyze({ type: "email", value: long });

    expect(result.score).toBeGreaterThanOrEqual(30);
  });

  it("laisse les autres types intacts", async () => {
    const { analyze } = await import("../index");
    const result = await analyze({ type: "url", value: "https://exemple-legitime.fr/page" });

    expect(result.inputType).toBe("url");
  });
});

// Ce fichier n'utilise que des imports dynamiques : sans cet export il serait
// traité comme un script, et ses constantes de haut niveau entreraient en
// collision avec celles des autres fichiers de test.
export {};
