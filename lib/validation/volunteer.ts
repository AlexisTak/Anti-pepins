// lib/validation/volunteer.ts
export const VOLUNTEER_CONSTRAINTS = {
  firstName:   { min: 2,   max: 100  },
  lastName:    { min: 2,   max: 100  },
  email:       { min: 5,   max: 254  },
  phone:       { min: 8,   max: 20   },
  experience:  { min: 0,   max: 2000 },
  availability: { min: 1,   max: 50   },
  motivation:  { min: 20,  max: 5000 },
} as const;

export const ALLOWED_AVAILABILITIES = [
  '2-5',
  '5-10',
  '10+',
  'weekends',
  'evenings',
] as const;

export type AllowedAvailability = (typeof ALLOWED_AVAILABILITIES)[number];

export interface RawVolunteerInput {
  firstName: unknown;
  lastName: unknown;
  email: unknown;
  phone: unknown;
  experience: unknown;
  availability: unknown;
  motivation: unknown;
  agreeTerms: unknown;
}

export interface ValidatedVolunteerInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  experience: string;
  availability: AllowedAvailability;
  motivation: string;
  agreeTerms: boolean;
}

export type ValidationResult =
  | { ok: true;  data: ValidatedVolunteerInput }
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

function isValidPhone(phone: string): boolean {
  // Basic international phone number validation
  const cleanedPhone = phone.replaceAll(/\D/g, '');
  return cleanedPhone.length >= 8 && cleanedPhone.length <= 15;
}

// ─── Type Guards ──────────────────────────────────────────────────────────────

export function isRawVolunteerInput(value: unknown): value is RawVolunteerInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.firstName === 'string' &&
    typeof v.lastName === 'string' &&
    typeof v.email === 'string' &&
    typeof v.phone === 'string' &&
    (typeof v.experience === 'string' || v.experience === undefined) &&
    typeof v.availability === 'string' &&
    typeof v.motivation === 'string' &&
    typeof v.agreeTerms === 'boolean'
  );
}

// ─── Validation ───────────────────────────────────────────────────────────────

export function validateVolunteerInput(input: RawVolunteerInput): ValidationResult {
  const errors: string[] = [];

  // Type check
  if (!isRawVolunteerInput(input)) {
    return { ok: false, errors: ['Données invalides.'] };
  }

  // Cast to known types after validation
  const typedInput = input as {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    experience: string | undefined;
    availability: string;
    motivation: string;
    agreeTerms: boolean;
  };

  // Validate firstName
  if (
    typedInput.firstName.length < VOLUNTEER_CONSTRAINTS.firstName.min ||
    typedInput.firstName.length > VOLUNTEER_CONSTRAINTS.firstName.max
  ) {
    errors.push(
      `Le prénom doit contenir entre ${VOLUNTEER_CONSTRAINTS.firstName.min} et ${VOLUNTEER_CONSTRAINTS.firstName.max} caractères.`
    );
  }

  // Validate lastName
  if (
    typedInput.lastName.length < VOLUNTEER_CONSTRAINTS.lastName.min ||
    typedInput.lastName.length > VOLUNTEER_CONSTRAINTS.lastName.max
  ) {
    errors.push(
      `Le nom doit contenir entre ${VOLUNTEER_CONSTRAINTS.lastName.min} et ${VOLUNTEER_CONSTRAINTS.lastName.max} caractères.`
    );
  }

  // Validate email
  if (
    typedInput.email.length < VOLUNTEER_CONSTRAINTS.email.min ||
    typedInput.email.length > VOLUNTEER_CONSTRAINTS.email.max ||
    !isValidEmail(typedInput.email)
  ) {
    errors.push('L\'adresse email est invalide.');
  }

  // Validate phone
  if (
    typedInput.phone.length < VOLUNTEER_CONSTRAINTS.phone.min ||
    typedInput.phone.length > VOLUNTEER_CONSTRAINTS.phone.max ||
    !isValidPhone(typedInput.phone)
  ) {
    errors.push('Le numéro de téléphone est invalide.');
  }

  // Validate experience (optional)
  if (
    typedInput.experience &&
    typedInput.experience.length > VOLUNTEER_CONSTRAINTS.experience.max
  ) {
    errors.push(
      `L'expérience ne doit pas dépasser ${VOLUNTEER_CONSTRAINTS.experience.max} caractères.`
    );
  }

  // Validate availability
  if (!ALLOWED_AVAILABILITIES.includes(typedInput.availability as AllowedAvailability)) {
    errors.push('La disponibilité sélectionnée est invalide.');
  }

  // Validate motivation
  if (
    typedInput.motivation.length < VOLUNTEER_CONSTRAINTS.motivation.min ||
    typedInput.motivation.length > VOLUNTEER_CONSTRAINTS.motivation.max
  ) {
    errors.push(
      `La motivation doit contenir entre ${VOLUNTEER_CONSTRAINTS.motivation.min} et ${VOLUNTEER_CONSTRAINTS.motivation.max} caractères.`
    );
  }

  // Validate terms agreement
  if (!typedInput.agreeTerms) {
    errors.push('Vous devez accepter les conditions générales.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      firstName: sanitizeString(typedInput.firstName),
      lastName: sanitizeString(typedInput.lastName),
      email: typedInput.email.toLowerCase().trim(),
      phone: typedInput.phone.trim(),
      experience: sanitizeString(typedInput.experience || ''),
      availability: typedInput.availability as AllowedAvailability,
      motivation: sanitizeString(typedInput.motivation),
      agreeTerms: typedInput.agreeTerms,
    },
  };
}
