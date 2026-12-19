import type { RegexTrigger } from "./types";

const SECRET = /\b(?:codes? (?:a usage unique|de verification|de securite|sms|otp|affiches? a l['’]ecran)|(?:six|6) chiffres.{0,48}(?:recevoir|recus?))\b/;
const SHARE = /\b(?:dicte[rz]?|lire|lis|lisez|partage[rz]?|donne[rz]?|communique[rz]?|transmet(?:s|tre|tez)|envoye[rz]|envoie)\b/;
const PHONE_PROBLEM = /\b(?:(?:telephone|portable|mobile).{0,24}(?:casse|perdu|vole|en panne|hs)|(?:perdu|casse|vole) (?:mon|le) (?:telephone|portable|mobile))\b/;
const CONTACT_CHANGE = /\b(?:ecris|contacte|ajoute|appelle|joins)[ -]moi\b.{0,48}\b(?:whatsapp|nouveau numero|ce numero)\b/;
const MONEY_REQUEST = /\b(?:faire|fais|effectuer|effectue|envoyer|envoie|virer|vire|transferer|transfere)\b.{0,32}\b(?:virement|argent|euros?|\d+ *€)/;
const DELIVERY_PROBLEM = /\bcolis\b.{0,60}\b(?:ne (?:rentre|passe|tient) pas|trop (?:grand|gros|volumineux))\b.{0,40}\bboite aux lettres\b/;
const RESCHEDULE = /\b(?:choisis|choisissez|selectionnez|reservez|modifier|modifiez|reprogrammez|replanifiez)\b.{0,40}\b(?:creneau|date|livraison)\b/;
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
export function assessSensitiveActions(prose: string, hasUntrustedLink = false): {
  readonly lexicalText: string;
  readonly findings: RegexTrigger[];
} {
  const findings = new Map<string, RegexTrigger>();
  const add = (type: string, description: string) => findings.set(type, finding(type, description));
  const message = normalize(prose).replace(/\s+/g, " ");
  if (/\b(?:maman|papa)\b/.test(message) && PHONE_PROBLEM.test(message)
      && (CONTACT_CHANGE.test(message) || MONEY_REQUEST.test(message))) {
    add("family-impersonation", "Un proche évoque un problème de téléphone et demande de changer de canal ou d’envoyer de l’argent. Rappelez-le sur son numéro habituel.");
  }
  if (hasUntrustedLink && DELIVERY_PROBLEM.test(message) && RESCHEDULE.test(message)) {
    add("delivery-rescheduling", "Un colis annoncé trop volumineux sert à proposer une nouvelle livraison via un lien non reconnu. Vérifiez le suivi directement chez le transporteur.");
  }
  const parts = prose.split(/([.!?;:\n]+|\b(?:mais|pourtant|cependant)\b)/iu);
  const lexicalParts = parts.map((original) => {
    // Neutraliser uniquement l'interdiction, en conservant toute autre demande.
    const part = original.replace(
      /^\s*ne\s+(?:donnez?|communiquez?|partagez?|transmets|transmettez)\s+jamais\s+(?:votre|ton)\s+code\b/iu,
      " ",
    );
    const clause = normalize(part);
    if (/^\s*ne le (?:communiquez?|partagez?|donnez?) a personne\s*$/.test(clause)) return " ";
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

