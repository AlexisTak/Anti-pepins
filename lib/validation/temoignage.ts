// lib/validation/temoignage.ts
//
// Validations calquées sur la table `public.temoignages`
// (supabase/migrations/20260415000000_initial_schema.sql).
// Toute divergence ici se traduirait par une erreur Postgres côté production.

export const TEMOIGNAGE_CONSTRAINTS = {
  prenom: { min: 1, max: 50 },
  age:    { min: 10, max: 120 },
  content:{ min: 20, max: 5000 },
} as const;

export const ALLOWED_SCAM_TYPES = [
  'phishing',
  'romance',
  'fake-shop',
  'investment',
  'tech-support',
  'sms-livraison',
  'lottery',
  'fake-job',
  'identity',
  'harassment',
  'autre',
] as const;

export type AllowedScamType = (typeof ALLOWED_SCAM_TYPES)[number];

export type TemoignageField =
  | 'prenom'
  | 'age'
  | 'scamType'
  | 'incidentDate'
  | 'content';

export interface RawTemoignageInput {
  prenom:       unknown;
  age:          unknown;
  scamType:     unknown;
  incidentDate: unknown;
  content:      unknown;
}

export interface ValidatedTemoignageInput {
  prenom:       string;
  age:          number;
  scamType:     AllowedScamType;
  incidentDate: string;
  content:      string;
}

export type TemoignageFieldErrors = Partial<Record<TemoignageField, string[]>>;

export type TemoignageValidationResult =
  | { ok: true; data: ValidatedTemoignageInput }
  | { ok: false; fieldErrors: TemoignageFieldErrors };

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

function isAllowedScamType(value: unknown): value is AllowedScamType {
  return typeof value === 'string' && (ALLOWED_SCAM_TYPES as readonly string[]).includes(value);
}

function isValidISODate(value: string): boolean {
  const d = Date.parse(value);
  if (Number.isNaN(d)) return false;
  const parsed = new Date(value);
  const yyyy = parsed.getFullYear().toString();
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}` === value;
}

// ─── Validators ───────────────────────────────────────────────────────────────

const PRENOM_SPAM_PATTERNS: ReadonlyArray<{ pattern: RegExp; reason: string }> = [
  { pattern: /https?:\/\/|www\./iu, reason: 'ne peut pas contenir de lien' },
  { pattern: /@/u,                  reason: 'ne peut pas contenir d\'adresse email' },
  { pattern: /\d{5,}/u,             reason: 'ne peut pas contenir de suite de chiffres' },
];

function validatePrenomCharacters(name: string): string[] {
  if (!/\p{L}/u.test(name)) return ['Le prénom doit contenir au moins une lettre.'];

  const hit = PRENOM_SPAM_PATTERNS.find(({ pattern }) => pattern.test(name));
  return hit ? [`Le prénom ${hit.reason}.`] : [];
}

function validatePrenom(v: unknown): string[] {
  if (typeof v !== 'string') return ['Le prénom doit être une chaîne de caractères.'];
  const name = sanitizeString(v);
  const errs: string[] = [];
  if (name.length < TEMOIGNAGE_CONSTRAINTS.prenom.min) {
    errs.push(`Le prénom doit contenir au moins ${TEMOIGNAGE_CONSTRAINTS.prenom.min} caractère.`);
  }
  if (name.length > TEMOIGNAGE_CONSTRAINTS.prenom.max) {
    errs.push(`Le prénom ne peut pas dépasser ${TEMOIGNAGE_CONSTRAINTS.prenom.max} caractères.`);
  }
  errs.push(...validatePrenomCharacters(name));
  return errs;
}

function validateAge(v: unknown): string[] {
  let numeric: number;
  if (typeof v === 'number') {
    numeric = v;
  } else if (typeof v === 'string') {
    if (!/^\d+$/.test(v.trim())) return ['L\'âge doit être un nombre entier.'];
    numeric = Number.parseInt(v.trim(), 10);
  } else {
    return ['L\'âge doit être un nombre entier.'];
  }

  if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) {
    return ['L\'âge doit être un nombre entier.'];
  }
  if (numeric < TEMOIGNAGE_CONSTRAINTS.age.min || numeric > TEMOIGNAGE_CONSTRAINTS.age.max) {
    return [`L\'âge doit être compris entre ${TEMOIGNAGE_CONSTRAINTS.age.min} et ${TEMOIGNAGE_CONSTRAINTS.age.max} ans.`];
  }
  return [];
}

function validateScamType(v: unknown): string[] {
  if (isAllowedScamType(v)) return [];
  return [`Le type d\'arnaque doit être l\'une des valeurs suivantes : ${ALLOWED_SCAM_TYPES.join(', ')}.`];
}

function validateIncidentDate(v: unknown): string[] {
  if (typeof v !== 'string') return ['La date de l\'incident doit être une chaîne de caractères.'];
  const trimmed = v.trim();
  if (!isValidISODate(trimmed)) return ['La date doit être au format AAAA-MM-JJ.'];

  const date = new Date(trimmed);
  const now = new Date();
  const minDate = new Date('2000-01-01');
  if (date < minDate) return ['La date doit être postérieure au 1er janvier 2000.'];
  if (date > now) return ['La date ne peut pas être dans le futur.'];
  return [];
}

function validateContent(v: unknown): string[] {
  if (typeof v !== 'string') return ['Le témoignage doit être une chaîne de caractères.'];
  const content = sanitizeString(v);
  const errs: string[] = [];
  if (content.length < TEMOIGNAGE_CONSTRAINTS.content.min) {
    errs.push(`Le témoignage doit contenir au moins ${TEMOIGNAGE_CONSTRAINTS.content.min} caractères.`);
  }
  if (content.length > TEMOIGNAGE_CONSTRAINTS.content.max) {
    errs.push(`Le témoignage ne peut pas dépasser ${TEMOIGNAGE_CONSTRAINTS.content.max} caractères.`);
  }
  return errs;
}

// ─── Shape guard ──────────────────────────────────────────────────────────────

export function isRawTemoignageInput(value: unknown): value is RawTemoignageInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  return ['prenom', 'age', 'scamType', 'incidentDate', 'content'].every((k) => k in obj);
}

// ─── Main validator ─────────────────────────────────────────────────────────────

export function validateTemoignageInput(raw: RawTemoignageInput): TemoignageValidationResult {
  const fieldErrors: TemoignageFieldErrors = {
    prenom:       validatePrenom(raw.prenom),
    age:          validateAge(raw.age),
    scamType:     validateScamType(raw.scamType),
    incidentDate: validateIncidentDate(raw.incidentDate),
    content:      validateContent(raw.content),
  };

  const hasErrors = Object.values(fieldErrors).some((errs) => errs && errs.length > 0);
  if (hasErrors) return { ok: false, fieldErrors };

  return {
    ok: true,
    data: {
      prenom:       sanitizeString(raw.prenom as string),
      age:          typeof raw.age === 'number' ? raw.age : Number.parseInt((raw.age as string).trim(), 10),
      scamType:     raw.scamType as AllowedScamType,
      incidentDate: (raw.incidentDate as string).trim(),
      content:      sanitizeString(raw.content as string),
    },
  };
}
