/**
 * @file brand.test.ts
 * Usurpation de marque : discordance marque/lien, raccourcisseur, et marques
 * concurrentes. Les cas « légitimes » comptent autant que les autres — une
 * détection de marque qui crie au loup sur une vraie notification est
 * inutilisable.
 */

import { analyzeBrandUsage, detectBrandInHost, detectBrands, standaloneWeightFor } from "../brand";

function triggerTypes(text: string, urls: readonly string[] = []): string[] {
  return analyzeBrandUsage(text, urls).triggers.map((t) => t.type);
}

describe("detectBrands", () => {
  it("repère une marque citée dans le texte", () => {
    expect(detectBrands("votre colis DHL est en attente").map((b) => b.id)).toEqual(["dhl"]);
  });

  it("n'invente pas de marque sur un mot courant homonyme", () => {
    // « orange » le fruit, « le poste » l'emploi, « free » l'adjectif anglais.
    expect(detectBrands("j'ai acheté des oranges au marché")).toEqual([]);
    expect(detectBrands("le poste de développeur est ouvert")).toEqual([]);
    expect(detectBrands("feel free to answer")).toEqual([]);
  });

  it("reconnaît les marques ambiguës lorsqu'elles sont qualifiées", () => {
    expect(detectBrands("votre forfait Orange Mobile").map((b) => b.id)).toEqual(["orange"]);
    expect(detectBrands("votre Freebox a été mise à jour").map((b) => b.id)).toEqual(["free"]);
  });
});

describe("discordance marque / lien", () => {
  it("signale une marque dont le lien ne lui appartient pas", () => {
    expect(
      triggerTypes("Votre colis DHL est bloqué", ["https://dhl-suivi-colis.xyz/payer"]),
    ).toContain("brand-domain-mismatch");
  });

  it("reste muet quand le lien appartient bien à la marque", () => {
    expect(
      triggerTypes("Votre colis Colissimo est expédié", [
        "https://www.laposte.fr/outils/suivre-vos-envois",
      ]),
    ).toEqual([]);
  });

  it("accepte un sous-domaine du domaine légitime", () => {
    expect(
      triggerTypes("Votre compte Microsoft", ["https://login.microsoft.com/oauth"]),
    ).toEqual([]);
  });

  it("signale une marque qui masque sa destination derrière un raccourcisseur", () => {
    expect(
      triggerTypes("Assurance Maladie : dossier incomplet", ["https://bit.ly/3abc"]),
    ).toContain("brand-shortened-link");
  });

  it("ne signale rien en l'absence de lien", () => {
    expect(triggerTypes("Votre colis DHL est en attente")).toEqual([]);
  });

  it("ne signale rien quand aucune marque n'est citée", () => {
    expect(triggerTypes("Bonjour, voici le document", ["https://exemple.xyz/doc"])).toEqual([]);
  });
});

describe("marques concurrentes", () => {
  it("signale deux transporteurs dans le même message", () => {
    expect(triggerTypes("Notification DHL : votre colis Chronopost n'a pas pu être livré"))
      .toContain("conflicting-brands");
  });

  it("signale deux banques dans le même message", () => {
    expect(triggerTypes("Crédit Agricole et Société Générale vous informent"))
      .toContain("conflicting-brands");
  });

  it("tolère deux marques tech, qui coexistent légitimement", () => {
    // « Payez votre commande Amazon avec PayPal » est parfaitement plausible.
    expect(triggerTypes("Payez votre commande Amazon avec PayPal")).toEqual([]);
  });
});

/**
 * Le plus gros angle mort du moteur avant ce contrôle : `regex.ts` ne repère
 * que la ressemblance globale (distance d'édition ≤ 2), donc rate tout domaine
 * qui AJOUTE des mots autour de la marque — la forme la plus répandue.
 * `credit-agricole-securite.com` scorait 0/100.
 */
describe("detectBrandInHost", () => {
  const usurpations = [
    "https://dhl-suivi-colis.com/confirmer",
    "https://credit-agricole-securite.com/connexion",
    "https://ameli-remboursement.com/dossier",
    "https://laposte-colis.net/track",
    "https://mon-espace-ameli.fr/connexion",
    "https://secure-paypal-verification.com/login",
  ];

  it.each(usurpations)("signale %s", (url) => {
    expect(detectBrandInHost(url)?.type).toBe("brand-in-domain");
  });

  const legitimes = [
    // Domaines authentiques des marques concernées.
    "https://www.ameli.fr/assure/remboursements",
    "https://www.laposte.fr/outils/suivre-vos-envois",
    "https://www.credit-agricole.fr/particulier.html",
    "https://mail.google.com/mail/u/0/",
  ];

  it.each(legitimes)("ne signale pas %s", (url) => {
    expect(detectBrandInHost(url)).toBeNull();
  });

  it("ne confond pas un jeton de marque avec un fragment de mot", () => {
    // « dhl » au milieu de « methodhlab » est une coïncidence de lettres.
    expect(detectBrandInHost("https://methodhlab.com/recherche")).toBeNull();
    // « caf » n'est pas « cafe », « free » n'est pas « freelance ».
    expect(detectBrandInHost("https://www.cafe-de-paris.fr/carte")).toBeNull();
    expect(detectBrandInHost("https://freelance-design.fr/portfolio")).toBeNull();
  });

  it("ne regarde que l'hôte, jamais le chemin", () => {
    // Un article de blog qui PARLE de DHL n'usurpe rien.
    expect(
      detectBrandInHost("https://blog.exemple.fr/article/dhl-explique-le-phishing"),
    ).toBeNull();
  });

  it("ignore les marques dont le nom est un mot courant", () => {
    // Orange, Free, CAF, UPS n'ont volontairement pas de jeton de domaine :
    // le coût en faux positifs dépasserait le gain.
    expect(detectBrandInHost("https://orange-mecanique.fr/le-film")).toBeNull();
  });
});

describe("standaloneWeightFor", () => {
  it("classe la discordance de domaine au-dessus du mélange de marques", () => {
    expect(standaloneWeightFor("brand-domain-mismatch")).toBeGreaterThan(
      standaloneWeightFor("conflicting-brands"),
    );
  });

  it("renvoie 0 pour un déclencheur qui n'est pas un signal de marque", () => {
    expect(standaloneWeightFor("urgency")).toBe(0);
  });
});
