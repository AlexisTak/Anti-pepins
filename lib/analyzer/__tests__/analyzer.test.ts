/**
 * @file analyzer.test.ts
 * Tests unitaires des fonctions pures du moteur d'analyse.
 *
 * Plusieurs cas ci-dessous verrouillent des bugs réels trouvés en construisant
 * le corpus : ils échouaient tous avant correction.
 */

import { detectType, analyzeQuick } from "../index";
import { analyzeURL, extractDomain } from "../url";
import { skeleton, levenshtein, matchBrand } from "../homoglyph";
import { sanitize, sanitizeContext, isReDoSSafe, SanitizationError } from "../sanitize";
import { isInBlacklist, isInWhitelist } from "../database";
import { extractEntities } from "../extract";
import { extractReportableEntities } from "../feedback";
import { scoreToRisk } from "../constants";

describe("detectType", () => {
  it.each([
    ["https://example.com/page", "url"],
    ["example.com", "url"],
    ["contact@service-public.fr", "email"],
    ["0612345678", "phone"],
    ["+33 6 12 34 56 78", "phone"],
    ["81234567800017", "siret"],
    ["Bonjour, comment allez-vous aujourd'hui ?", "message"],
  ])("classe %s en %s", (value, expected) => {
    expect(detectType(value)).toBe(expected);
  });

  it("ne confond pas un SIREN (9 chiffres) avec un SIRET (14 chiffres)", () => {
    expect(detectType("812345678")).not.toBe("siret");
  });
});

describe("extraction de domaine via la Public Suffix List", () => {
  it("traite les suffixes composés : l'apex de impots.gouv.fr n'est pas gouv.fr", () => {
    const { details } = analyzeURL("https://www.impots.gouv.fr/particulier");
    expect(details.domain).toBe("impots.gouv.fr");
  });

  it("reconnaît un domaine gouvernemental comme domaine de confiance", () => {
    const { details } = analyzeURL("https://www.impots.gouv.fr/particulier");
    expect(details.isTrustedDomain).toBe(true);
  });

  it("isole l'apex réel quand la marque est dans le sous-domaine", () => {
    const { details } = analyzeURL("https://impots.gouv.fr.verification.icu/login");
    expect(details.domain).toBe("verification.icu");
    expect(details.hasSuspiciousSubdomain).toBe(true);
  });

  it("extractDomain renvoie le nom d'hôte complet", () => {
    expect(extractDomain("https://mail.google.com/inbox")).toBe("mail.google.com");
  });
});

describe("homoglyphes et typosquatting", () => {
  it("replie les chiffres-sosies sur leur lettre", () => {
    expect(skeleton("paypa1")).toBe("paypal");
    expect(skeleton("g00gle")).toBe("google");
    expect(skeleton("micros0ft")).toBe("microsoft");
  });

  it("replie les caractères cyrilliques sur leur sosie latin", () => {
    // « а » et « о » sont ici les caractères cyrilliques U+0430 / U+043E.
    expect(skeleton("аmazon")).toBe("amazon");
    expect(skeleton("gооgle")).toBe("google");
  });

  it("calcule la distance d'édition", () => {
    expect(levenshtein("amazon", "arnazon")).toBe(2);
    expect(levenshtein("amazon", "amazon")).toBe(0);
  });

  it("sort tôt quand la distance dépasse le seuil demandé", () => {
    expect(levenshtein("abc", "zzzzzzzzzz", 2)).toBeGreaterThan(2);
  });

  it("reconnaît une marque noyée dans un domaine composé", () => {
    const match = matchBrand("paypa1-securite", ["paypal", "amazon"]);
    expect(match).toEqual({ brand: "paypal", kind: "exact", distance: 0 });
  });

  it("reconnaît un typosquat par distance d'édition", () => {
    const match = matchBrand("arnazon-livraison", ["amazon", "paypal"]);
    expect(match?.brand).toBe("amazon");
    expect(match?.kind).toBe("near");
  });

  it("ignore les libellés trop courts pour être discriminants", () => {
    // Sans garde-fou de longueur, « lidl » serait « proche » de « lcl ».
    expect(matchBrand("lidl", ["lcl"])).toBeNull();
  });
});

