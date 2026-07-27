// lib/validation/contact.ts
export const CONTACT_CONSTRAINTS = {
  // Bornes calquées sur le `check` de la table `contacts`
  // (supabase/migrations/20260415000000_initial_schema.sql). Les élargir ici
  // sans migrer la base rejouerait l'erreur 23514 côté Postgres.
  fullname: { min: 2,   max: 100  },
  email:    { min: 5,   max: 254  },
  subject:  { min: 1,   max: 100  },
  message:  { min: 10,  max: 5000 },
} as const;

export const ALLOWED_SUBJECTS = [
  'question',
  'suggestion',
  'partenariat',
  'media',
  'autre',
] as const;

export type AllowedSubject = (typeof ALLOWED_SUBJECTS)[number];

export interface RawContactInput {
  fullname: unknown;
  email:    unknown;
  subject:  unknown;
  message:  unknown;
}

export interface ValidatedContactInput {
  fullname: string;
  email:    string;
  subject:  AllowedSubject;
  message:  string;
}

export type ValidationResult =
  | { ok: true;  data: ValidatedContactInput }
  | { ok: false; errors: string[] };

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sanitizeString(value: string): string {
  return value
    .replaceAll('<', '')
    .replaceAll('>', '')
    .replaceAll(/&(?![a-zA-Z0-9]+;)/g, '')
    .replaceAll(/[\x00-\x1F\x7F]/g, '')
    .trim()
    .replaceAll(/\s+/g, ' ');
}

function isValidEmail(email: string): boolean {
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/.test(email);
}

function isAllowedSubject(value: unknown): value is AllowedSubject {
  return typeof value === 'string' && (ALLOWED_SUBJECTS as readonly string[]).includes(value);
}

export function isRawContactInput(value: unknown): value is RawContactInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  return ['fullname', 'email', 'subject', 'message'].every((k) => k in obj);
}

// ─── Validators ───────────────────────────────────────────────────────────────

// Marqueurs de spam de formulaire. On filtre par liste noire et non par liste
// blanche de caractères : une liste blanche latine rejetterait des noms
// parfaitement valides (中村, Ngô, Þórsdóttir), ce qui est un mauvais premier
// contact sur un site qui s'adresse à des victimes.
const FULLNAME_SPAM_PATTERNS: ReadonlyArray<{ pattern: RegExp; reason: string }> = [
  { pattern: /https?:\/\/|www\./iu, reason: 'ne peut pas contenir de lien' },
  { pattern: /@/u,                  reason: 'ne peut pas contenir d\'adresse email' },
  { pattern: /\d{5,}/u,             reason: 'ne peut pas contenir de suite de chiffres' },
];

/**
 * Politique de caractères acceptés dans un nom.
 *
 * Appelée uniquement quand `name` est déjà nettoyé (`sanitizeString`) et que sa
 * longueur respecte `CONTACT_CONSTRAINTS.fullname`. Ne pas revérifier ça ici.
 *
 * Retourne `[]` si le nom est accepté, sinon un message d'erreur affiché tel
 * quel à l'utilisateur.
 */
function validateFullnameCharacters(name: string): string[] {
  // `\p{L}` couvre tous les alphabets Unicode, pas seulement le latin.
  if (!/\p{L}/u.test(name)) return ['Le nom doit contenir au moins une lettre.'];

  const hit = FULLNAME_SPAM_PATTERNS.find(({ pattern }) => pattern.test(name));
  return hit ? [`Le nom ${hit.reason}.`] : [];
}

function validateFullname(v: unknown): string[] {
  if (typeof v !== 'string') return ['Le nom doit être une chaîne de caractères.'];
  const name = sanitizeString(v);
  if (name.length < CONTACT_CONSTRAINTS.fullname.min) {
    return [`Le nom doit contenir au moins ${CONTACT_CONSTRAINTS.fullname.min} caractères.`];
  }
  if (name.length > CONTACT_CONSTRAINTS.fullname.max) {
    return [`Le nom ne peut pas dépasser ${CONTACT_CONSTRAINTS.fullname.max} caractères.`];
  }
  return validateFullnameCharacters(name);
}

function validateEmail(v: unknown): string[] {
  if (typeof v !== 'string') return ["L'email doit être une chaîne de caractères."];
  const email = v.trim().toLowerCase();
  if (email.length < CONTACT_CONSTRAINTS.email.min) return ['Email trop court.'];
  if (email.length > CONTACT_CONSTRAINTS.email.max) return [`L'email ne peut pas dépasser ${CONTACT_CONSTRAINTS.email.max} caractères.`];
  if (!isValidEmail(email)) return ["Le format de l'email est invalide."];
  return [];
}

function validateSubject(v: unknown): string[] {
  if (isAllowedSubject(v)) return [];
  return [`Le sujet doit être l'une des valeurs suivantes : ${ALLOWED_SUBJECTS.join(', ')}.`];
}

function validateMessage(v: unknown): string[] {
  if (typeof v !== 'string') return ['Le message doit être une chaîne de caractères.'];
  const msg = sanitizeString(v);
  const errs: string[] = [];
  if (msg.length < CONTACT_CONSTRAINTS.message.min) errs.push(`Le message doit contenir au moins ${CONTACT_CONSTRAINTS.message.min} caractères.`);
  if (msg.length > CONTACT_CONSTRAINTS.message.max) errs.push(`Le message ne peut pas dépasser ${CONTACT_CONSTRAINTS.message.max} caractères.`);
  return errs;
}

// ─── Main validator ───────────────────────────────────────────────────────────

export function validateContactInput(raw: RawContactInput): ValidationResult {
  const errors = [
    ...validateFullname(raw.fullname),
    ...validateEmail(raw.email),
    ...validateSubject(raw.subject),
    ...validateMessage(raw.message),
  ];

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      fullname: sanitizeString(raw.fullname as string),
      email:    (raw.email as string).trim().toLowerCase(),
      subject:  raw.subject as AllowedSubject,
      message:  sanitizeString(raw.message as string),
    },
  };
}