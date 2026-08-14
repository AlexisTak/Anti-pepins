import type { AnalyzableType } from './types';

// Miroir de detectType() dans lib/analyzer/index.ts (repo web) — même heuristique côté
// client pour que le type envoyé corresponde à ce que le serveur aurait détecté lui-même.
// Sous-ensemble mobile : pas de siret/rna (hors périmètre app, plan_mobile.md section 1).

const URL_DETECT_RE = /^https?:\/\/\S+|^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/;
const EMAIL_DETECT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_SHAPE_RE = /^[+()\d\s.-]{4,25}$/;

function looksLikePhone(value: string): boolean {
  if (!PHONE_SHAPE_RE.test(value)) return false;
  const digitCount = value.replace(/\D/g, '').length;
  return digitCount >= 4 && digitCount <= 15;
}

export function detectType(value: string): AnalyzableType {
  const trimmed = value.trim();
  if (URL_DETECT_RE.test(trimmed)) return 'url';
  if (EMAIL_DETECT_RE.test(trimmed)) return 'email';
  if (looksLikePhone(trimmed)) return 'phone';
  if (trimmed.split(/\s+/).length > 3) return 'message';
  return 'text';
}
