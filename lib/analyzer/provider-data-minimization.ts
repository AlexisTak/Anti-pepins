/**
 * Redaction limited to high-confidence textual identifiers before sending to an
 * external analyzer. Local rules still see the original. This is not a general
 * anonymizer; names, addresses, identifiers in novel formats and images need
 * separate handling.
 */
const IBAN_LENGTH: Readonly<Record<string, number>> = {
  AD: 24, AT: 20, BE: 16, BG: 22, CH: 21, CY: 28, CZ: 24,
  DE: 22, DK: 18, EE: 20, ES: 24, FI: 18, FR: 27, GB: 22,
  GR: 27, HR: 21, HU: 28, IE: 22, IS: 26, IT: 27, LI: 21,
  LT: 20, LU: 20, LV: 21, MC: 27, MT: 31, NL: 18, NO: 15,
  PL: 28, PT: 25, RO: 24, SE: 24, SI: 19, SK: 24,
};

function redactIbans(text: string): string {
  const starts = /\b([A-Z]{2})\d{2}/gi;
  const separator = /[ \u00a0\u202f]/;
  const letterOrDigit = /[A-Z0-9]/i;
  let previous = 0;
  let result = "";
  for (const match of text.matchAll(starts)) {
    const start = match.index;
    const length = IBAN_LENGTH[match[1].toUpperCase()];
    if (!length || start < previous) continue;
    let end = start + 4;
    let count = 4;
    // In a printed IBAN, optional spaces separate groups of four.
    while (count < length) {
      if (count % 4 === 0 && separator.test(text.charAt(end))) end++;
      if (!letterOrDigit.test(text.charAt(end))) break;
      end++;
      count++;
    }
    if (count !== length || /[\p{L}\p{N}_]/u.test(text.charAt(end))) continue;
    result += text.slice(previous, start) + "[IBAN masqué]";
    previous = end;
  }
  return result + text.slice(previous);
}

function resemblesPaymentCard(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  // Preserve ordinary numbers rather than hiding every identifier of this length.
  if (!/^[2-6]\d{12,18}$/.test(digits)) return false;
  let sum = 0;
  for (let index = digits.length - 1; index >= 0; index--) {
    const digit = Number(digits[index]);
    const weighted = (digits.length - index) % 2 === 0 ? digit * 2 : digit;
    sum += weighted > 9 ? weighted - 9 : weighted;
  }
  return sum % 10 === 0;
}

export function minimizeProviderText(text: string): string {
  return redactIbans(text)
    // Keep hostnames, paths, parameter names, and unrelated query parameters.
    .replace(/(https?:\/\/)[^\s:/@?#<>"']+:[^\s/@?#<>"']+@/gi, "$1[identifiants masqués]@")
    .replace(/([?&](?:access_token|refresh_token|token|session|session_id|password|passwd|secret|otp|api_key)=)[^\s"'<>#&]+/gi, "$1[valeur masquée]")
    // Keep the domain, an important signal in suspected impersonation.
    .replace(/[\p{L}\p{N}._%+'-]+@([\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)/gu, "[adresse masquée]@$1")
    .replace(/\b\d(?:[ \u00a0\u202f-]?\d){12,18}\b/g, (value: string, start: number, input: string) => {
      const prefix = input.slice(Math.max(0, start - 24), start);
      if (/\b(?:siret|siren)[ \t]*[:=]?[ \t]*$/i.test(prefix)) return value;
      return resemblesPaymentCard(value) ? "[numéro de carte masqué]" : value;
    })
    // French phone numbers; keep the accompanying request language.
    .replace(/(?<![\p{L}\p{N}_])(?:0[1-9]|(?:\+33|0033)[ .\u00a0\u202f-]?[1-9])(?:[ .\u00a0\u202f-]?\d{2}){4}(?![\p{L}\p{N}_])/gu, "[téléphone masqué]")
    .replace(
      /(?<![\p{L}\p{N}_])((?:otp|pin|cvv|cvc|code[ \t]+(?:de[ \t]+(?:v[ée]rification|confirmation|connexion|s[ée]curit[ée])|d['’]acc[èe]s)|verification[ \t]+code)[ \t]*(?:[:=]|est\b|is\b)[ \t]*)\d{3,8}(?![\p{L}\p{N}_])/giu,
      "$1[code masqué]",
    );
}