describe("analyse d'URL", () => {
  it("attribue un score élevé à un domaine imitant une marque", () => {
    const { score, details } = analyzeURL("https://paypa1-securite.com/login");
    expect(details.brandMatch?.brand).toBe("paypal");
    expect(score).toBeGreaterThanOrEqual(40);
  });

  it("décode le punycode avant de comparer aux marques", () => {
    const { details } = analyzeURL("https://xn--paypl-vsa.com/signin");
    expect(details.isPunycode).toBe(true);
    expect(details.brandMatch).not.toBeNull();
  });

  it("ne pénalise plus les TLD modernes légitimes", () => {
    const { details } = analyzeURL("https://vercel.dev/docs");
    expect(details.hasSuspiciousTLD).toBe(false);
  });

  it("pénalise les TLD à fort taux d'abus", () => {
    const { details } = analyzeURL("https://banque-securisee.tk/connexion");
    expect(details.hasLookalikeTLD).toBe(true);
  });

  it("détecte une adresse IP en guise de domaine", () => {
    const { details } = analyzeURL("http://192.168.4.21/secure/login");
    expect(details.isIP).toBe(true);
  });

  it("détecte des identifiants embarqués dans l'URL", () => {
    const { details } = analyzeURL("https://admin:secret@site.top/account");
    expect(details.hasCredentials).toBe(true);
  });

  it("ne signale pas un sous-domaine légitime comme empilement excessif", () => {
    const { details } = analyzeURL("https://mail.google.com/inbox");
    expect(details.hasExcessiveSubdomains).toBe(false);
  });
});

describe("listes noire et blanche", () => {
  it("reconnaît une entrée de blacklist même quand l'URL porte un chemin", () => {
    // Régression : normalizeKey produisait « amaz0n.com/gagnant », qui ne
    // correspondait ni par égalité ni par suffixe. Toute URL blacklistée avec un
    // chemin passait donc à travers.
    expect(isInBlacklist("https://amaz0n.com/gagnant")).toBe(true);
    expect(isInBlacklist("amaz0n.com")).toBe(true);
  });

  it("reconnaît une entrée de whitelist avec chemin et query", () => {
    expect(isInWhitelist("https://laposte.fr/outils/suivre?code=6A12")).toBe(true);
  });

  it("accepte les sous-domaines d'une entrée whitelistée", () => {
    expect(isInWhitelist("https://mail.google.com/inbox")).toBe(true);
  });

  it("refuse un domaine qui se contente de contenir une entrée whitelistée", () => {
    // « paypal.com.attaquant.ru » ne doit surtout pas hériter de la confiance
    // accordée à paypal.com.
    expect(isInWhitelist("https://paypal.com.attaquant.ru/login")).toBe(false);
  });
});

describe("sanitisation", () => {
  it("rejette une valeur vide", () => {
    expect(() => sanitize("   ", "message")).toThrow(SanitizationError);
  });

  it("rejette une valeur trop longue pour son type", () => {
    expect(() => sanitize("a".repeat(500), "phone")).toThrow(SanitizationError);
  });

  it("supprime les caractères invisibles utilisés pour casser les mots-clés", () => {
    // « urgent » coupé par un zero-width space (U+200B).
    expect(sanitize("ur​gent", "message")).toBe("urgent");
  });

  it("décode les entités HTML masquant un mot-clé", () => {
    expect(sanitize("&#117;rgent", "message")).toBe("urgent");
  });

  it("normalise les variantes Unicode pleine chasse (NFKC)", () => {
    expect(sanitize("ｕｒｇｅｎｔ", "message")).toBe("urgent");
  });

  it("préserve les homoglyphes d'autres alphabets (traités par le squelette)", () => {
    // NFKC ne doit PAS replier le « а » cyrillique sur le « a » latin : c'est le
    // rôle de homoglyph.ts, qui a besoin de le voir intact.
    const result = sanitize("аmazon.com", "url");
    expect(result).toContain("а");
  });

  it("sanitizeContext applique la même normalisation", () => {
    expect(sanitizeContext("ur​gent")).toBe("urgent");
    expect(sanitizeContext(undefined)).toBeUndefined();
  });

  it("détecte les répétitions pathologiques (ReDoS)", () => {
    expect(isReDoSSafe("a".repeat(300))).toBe(false);
    expect(isReDoSSafe("texte normal")).toBe(true);
  });
});

