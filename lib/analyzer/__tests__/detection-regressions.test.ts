import { analyze, analyzeQuick, detectType } from "../index";
import { extractEntities } from "../extract";

describe("routage des contenus complets", () => {
  it.each([
    "https://example.com Bonjour, envoyez votre code bancaire immédiatement",
    "example.com Bonjour, envoyez votre code bancaire immédiatement",
    "contact@example.com Bonjour, envoyez votre code bancaire immédiatement",
  ])("conserve le corps du message : %s", (value) => {
    expect(detectType(value)).toBe("message");
    expect(analyzeQuick(value).inputType).toBe("message");
  });

  it.each([
    "HTTPS://example.com/login",
    "compte.example.com/login?session=123",
    "example.com:8080/login",
  ])("reconnaît une URL seule : %s", (value) => {
    expect(detectType(value)).toBe("url");
  });
});

describe("analyse rapide avec les signaux spécialisés", () => {
  const originalKey = process.env.MISTRAL_API_KEY;
  beforeAll(() => { delete process.env.MISTRAL_API_KEY; });
  afterAll(() => {
    if (originalKey !== undefined) process.env.MISTRAL_API_KEY = originalKey;
  });

  it.each([
    ["url", "https://credit-agricole-securite.com/login"],
    ["url", "https://amaz0n.com/gagnant"],
    ["url", "https://laposte.fr/suivi"],
    ["message", "Voici votre lien : https://paypa1-securite.com/login"],
    ["email", "Votre cadeau vous attend : https://paypa1-securite.com/login"],
    ["phone", "0899123456"],
  ] as const)("partage le verdict déterministe pour %s : %s", async (type, value) => {
    const quick = analyzeQuick(value, type);
    const full = await analyze({ type, value });
    expect(quick.inputType).toBe(full.inputType);
    expect(quick.score).toBe(full.score);
    expect(quick.risk).toBe(full.risk);
    expect(quick.scamTypes).toEqual(full.scamTypes);
    expect(quick.regex.triggers).toEqual(full.regex.triggers);
  });

  it("repère une imitation de marque dans un lien embarqué", () => {
    expect(analyzeQuick("Voici votre lien : https://paypa1-securite.com/login").score)
      .toBeGreaterThanOrEqual(60);
  });
});

describe("extraction des liens sans confusion avec les emails", () => {
  it("garde le lien même si un email partage son domaine", () => {
    expect(extractEntities("Contact : aide@arnaque.top ; consultez arnaque.top/login").urls)
      .toEqual(["arnaque.top/login"]);
  });

  it("ignore les domaines de tous les emails, même au-delà du quota", () => {
    const result = extractEntities("a@example.com b@example.org c@example.net", 1);
    expect(result.emails).toEqual(["a@example.com"]);
    expect(result.urls).toEqual([]);
  });

  it("ne confond pas la partie locale d'un email avec un lien", () => {
    expect(extractEntities("contact.fr@example.com").urls).toEqual([]);
  });

  it("retire la ponctuation de phrase avant de dédupliquer les liens", () => {
    expect(extractEntities("Voir https://arnaque.top/login. Puis https://arnaque.top/login!").urls)
      .toEqual(["https://arnaque.top/login"]);
  });

  it("conserve les paramètres et fragments du lien", () => {
    expect(extractEntities("https://example.com/page?a=1&b=2#section").urls)
      .toEqual(["https://example.com/page?a=1&b=2#section"]);
  });
});
