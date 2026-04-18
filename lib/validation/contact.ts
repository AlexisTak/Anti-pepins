// lib/validation/contact.ts
export const CONTACT_CONSTRAINTS = {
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
  email:    unknown;
  subject:  unknown;
  message:  unknown;
}

export interface ValidatedContactInput {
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
  return ['email', 'subject', 'message'].every((k) => k in obj);
}

// ─── Validators ───────────────────────────────────────────────────────────────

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
    ...validateEmail(raw.email),
    ...validateSubject(raw.subject),
    ...validateMessage(raw.message),
  ];

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      email:    (raw.email as string).trim().toLowerCase(),
      subject:  raw.subject as AllowedSubject,
      message:  sanitizeString(raw.message as string),
    },
  };
}