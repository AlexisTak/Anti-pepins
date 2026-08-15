/**
 * @file keywords.test.ts
 * Frontières de mots : ces cas sont ceux qui, en recherche de sous-chaîne,
 * étiquetaient des messages anodins comme des arnaques.
 */

import { containsKeyword, containsAnyKeyword, matchedKeywords } from "../keywords";

describe("containsKeyword — frontières de mots", () => {
  it("ne matche pas un mot-clé court noyé dans un mot plus long", () => {
    // Le bug d'origine : « or » et « mine » du lexique romance.
    expect(containsKeyword("alors on se voit demain", "or")).toBe(false);
    expect(containsKeyword("le trésorier a validé", "or")).toBe(false);
    expect(containsKeyword("il faut terminer le dossier", "mine")).toBe(false);
    expect(containsKeyword("je vais examiner le document", "mine")).toBe(false);
    expect(containsKeyword("nous allons déterminer la suite", "mine")).toBe(false);
  });

  it("matche le mot-clé isolé", () => {
    expect(containsKeyword("il a trouvé de l'or", "or")).toBe(true);
    expect(containsKeyword("une mine de diamants", "mine")).toBe(true);
  });

  it("traite les accents comme des lettres, pas comme des séparateurs", () => {
    // `\b` de JavaScript est ASCII : il verrait une frontière avant le « c » de
    // « décoder » et matcherait « code ».
    expect(containsKeyword("il faut décoder le message", "code")).toBe(false);
    expect(containsKeyword("votre code est 1234", "code")).toBe(true);
  });

  it("tolère les flexions sur les mots-clés longs", () => {
    expect(containsKeyword("message urgent", "urgent")).toBe(true);
    expect(containsKeyword("demande urgente", "urgent")).toBe(true);
    expect(containsKeyword("des mines d'or", "mine")).toBe(true);
  });

  it("n'applique aucune tolérance de flexion aux mots-clés courts", () => {
    // Sans cette règle, « or » + 3 lettres de suffixe rattraperait « ordre ».
    expect(containsKeyword("donne-moi un ordre", "or")).toBe(false);
    expect(containsKeyword("un ordinateur portable", "or")).toBe(false);
  });

  it("matche les mots-clés multi-mots", () => {
    expect(containsKeyword("votre colis en attente de livraison", "colis en attente")).toBe(true);
    expect(containsKeyword("un colis est en attente", "colis en attente")).toBe(false);
  });

  it("ignore la casse", () => {
    expect(containsKeyword("URGENT : répondez vite", "urgent")).toBe(true);
  });
});

describe("matchedKeywords / containsAnyKeyword", () => {
  it("ne retourne que les mots-clés réellement présents", () => {
    const lexicon = ["or", "mine", "héritage"];
    expect(matchedKeywords("alors il faut terminer", lexicon)).toEqual([]);
    expect(matchedKeywords("un héritage bloqué", lexicon)).toEqual(["héritage"]);
  });

  it("containsAnyKeyword suit la même règle de frontière", () => {
    expect(containsAnyKeyword("le signal passe mal en ligne", ["ig"])).toBe(false);
    expect(containsAnyKeyword("écris-moi sur ig", ["ig"])).toBe(true);
  });
});
