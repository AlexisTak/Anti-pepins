/**
 * @file regex.ts
 *
 * CORRECTIONS APPORTÉES (voir résumé en fin de fichier) :
 * 1. Le spoofing de marques (amazon/paypal/google/gmail/...) n'est plus détecté
 *    par des classes de caractères [0o] qui matchent AUSSI l'orthographe légitime.
 *    -> remplacé par une comparaison de distance de Levenshtein sur le nom de
 *       domaine réel extrait de l'URL/email, contre une liste de domaines connus.
 * 2. "brand-subdomain" idem : remplacé par une vérification structurelle du host
 *    (sous-domaine contenant le nom de marque) plutôt qu'une regex trop permissive.
 * 3. Bug `c[vv]{1,2}` qui matchait "cv" (curriculum vitae) -> corrigé en `\bcvv\b`.
 * 4. `matchesPattern()` utilisait `.find()` sur une liste contenant des `type`
 *    dupliqués (ex: "domain-spoofing" x7, "tech-support" x5...) -> ne testait
 *    jamais que la première occurrence. Corrigé avec `.some()` sur tous les
 *    patterns du type demandé.
 * 5. Regex téléphone premium-rate `^0?8[1-9]` ne vérifiait pas la longueur totale
 *    -> corrigée avec `\d{7}$`.
 * 6. Chevauchement entre "wangiri" et "suspicious-international" (double comptage
 *    du score pour les mêmes indicatifs) -> "suspicious-international" exclut
 *    désormais explicitement les préfixes wangiri.
 */

import type { RegexResult, RegexTrigger, TriggerSeverity, AnalyzableType } from "./types";
import { SEVERITY_SCORES } from "./constants";

interface PatternDef {
  readonly re: RegExp;
  readonly severity: TriggerSeverity;
  readonly description: string;
  readonly type: string;
}

// ─── Détection de spoofing de marque par distance d'édition ───────────────────
//
// Plutôt que d'essayer d'énumérer toutes les variantes leetspeak possibles en
// regex (ce qui, mal fait, matche aussi l'orthographe légitime — voir bug #1),
// on extrait le nom de domaine réel et on le compare à une liste de domaines
// de confiance connus. Une distance de Levenshtein faible (1-2) sur un label
// suffisamment long est un signal fort de typosquatting/homoglyphe, sans jamais
// flaguer le domaine légitime lui-même (distance 0 = whitelisté = ignoré).

const KNOWN_BRAND_DOMAINS: readonly string[] = [
  "amazon.fr", "amazon.com",
  "paypal.com",
  "google.com", "gmail.com",
  "facebook.com",
  "microsoft.com", "outlook.com", "live.com",
  "apple.com", "icloud.com",
  "netflix.com",
  "spotify.com",
  "walmart.com",
  "dropbox.com",
  "chase.com",
  "wellsfargo.com",
  "yahoo.com",
  "hotmail.com",
  "protonmail.com",
  "credit-agricole.fr",
  "bnpparibas.fr", "bnpparibas.net",
  "societegenerale.fr",
  "caissedesdepots.fr",
  "banquepopulaire.fr",
  "laposte.fr", "colissimo.fr",
  "ameli.fr",
  "impots.gouv.fr",
];

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1]
        ? prev
        : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