describe("évasion par encodage", () => {
  it("détecte une arnaque dont les mots-clés sont coupés par des caractères invisibles", () => {
    const evasive =
      "Votre compte sera susp​endu. Cliqu​ez ici pour vérifier votre compte : http://faux-site.tk/login";
    const plain =
      "Votre compte sera suspendu. Cliquez ici pour vérifier votre compte : http://faux-site.tk/login";

    expect(analyzeQuick(evasive).score).toBe(analyzeQuick(plain).score);
  });
});

describe("extraction d'entités", () => {
  it("extrait une URL sans schéma d'un SMS", () => {
    const { urls } = extractEntities(
      "Votre colis est bloqué, réglez les frais sur laposte-colis.top/pay",
    );
    expect(urls).toContain("laposte-colis.top/pay");
  });

  it("n'extrait pas le domaine d'un email comme si c'était une URL", () => {
    const { urls, emails } = extractEntities("Contactez-nous à service@arnaque.top");
    expect(emails).toEqual(["service@arnaque.top"]);
    expect(urls).toHaveLength(0);
  });

  it("ignore la ponctuation de fin de phrase collée aux mots", () => {
    const { urls } = extractEntities("Bonjour.Merci de votre réponse.");
    expect(urls).toHaveLength(0);
  });
});

describe("boucle de rétroaction", () => {
  it("extrait les entités citées dans un signalement", () => {
    const entities = extractReportableEntities(
      "J'ai reçu un SMS de arnaque-colis.top et un mail de escroc@yopmail.com, puis un appel du 06 12 34 56 78.",
    );

    expect(entities.map((e) => e.type).sort()).toEqual(["email", "phone", "url"]);
  });

  it("exclut l'adresse de la victime, qu'elle cite dans son propre récit", () => {
    // Le signalement type mêle les coordonnées de la victime et celles de
    // l'escroc dans la même phrase. Sans exclusion, on blacklisterait la victime.
    const entities = extractReportableEntities(
      "J'ai reçu un mail sur mon adresse marie@gmail.com de la part de escroc@yopmail.com",
      { exclude: ["marie@gmail.com"] },
    );

    const values = entities.map((e) => e.value);
    expect(values).not.toContain("marie@gmail.com");
    expect(values).toContain("escroc@yopmail.com");
  });

  it("ne met JAMAIS en liste noire la marque usurpée citée par la victime", () => {
    // Une victime raconte toujours son histoire en nommant la marque imitée.
    // Sans le filtre par liste blanche, le premier signalement d'un phishing
    // La Poste ferait blacklister laposte.fr — et casserait le service pour
    // tout le monde.
    const entities = extractReportableEntities(
      "J'ai cru que c'était laposte.fr mais le vrai lien était laposte-colis-suivi.top/pay",
    );

    const values = entities.map((e) => e.value);
    expect(values).not.toContain("laposte.fr");
    expect(values).toContain("laposte-colis-suivi.top/pay");
  });
});

describe("scoreToRisk", () => {
  it.each([
    [0, "safe"],
    [15, "safe"],
    [16, "low"],
    [30, "suspicious"],
    [51, "dangerous"],
    [76, "critical"],
    [100, "critical"],
  ])("classe le score %i en %s", (score, expected) => {
    expect(scoreToRisk(score)).toBe(expected);
  });
});
