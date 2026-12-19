import type { RegexTrigger } from "./types";

const SECRET = /\b(?:codes? (?:a usage unique|de verification|de securite|sms|otp|affiches? a l['’]ecran)|(?:six|6) chiffres.{0,48}(?:recevoir|recus?))\b/;
const SHARE = /\b(?:dicter|dictez|lire|lisez|partager|partagez|donner|donnez|communiquer|communiquez|transmettre|transmettez|envoyer|envoyez)\b/;
const APPROVAL = /\b(?:valider|validez|approuver|approuvez|confirmer|confirmez|accepter|acceptez)\b/;
const LOGIN = /\b(?:notification|demande)\b.{0,38}\b(?:connexion|authentification)\b/;
const THIRD_PARTY = /\b(?:vous demande|a ma demande|pour moi|pour nous|conseiller|technicien)\b/;
const VOUCHER = /\b(?:recharges? prepayees?|cartes? (?:cadeaux?|prepayees?)|coupons? de recharge)\b/;
const PAYMENT = /\b(?:payer|payez|regler|reglez|rembourser|remboursez|paiement|remboursement)\b/;
const VOUCHER_REF = /\b(?:codes?|references?)\b/;
const NEGATIVE = /\b(?:ne (?:me |nous |vous |le |les )?[\p{L}]+ (?:jamais|pas)|n['’](?:en |y )?[\p{L}]+ (?:jamais|pas)|aucun (?:conseiller|agent|technicien)|ne vous demandera jamais)\b/u;
const PROTECTIVE = /\b(?:ne (?:me |nous |le |les )?(?:dictez|partagez|donnez|transmettez|communiquez|lisez)|aucun (?:conseiller|agent|technicien))\b/;
const PAST_GIFT = /\b(?:a|ai|as|avons|ont) (?:offert|recu)\b/;
const ONLY_ORDER_REF = /\b(?:numero|code|reference) (?:de |du |d['’])(?:commande|colis|reservation|suivi)\b/;

const finding = (type: string, description: string): RegexTrigger => ({
  type, pattern: type, match: "", severity: "medium", description,
});

function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[ \t\u00a0\u202f]+/g, " ");
}

/** Analyse clause par clause. Les constats ne reproduisent pas les données saisies. */
export function assessSensitiveActions(prose: string): {
  readonly lexicalText: string;
  readonly findings: RegexTrigger[];
} {
  const findings = new Map<string, RegexTrigger>();
  const add = (type: string, description: string) => findings.set(type, finding(type, description));
  const parts = prose.split(/([.!?;:\n]+|\b(?:mais|pourtant|cependant)\b)/iu);
  const lexicalParts = parts.map((part) => {
    const clause = normalize(part);
    const negated = NEGATIVE.test(clause);
    const sharesSecret = SECRET.test(clause) && SHARE.test(clause);
    const voucher = VOUCHER.test(clause);
    const requestsVoucher = voucher && (PAYMENT.test(clause) || (SHARE.test(clause) && VOUCHER_REF.test(clause)));
    if (!negated) {
      if (sharesSecret) add("secret-sharing-request", "Le message demande de communiquer un code de vérification ou des chiffres reçus.");
      if (APPROVAL.test(clause) && LOGIN.test(clause) && THIRD_PARTY.test(clause)) {
        add("login-approval-request", "Un tiers demande d’approuver une connexion. Vérifiez que vous êtes à l’origine de la demande.");
      }
      if (requestsVoucher) add("prepaid-payment-request", "Le message associe une recharge ou une carte prépayée à un règlement ou à une demande de référence.");
    }
    // Ne retire que le vocabulaire ambigu d’un contexte précis, pas les autres indices.
    if (negated && sharesSecret && PROTECTIVE.test(clause)) {
      return part.replace(/\bcodes?(?:\s+(?:à usage unique|de vérification|de sécurité|sms|otp))?\b/giu, " ");
    }
    if (voucher && PAST_GIFT.test(clause) && !SHARE.test(clause) && !PAYMENT.test(clause)) {
      return part.replace(/\bcartes?\s+cadeaux?\b/giu, " ");
    }
    if (ONLY_ORDER_REF.test(clause)) {
      return part.replace(/\b(?:numéros?|codes?|références?)\s+(?:de\s+|du\s+|d['’])(?:commande|colis|réservation|suivi)\b/giu, "référence commerciale");
    }
    return part;
  });
  return { lexicalText: lexicalParts.join(""), findings: [...findings.values()] };
}