function extractHost(value: string, type: AnalyzableType): string | null {
  if (type === "email") {
    const at = value.lastIndexOf("@");
    if (at === -1) return null;
    return value.slice(at + 1).trim().toLowerCase().replace(/[>)\]\s.,;]+$/, "");
  }
  const candidate = /^[a-z]+:\/\//i.test(value) ? value : `https://${value}`;
  try {
    return new URL(candidate).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Détecte le spoofing de marque via distance d'édition sur le label principal
 * du domaine, et/ou l'usage d'une marque connue comme sous-domaine trompeur.
 * Retourne null si le domaine est légitime ou non concerné.
 */
function detectBrandSpoofing(value: string, type: AnalyzableType): RegexTrigger | null {
  const host = extractHost(value, type);
  if (!host) return null;

  // Domaine exactement whitelisté (ou sous-domaine direct légitime, ex: mail.google.com)
  const isLegit = KNOWN_BRAND_DOMAINS.some(
    (brand) => host === brand || host.endsWith(`.${brand}`),
  );
  if (isLegit) return null;

  const parts = host.split(".");
  const registrableLabel = parts.length >= 2 ? parts[parts.length - 2] : parts[0];

  for (const brand of KNOWN_BRAND_DOMAINS) {
    const brandLabel = brand.split(".")[0];
    if (brandLabel.length < 4) continue; // évite les faux positifs sur labels très courts

    // Cas 1 : le label principal du domaine ressemble fortement à la marque
    // (typosquatting / homoglyphes / leetspeak), ex: "amaz0n-secure.com"
    const dist = levenshtein(registrableLabel, brandLabel);
    if (dist > 0 && dist <= 2) {
      return {
        type: "domain-spoofing",
        pattern: "levenshtein-brand-distance",
        match: host.substring(0, 100),
        severity: "critical",
        description: `Domaine "${host}" très proche de "${brand}" (distance ${dist}) — spoofing probable`,
      };
    }

    // Cas 2 : la marque apparaît telle quelle comme sous-domaine d'un autre
    // domaine, ex: "amazon.compte-securise-fr.com"
    if (parts.length > 2 && parts.slice(0, -2).includes(brandLabel)) {
      return {
        type: "brand-subdomain",
        pattern: "brand-as-subdomain",
        match: host.substring(0, 100),
        severity: "high",
        description: `Marque "${brandLabel}" utilisée comme sous-domaine de "${parts.slice(-2).join(".")}"`,
      };
    }
  }

  return null;
}

// ─── Patterns URL ──────────────────────────────────────────────────────────────
// NOTE: les anciens patterns de "domain-spoofing" et "brand-subdomain" à base de
// classes de caractères [0o]/[lI1] ont été retirés : ils matchaient aussi bien
// l'orthographe légitime des marques (ex: /amaz[0o]n/i matche "amazon"), ce qui
// générait un faux positif "critical" sur tout email/URL légitime mentionnant
// Amazon, PayPal, Google, Facebook, une banque française, etc.
// Cette détection est désormais assurée par detectBrandSpoofing() ci-dessus.

const URL_PATTERNS: readonly PatternDef[] = [
  {
    // Caractères non-latins utilisés comme homoglyphes (cyrillique, grec, arabe, géorgien)
    re: /[\u0400-\u04FF\u0370-\u03FF\u0600-\u06FF\u10A0-\u10FF]/,
    severity: "critical",
    description: "Caractères homoglyphes non-latins (cyrillique/grec/arabe/géorgien)",
    type: "homoglyph",
  },
  {
    // Paramètres d'exécution de code
    re: /[?&](?:cmd|exec|eval|script|onerror|onload)=/i,
    severity: "critical",
    description: "Paramètre d'exécution suspect",
    type: "execution-param",
  },
  {
    // Identifiants embarqués dans l'URL (user:pass@host)
    re: /https?:\/\/[^@\s]{1,200}@/,
    severity: "high",
    description: "Identifiants dans l'URL",
    type: "url-credentials",
  },
  {
    // Liens avec IP et port suspect
    re: /https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}:\d{2,5}/,
    severity: "high",
    description: "URL avec IP et port suspect",
    type: "ip-port-url",
  },
  {
    // TLDs à risque élevé
    re: /\.(?:xyz|top|tk|ml|ga|cf|gq|buzz|icu|shop|store|site|online|space|win|loan|bid|stream|work|date|faith|guru)(?:[/?#]|$)/i,
    severity: "low",
    description: "TLD à risque dans l'URL",
    type: "suspicious-tld",
  },
  {
    // URL raccourcies (masquent la destination réelle)
    re: /bit\.ly\/|tinyurl\.com\/|goo\.gl\/|t\.co\/|ow\.ly\/|is\.gd\/|cutt\.ly\/|rebrand\.ly\//i,
    severity: "medium",
    description: "URL raccourcie suspecte (masque la destination réelle)",
    type: "shortened-url",
  },
  {
    // URL avec adresse IP littérale
    re: /https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(?:\/|\?|#|$)/,
    severity: "high",
    description: "URL avec adresse IP littérale (technique de phishing courante)",
    type: "ip-url",
  },
  {
    // Paramètres de redirection encodés
    re: /(?:redirect|forward|goto|out|link)=https?%3A%2F%2F/i,
    severity: "high",
    description: "Paramètre de redirection encodé dans l'URL",
    type: "encoded-redirect",
  },
  {
    // Paths d'administration exposés
    re: /\/(?:wp-admin|wp-login|admin|login|signin|auth)\b/i,
    severity: "medium",
    description: "Path d'administration exposé (potentiel phishing)",
    type: "admin-path",
  },
] as const;

// ─── Patterns Email ────────────────────────────────────────────────────────────

const EMAIL_PATTERNS: readonly PatternDef[] = [
  {
    // Fournisseurs d'emails jetables courants
    re: /@(?:tempmail\.com|throwaway\.email|guerrillamail\.com|mailinator\.com|yopmail\.com|sharklasers\.com|dispostable\.com|fakeinbox\.com|temp-mail\.org|trashmail\.com|mohmal\.com|burnermail\.io|maildrop\.cc|spamgourmet\.com|mytemp\.email|harakirimail\.com|wegwerfmail\.de)/i,
    severity: "high",
    description: "Email jetable détecté",
    type: "disposable-email",
  },
  {
    // TLDs risqués dans les domaines email
    re: /@[a-z0-9-]+\.(?:xyz|top|tk|ml|ga|cf|gq|buzz|ru|cn|ng|icu|shop|store|site|online|space|win|loan|bid|stream)$/i,
    severity: "medium",
    description: "TLD suspect dans le domaine email",
    type: "suspicious-email-tld",
  },
  {
    // Mots-clés d'Escroquerie dans la partie locale ou le domaine
    re: /\b(?:winner|l[0o]ttery|jackp[0o]t|inheritance|urgen[ct]|v[e3]rify|suspendu|bl[0o]cked|n[0o]r[eé]ply|n[0o]-reply|d[0o]n[0o]treply)\b/i,
    severity: "medium",
    description: "Mot-clé frauduleux dans l'email",
    type: "fraud-keyword",
  },
  {
    // Partie locale d'email anormalement longue
    re: /[a-z0-9._%+-]{30,}@/i,
    severity: "medium",
    description: "Partie locale d'email anormalement longue (potentiel spoofing)",
    type: "long-email-local",
  },
  {
    // Email avec TLD très court
    re: /@[a-z0-9-]+\.\w{1,2}$/i,
    severity: "low",
    description: "Email avec TLD très court (potentiel domaine frauduleux)",
    type: "short-tld-email",
  },
  {
    // Email avec sous-domaines excessifs
    re: /@(?:\w+\.){3,}[a-z]{2,}$/i,
    severity: "medium",
    description: "Email avec sous-domaines excessifs (technique de masquage)",
    type: "excessive-subdomains",
  },
] as const;
// NOTE: l'ancien pattern "email-spoofing" (/g[0o]ma?i?l{1,2}\.c[0o]m/i etc.)
// matchait littéralement "gmail.com" correctement orthographié, flaguant en
// "high severity" n'importe quelle adresse Gmail/Yahoo/Hotmail légitime.
// Il est supprimé ; detectBrandSpoofing() gère désormais ce cas via le domaine.

// ─── Patterns Message ──────────────────────────────────────────────────────────

const MESSAGE_PATTERNS: readonly PatternDef[] = [
  {
    re: /(?:^|[^a-zA-ZÀ-ÿ])(?:urgen[ct]|urgenc[eé]|imm[eé3]diat(?:ement)?|d[eé3]p[eê3]ch[e3]z|asap|r4pid[e3]ment|derni[eè3]r[e3] (?:d[eé3]lai|chanc[e3])|action requise|d[eé3]lai expir[eé]|r[eé3]agissez|ne perdez pas de temps|temps limit[eé])(?:[^a-zA-ZÀ-ÿ]|$)/gi,
    severity: "medium",
    description: "Notion d'urgence",
    type: "urgency",
  },
  {
    re: /\b(?:compte (?:bl[o0]qu[eé]|suspendu|c[0o]mpr[0o]mis|v[e3]rifi[e3]|c[0o]nfirm[e3])|acc[eè3]s (?:bl[o0]qu[eé]|suspendu)|c[0o]nnexion suspecte|activit[eé3] inhabituelle|tentative de c[0o]nnexi[0o]n|[eé3]chec d'authentificati[0o]n|votre compte a [eé3]t[eé3] limit[eé])\b/gi,
    severity: "high",
    description: "Alerte compte bloqué/suspendu",
    type: "account-alert",
  },
  {
    re: /\b(?:cliquez ici|cliquez sur (?:ce )?lien|suivez ce lien|[o0]uvrez ce lien|c[0o]nnectez-v[0o]us|rendez-v[0o]us sur|appuyez sur le (?:bouton|lien)|validez v[0o]tre compte|c[0o]nfirmez v[0o]tre identit[eé3])\b/gi,
    severity: "medium",
    description: "Appel à l'action suspect",
    type: "call-to-action",
  },
  {
    re: /\b(?:gagn[eé3](?:z)? (?:[0-9]+|[0-9]+ ?(?:euro|€|\$)|iphone|v[o0]iture|cadeau)|argent facile|dev[e3]nir rich[e3]|millionnair[e3]|jackp[0o]t|l[0o]t[e3]ri[e3]|h[eé3]ritag[e3]|f[0o]rtun[e3]|r[e3]v[e3]nu g[ar]anti|s[0o]mme d'argent|gain [eé3]n[0o]rme|pr[0o]fit assur[eé3])\b/gi,
    severity: "high",
    description: "Promesse financière suspecte",
    type: "financial-promise",
  },
  {
    re: /\b(?:rendement (?:garanti|s[ûu]r)|multipli[e3]r (?:v[0o]tre|t[0o]n|ses) (?:argent|capital|mise)|investissement (?:garanti|sans risque)|trading (?:b[0o]t|aut[0o]matis[e3]|signal)|f[0o]rex (?:signal|pr[0o]fit)|bitc[0o]in (?:gratuit|gift|giveaway)|signaux de trading|pr[0o]fit journalier)\b/gi,
    severity: "medium",
    description: "Thème crypto/investissement suspect",
    type: "crypto-investment",
  },
  {
    re: /\bpool\s+de\s+min[a@]ge\b/gi,
    severity: "medium",
    description: "Pool de minage crypto suspect",
    type: "crypto-investment",
  },
  {
    re: /\b(?:t[a@]ux|rendement|ret[0o]ur)\s+de\s+\d+\s*%/gi,
    severity: "medium",
    description: "Taux de rendement suspect",
    type: "crypto-investment",
  },
  {
    re: /\bg[a@]gnez?\s+\d+\s*(?:%|p[0o]ur\s*cent)\s+(?:p[a@]r|ch[a@]que)\s+(?:j[0o]ur|sem[a@]ine|m[0o]is)\b/gi,
    severity: "high",
    description: "Promesse de gains périodiques suspects",
    type: "crypto-investment",
  },
  {
    re: /\binvestissement\s+g[a@]r[a@]nti\b/gi,
    severity: "high",
    description: "Investissement garanti (Escroquerie probable)",
    type: "investment",
  },
  {
    re: /\bs[a@]ns\s+risque\b/gi,
    severity: "medium",
    description: "Promesse sans risque (Escroquerie probable)",
    type: "investment",
  },
  {
    re: /\b(?:c[0o]lis (?:en attente|suspendu|retenu|bloqu[eé])|tentative de livraison|frais de d[0o]uane|c[0o]lis retenu|taxe d[0o]uani[eè]re|payer les frais|livrais[0o]n en attente|v[0o]tre c[0o]lis vous attend|relivrais[0o]n n[eé3]cessaire)\b/gi,
    severity: "medium",
    description: "Thème faux colis/livraison",
    type: "delivery-scam",
  },
  {
    re: /\b(?:virement|carte b[a@]nc[a@]ire|ib[an]|rib|p[a@]yp[a@]l|western uni[0o]n|m[0o]neygr[a@]m|m[a@]nd[a@]t|tr[a@]nsfert (?:d'argent|de f[0o]nds)|v[0o]tre c[a@]rte a [eé3]t[eé3] bl[o0]qu[eé]|m[a@]j de v[0o]s c[0o][0o]rd[0o]nn[eé3]es b[a@]nc[a@]ires)\b/gi,
    severity: "medium",
    description: "Thème bancaire/paiement",
    type: "banking-payment",
  },
  {
    re: /\b(?:p[0o]ursuites|pr[0o]c[eè3]s|[a@]mende|p[0o]lice|gend[a@]rmerie|tribun[a@]l|huissier|s[a@]isie|[a@]rrest[a@]ti[0o]n|dossier judici[a@]ire|proc[eè3]dure l[eé3]g[a@]le|s[a@]ncti[0o]n|p[eé3]n[a@]lit[eé3])\b/gi,
    severity: "high",
    description: "Menace ou intimidation",
    type: "threat",
  },
  {
    re: /\b(m[0o]n [a@]m[0o]ur|m[0o]n c[oœ]ur|je t'[a@]ime|m[a@]ri[a@]ge|env[0o]yer de l'[a@]rgent|[a@]ide-m[0o]i financ[iè]rement|mon ch[eé]ri|ma ch[eé]rie|[a@]me s[oœ]ur|rencontr[e3]r|relation s[e3]rieuse)\b/gi,
    severity: "medium",
    description: "Thème romance suspect",
    type: "romance-scam",
  },
  {
    re: /\b(supp[0o]rt technique|virus d[eé3]tect[eé3]|[0o]rdin[a@]teur infect[eé3]|[a@]ppelez m[a@]inten[a@]nt|num[eé3]r[0o] d'[a@]ssist[a@]nce|v[0o]tre [0o]rdin[a@]teur est bl[o0]qu[eé]|[a@]lerte de s[eé3]curit[eé3]|micr[0o]s[0o]ft supp[0o]rt|[a@]pple supp[0o]rt|erreur #)\b/gi,
    severity: "high",
    description: "Escroquerie support technique",
    type: "tech-support",
  },
  {
    re: /\bsupp[0o]rt\s+(?:micr[0o]s[0o]ft|[a@]pple|g[0o]{2}gle|[0o]r[a@]nge|sfr|free|b[0o]uygu[e3]s)\b/gi,
    severity: "high",
    description: "Escroquerie support technique (marque ciblée)",
    type: "tech-support",
  },
  {
    re: /\bvirus\s+(?:d[eé3]tect[eé3]|tr[0o]uv[eé3]|identifi[eé3])\b/gi,
    severity: "high",
    description: "Escroquerie support technique (virus détecté)",
    type: "tech-support",
  },
  {
    re: /\bv[0o]tre\s+(?:[0o]rdin[a@]teur|pc|[a@]pp[a@]reil)\s+(?:est\s+)?(?:infect[eé3]|c[0o]mpr[0o]mis|pir[a@]t[eé3])\b/gi,
    severity: "high",
    description: "Escroquerie support technique (appareil compromis)",
    type: "tech-support",
  },
  {
    re: /\bne\s+(?:fermez?|[eé3]teignez?)\s+pas\b/gi,
    severity: "high",
    description: "Escroquerie support technique (instruction de panique)",
    type: "tech-support",
  },
  {
    re: /\b[a@]ppelez?\s+(?:m[a@]inten[a@]nt|imm[eé3]di[a@]tement|t[0o]ut\s+de\s+suite)\b/gi,
    severity: "high",
    description: "Escroquerie support technique (appel d'urgence)",
    type: "tech-support",
  },
  {
    // Infos sensibles — "cv"/"cvv" corrigé : ne matche plus "curriculum vitae"
    re: /\b(m[0o]t de p[a@]sse|c[0o]de (?:de v[é3]rific[a@]ti[0o]n|sms|pin)|num[é3]r[0o] de c[a@]rte|d[a@]te de n[a@]iss[a@]nce|cvv|num[é3]r[0o] de s[é3]curit[é3] s[0o]ci[a@]le|c[0o][0o]rd[0o]nn[é3]es b[a@]nc[a@]ires|inf[0o]rm[a@]ti[0o]ns pers[0o]nnelles)\b/gi,
    severity: "high",
    description: "Demande d'informations sensibles",
    type: "personal-info-request",
  },
  {
    re: /\b(feu m[0o]n p[eè3]re|h[eé3]rit[a@]ge|di[a@]m[a@]nt|mines d'[0o]r|h[0o]mme d'[a@]ff[a@]ires|tr[a@]nsf[eé3]rer des f[0o]nds|f[0o]ndati[0o]n c[a@]rit[a@]tive|d[0o]n [a@]ux [0o]euvres|b[0o]nheur [a@]ssur[eé3]|b[eé3]n[eé3]dicti[0o]n)\b/gi,
    severity: "high",
    description: "Pattern brouteur",
    type: "brouteur",
  },
  {
    re: /\b([eé3]cris-m[0o]i sur wh[a@]ts[a@]pp|c[0o]nt[a@]cte-m[0o]i sur telegr[a@]m|rej[0o]ins-m[0o]i sur|c[h@]at sur wh[a@]ts[a@]pp|c[0o]mmunic[a@]ti[0o]n priv[eé3]e|p[a@]rl[0o]ns [a@]illeurs)\b/gi,
    severity: "low",
    description: "Redirection vers messagerie externe",
    type: "external-messaging",
  },
  {
    re: /\b(?:u\s*r\s*g\s*e\s*n\s*t|c\s*l\s*i\s*q\s*u\s*e\s*z|v\s*i\s*r\s*u\s*s|c\s*o\s*n\s*n\s*e\s*c\s*t\s*e\s*z)\b/gi,
    severity: "high",
    description: "Obfuscation par espaces détectée",
    type: "obfuscation-spaces",
  },
  {
    re: /\b(?:cpam|s[eé3]curit[eé3]\s+s[0o]ci[a@]le|c[a@]rte\s+vit[a@]le|[a@]meli|c[a@]f\b|[a@]ll[0o]c[a@]ti[0o]ns?\s+f[a@]mili[a@]les?|p[oô]le[- ]empl[0o]i|fr[a@]nce\s+tr[a@]v[a@]il|c[a@]isse\s+[a@]ll[0o]c[a@]ti[0o]ns)\b/gi,
    severity: "medium",
    description: "Impersonation administration française (CPAM / CAF / Ameli)",
    type: "impersonation-admin",
  },
  {
    re: /\b(?:ne\s+(?:communiquez?|partagez?|transmettez?)\s+(?:jamais\s+)?(?:ce\s+code|votre\s+code|ce\s+mot\s+de\s+passe)|votre\s+code\s+(?:de\s+(?:v[eé3]rific[a@]ti[0o]n|c[o0]nnexion|c[o0]nfirm[a@]ti[0o]n|s[eé3]curit[eé3])|otp|pin\s+temp[0o]r[a@]ire)\s*(?:est\s*)?:|c[o0]de\s+otp\b)\b/gi,
    severity: "high",
    description: "Tentative de vol de code OTP",
    type: "otp-theft",
  },
  {
    re: /\b(?:cpf\b|c[o0]mpte\s+pers[o0]nnel\s+de\s+f[o0]rm[a@]ti[o0]n|f[o0]rm[a@]ti[o0]n\s+gr[a@]tuite|fin[a@]ncement\s+cpf|v[o0]s\s+dr[o0]its?\s+cpf|cpf\s+(?:v[a@]\s+)?expir[e3]|cr[eé3]dit\s+f[o0]rm[a@]ti[o0]n\s+(?:dispon|expir))\b/gi,
    severity: "medium",
    description: "Escroquerie au CPF (formation factice)",
    type: "cpf-scam",
  },
  {
    re: /\b(?:remb[o0]ursement\s+(?:de\s+)?(?:tr[o0]p[- ]per[cç]u|de\s+l['']imp[oô]t|de\s+la\s+s[é]cu|en\s+att[é3]nte)|v[o0]us\s+(?:b[é]n[é]fici[é3]z|[a@]vez\s+dr[o0]it)\s+[a@]?\s*un\s+remb[o0]ursement|r[é]cl[a@]mez?\s+votre\s+remb[o0]ursement|d[é]p[o0]sez?\s+votre\s+demand[é3]\s+de\s+remb[o0]ursement)\b/gi,
    severity: "high",
    description: "Escroquerie au faux remboursement",
    type: "fake-refund",
  },
  {
    re: /\b(?:p[a@]ssw[0o]rd|c[a@]rd numb[e3]r|s[e3]cur[i1]ty|v[e3]r[i1]fy|c[0o]nf[i1]rm|a[c@][c0]unt|b[a@]nk [a@]cc[0o]unt|l[0o]gin inf[0o])\b/gi,
    severity: "high",
    description: "Homoglyphes numériques détectés",
    type: "homoglyph-numeric",
  },
  {
    re: /\b(?:vid[eé3][o0]\s+c[o0]mpr[o0]mettante|ph[o0]t[o0]s?\s+intimes?|webcam\s+pirat[eé3]e|cam[eé3]ra\s+pirat[eé3]e|enregistr[eé3]\s+v[o0]tre\s+[eé3]cran|images?\s+c[o0]mpr[o0]mettantes?|je\s+vais\s+diffuser|je\s+vais\s+publier\s+(?:vos|tes)|p[o0]rtefeuille\s+bitc[o0]in)\b/gi,
    severity: "critical",
    description: "Sextortion / chantage à la webcam",
    type: "sextortion",
  },
  {
    re: /\b(?:scannez?\s+(?:ce\s+)?qr|scanner?\s+le\s+qr|flashez?\s+ce\s+code|paiement\s+par\s+qr|qr\s+code\s+de\s+paiement)\b/gi,
    severity: "medium",
    description: "Escroquerie par QR code",
    type: "qr-scam",
  },
  {
    re: /\b(?:facture\s+impay[eé3]e|facture\s+en\s+attente|paiement\s+en\s+retard|relance\s+de\s+facture|mise\s+en\s+demeure|dernier\s+rappel\s+(?:avant|de)|r[eé3]gulariser\s+votre\s+situation|solde\s+d[eé3]biteur|pr[eé3]l[eè3]vement\s+rejet[eé3])\b/gi,
    severity: "medium",
    description: "Fausse facture ou mise en demeure",
    type: "fake-invoice",
  },
  {
    re: /\b(?:travail\s+[aà]\s+domicile|emploi\s+facile|revenus?\s+compl[eé3]mentaires?|commission\s+garantie|saisie\s+de\s+donn[eé3]es|client\s+myst[eè3]re|myst[eè3]re\s+shopper|testeur\s+de\s+produits|gagner\s+de\s+l'argent\s+facilement)\b/gi,
    severity: "medium",
    description: "Escroquerie à l'emploi / travail facile",
    type: "employment-scam",
  },
  {
    // Arnaque aux tâches : payé pour liker ou noter, avant une demande de dépôt.
    re: /\b(?:liker\s+des\s+(?:vid[eé3][o0]s|publicati[o0]ns|p[o0]sts|pages)|(?:pay[eé3]e?s?|r[eé3]mun[eé3]r[eé3]e?s?)\s+p[o0]ur\s+(?:liker|aimer|n[o0]ter|c[o0]mmenter|regarder\s+des\s+vid[eé3][o0]s)|\d+\s*(?:[aà-]\s*\d+\s*)?€\s+par\s+j[o0]ur\s+depuis\s+chez\s+v[o0]us)/gi,
    severity: "critical",
    description: "Arnaque aux tâches rémunérées (liker, noter des contenus)",
    type: "employment-scam",
  },
  {
    re: /\b(?:service\s+(?:anti-?)?fraude\s+de\s+v[o0]tre\s+banque|ne\s+raccr[o0]chez\s+pas|c[o0]nseiller\s+(?:bancaire\s+)?va\s+v[o0]us\s+(?:demander|appeler|rappeler))/gi,
    severity: "high",
    description: "Faux conseiller bancaire (service fraude, appel à ne pas raccrocher)",
    type: "fake-bank-advisor",
  },
  {
    re: /\b(?:loyer\s+tr[eè3]s?\s+bas|caution\s+par\s+mandat|envoyez?\s+la\s+caution|virement\s+avant\s+visite|pas\s+disponible\s+pour\s+la\s+visite|cl[eé3]s?\s+par\s+courrier|nous?\s+sommes?\s+(?:actuellement\s+)?[aà]\s+l'[eé3]tranger)\b/gi,
    severity: "high",
    description: "Escroquerie à la location immobilière",
    type: "rental-scam",
  },
  {
    re: /\b(?:carte\s+cadeau|carte\s+(?:itunes|google\s+play|steam|amazon|pcs)|coupon\s+recharge|carte\s+pr[eé3]pay[eé3]e|achetez?\s+des\s+cartes|envoyez?\s+les\s+codes)\b/gi,
    severity: "high",
    description: "Escroquerie aux cartes cadeaux",
    type: "gift-card-scam",
  },
  {
    re: /\b(?:your\s+account\s+has\s+been|verify\s+your\s+identity|you\s+have\s+won|dear\s+winner|claim\s+your\s+prize|act\s+now|limited\s+time\s+offer|congratulations?\s+you|selected\s+winner|wire\s+transfer|western\s+union)\b/gi,
    severity: "medium",
    description: "Phrase d'Escroquerie en anglais ciblant des francophones",
    type: "english-scam-phrase",
  },
  {
    re: /\b(?:airdrop|giveaway|drop)\s+(?:gratuit|free)\s*(?:bitcoin|ethereum|crypto|btc|eth)\b/gi,
    severity: "high",
    description: "Faux airdrop ou giveaway crypto",
    type: "crypto-giveaway",
  },
  {
    re: /\b(?:staking|mining|yield\s+farming)\s+(?:pool|platform|service)\b/gi,
    severity: "medium",
    description: "Plateforme de staking/mining suspecte",
    type: "crypto-staking-scam",
  },
  {
    re: /\b(?:nft|token)\s+(?:free|gratuit|giveaway|drop|mint)\b/gi,
    severity: "medium",
    description: "Escroquerie NFT gratuite",
    type: "nft-scam",
  },
  {
    re: /\b(?:v[eé3]rifi[e3]z?\s+v[o0]tre\s+c[o0]mpte|v[eé3]rifi[e3]z?\s+v[o0]tre\s+identit[eé3]|c[o0]nfirmez?\s+v[o0]tre\s+c[o0]mpte)\s+(?:sin[o0]n\s+[a@]ttendre|sous\s+24h|urgent)\b/gi,
    severity: "high",
    description: "Fausse vérification de compte (phishing)",
    type: "social-verification-scam",
  },
  {
    re: /\b(?:v[o0]us\s+[a@]vez\s+[eé3]t[eé3]\s+s[eé3]lectionn[eé3]|v[o0]us\s+[a@]vez\s+gagn[eé3]|f[eé3]licitat[i0o]ns)\s+(?:influenc[eé3]ur|ambassadeur|partenaire)\b/gi,
    severity: "medium",
    description: "Fausse offre d'influenceur/ambassadeur",
    type: "influencer-scam",
  },
  {
    re: /\b(?:skin|compte|account)\s+(?:fortnite|fifa|call\s+of\s+duty|cs:go|valorant|league\s+of\s+legends|roblox)\s+(?:gratuit|free|pas\s+cher|low\s+price)\b/gi,
    severity: "medium",
    description: "Vente de comptes/skins de jeux suspects",
    type: "gaming-scam",
  },
  {
    re: /\b(?:g[eé3]n[eé3]rateur\s+de\s+(?:skin|v-bucks|robux)|triche|cheat|hack)\b/gi,
    severity: "medium",
    description: "Générateur de monnaie virtuelle (arnaque)",
    type: "game-cheat-scam",
  },
  {
    re: /\b(?:m[eé3]dicament|traitement|pilule|viagra|cialis)\s+(?:gratuit|pas\s+cher|sans\s+ordonnance|livraison\s+rapide)\b/gi,
    severity: "medium",
    description: "Vente de médicaments non réglementés",
    type: "medicine-scam",
  },
  {
    re: /\b(?:perte\s+de\s+poids|maigrir|br[ûu]leur\s+de\s+graisse)\s+(?:rapide|miracle|garanti|sans\s+effort)\b/gi,
    severity: "low",
    description: "Produit amaigrissant miracle (arnaque)",
    type: "weightloss-scam",
  },
  {
    re: /\b(?:prime|subvention|aide\s+financi[eè3]re)\s+(?:de\s+l'[eé3]tat|gouvernementale|europ[eé3]enne)\s+(?:sans\s+condition|pour\s+tous)\b/gi,
    severity: "high",
    description: "Fausse subvention gouvernementale",
    type: "government-grant-scam",
  },
  {
    re: /\b(?:remboursement|r[eé3]duction)\s+(?:d'imp[oô]t|de\s+taxe|caf|p[oô]le\s+emploi)\s+(?:automatique|sans\s+demande)\b/gi,
    severity: "high",
    description: "Faux remboursement d'impôts ou d'aides sociales",
    type: "tax-refund-scam",
  },
] as const;

// ─── Patterns Téléphone ─────────────────────────────────────────────────────────

// Indicatifs Wangiri (rappel surtaxé) — testés en premier et exclus de la liste
// générique ci-dessous pour éviter un double comptage du score.
const WANGIRI_PREFIXES = "876|284|473|268|676|682|809|767|758|246|649";

const PHONE_PATTERNS: readonly PatternDef[] = [
  {
    // Numéro surtaxé français : préfixe 08[1-9] ET longueur totale correcte (10 chiffres)
    re: /^0?8[1-9]\d{7}$/,
    severity: "medium",
    description: "Numéro surtaxé français",
    type: "premium-rate",
  },
  {
    re: new RegExp(`^\\+(?:${WANGIRI_PREFIXES})`),
    severity: "high",
    description: "Indicatif Wangiri (Escroquerie au rappel surtaxé)",
    type: "wangiri",
  },
  {
    // Indicatifs internationaux à risque — exclut les préfixes déjà couverts par "wangiri"
    // (lookahead négatif) pour ne pas cumuler deux fois le score sur le même numéro.
    re: new RegExp(
      `^\\+(?!(?:${WANGIRI_PREFIXES}))(?:229|225|237|221|226|228|242|243|233|234|224|223|222|227|220|232|231|235|236|240|241|373|375|380|252|211|249|254|255|256|95|855|856|63)`,
    ),
    severity: "medium",
    description: "Indicatif international à risque",
    type: "suspicious-international",
  },
  {
    re: /^\d{16,}$/,
    severity: "low",
    description: "Numéro de longueur anormale",
    type: "abnormal-format",
  },
] as const;

// ─── Map de sélection par type ──────────────────────────────────────────────────

const PATTERNS_BY_TYPE: Readonly<Record<AnalyzableType, readonly PatternDef[]>> = {
  url:     URL_PATTERNS,
  email:   [...URL_PATTERNS, ...EMAIL_PATTERNS],
  message: MESSAGE_PATTERNS,
  text:    MESSAGE_PATTERNS,
  phone:   PHONE_PATTERNS,
  siret:   [], // SIRET uses dedicated analyzer (Luhn + API INSEE)
  rna:     [], // RNA uses dedicated analyzer (API recherche-entreprises)
  image:   [], // Images use vision AI (OCR + risk judgment) - no regex patterns
};

// ─── Moteur d'analyse ───────────────────────────────────────────────────────────

/**
 * @param value    - Valeur déjà sanitisée
 * @param type     - Type de contenu
 */
export function analyzeWithRegex(value: string, type: AnalyzableType): RegexResult {
  const patterns = PATTERNS_BY_TYPE[type];
  const triggers: RegexTrigger[] = [];
  let totalScore = 0;

  for (const { re, severity, description, type: triggerType } of patterns) {
    re.lastIndex = 0;
    const match = re.exec(value);
    if (match !== null) {
      triggers.push({
        type: triggerType,
        pattern: re.source.substring(0, 50),
        match: match[0].substring(0, 100),
        severity,
        description,
      });
      totalScore += SEVERITY_SCORES[severity];
    }
  }

  // Détection de spoofing de marque par distance d'édition (URL et email
  // uniquement) — remplace les anciennes regex à classes de caractères.
  if (type === "url" || type === "email") {
    const brandTrigger = detectBrandSpoofing(value, type);
    if (brandTrigger) {
      triggers.push(brandTrigger);
      totalScore += SEVERITY_SCORES[brandTrigger.severity];
    }
  }

  return {
    score: Math.min(100, totalScore),
    triggers,
    details: {
      patternsTested: patterns.length + (type === "url" || type === "email" ? 1 : 0),
      matchesFound:   triggers.length,
      inputLength:    value.length,
    },
  };
}

// ─── Utilitaires ────────────────────────────────────────────────────────────────

/**
 * Teste si `value` matche AU MOINS UN des patterns enregistrés sous `patternType`.
 * Corrigé : utilisait auparavant `.find()`, qui ne testait que la première
 * occurrence d'un `type` dupliqué (ex: "domain-spoofing" apparaît plusieurs fois),
 * ignorant silencieusement les autres.
 */
export function matchesPattern(value: string, patternType: string): boolean {
  const all = [...URL_PATTERNS, ...EMAIL_PATTERNS, ...MESSAGE_PATTERNS, ...PHONE_PATTERNS];
  const defs = all.filter((p) => p.type === patternType);
  if (defs.length === 0) {
    // Types gérés hors regex (domain-spoofing / brand-subdomain via Levenshtein)
    if (patternType === "domain-spoofing" || patternType === "brand-subdomain") {
      const trigger = detectBrandSpoofing(value, /@/.test(value) ? "email" : "url");
      return trigger?.type === patternType;
    }
    return false;
  }
  return defs.some(({ re }) => {
    re.lastIndex = 0;
    return re.test(value);
  });
}

export function getAvailablePatterns(): readonly { type: string; description: string; severity: TriggerSeverity }[] {
  const regexBased = [...URL_PATTERNS, ...EMAIL_PATTERNS, ...MESSAGE_PATTERNS, ...PHONE_PATTERNS].map(
    ({ type, description, severity }) => ({ type, description, severity }),
  );
  return [
    ...regexBased,
    { type: "domain-spoofing", description: "Domaine proche d'une marque connue (distance d'édition)", severity: "critical" as TriggerSeverity },
    { type: "brand-subdomain", description: "Marque connue utilisée comme sous-domaine trompeur", severity: "high" as TriggerSeverity },
  ];
}