import type { AnalyzableType } from './types';

// Hygiène légère côté client uniquement : trim + longueur + caractères de
// contrôle. La désobfuscation anti-évasion (entités HTML, homoglyphes, NFKC…)
// reste entièrement côté serveur (lib/analyzer/sanitize.ts) — on ne duplique
// jamais la logique de détection dans l'app (plan_mobile.md, en-tête).

const MAX_LENGTHS: Readonly<Record<AnalyzableType, number>> = {
  url: 2_048,
  email: 320,
  phone: 30,
  message: 10_000,
  text: 10_000,
};

const CONTROL_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

export class SanitizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SanitizationError';
  }
}

export function sanitize(raw: string, type: AnalyzableType): string {
  const trimmed = raw.trim().replace(CONTROL_CHARS, '');

  if (trimmed.length === 0) {
    throw new SanitizationError('Le champ est vide.');
  }

  const maxLength = MAX_LENGTHS[type];
  if (trimmed.length > maxLength) {
    throw new SanitizationError(`Texte trop long (max ${maxLength} caractères).`);
  }

  return trimmed;
}
