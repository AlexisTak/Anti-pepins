/**
 * @file analyzer.ts
 *
 * Moteur d'analyse open source pour le SDK Anti-Pépins.
 * Fonctionne entièrement côté client sans appel API.
 *
 * Ce module contient les règles regex et le scoring de base.
 * Pour l'analyse IA et la threat intelligence, utiliser l'API backend.
 */

import type {
  AnalyzableType,
  AnalysisResult,
  AnalyzeOptions,
  RegexResult,
  RegexTrigger,
  RiskLevel,
  ScamType,
} from './types';

// ─── Constantes de scoring ────────────────────────────────────────────────────

const SCORE_BLACKLIST = 100;
const SCORE_WHITELIST = 0;

// ─── Regex par type ───────────────────────────────────────────────────────────

const URL_REGEX = /^https?:\/\/[^\s]+$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+()?\d\s.-]{4,20}$/;
const SIRET_REGEX = /^\d{14}$/;
const SIREN_REGEX = /^\d{9}$/;

/**
 * Détecte le type d'une valeur.
 */
export function detectType(value: string): AnalyzableType {
  const trimmed = value.trim();

  if (URL_REGEX.test(trimmed)) return 'url';
  if (EMAIL_REGEX.test(trimmed)) return 'email';
  if (SIRET_REGEX.test(trimmed.replace(/\s/g, ''))) return 'text'; // SIRET vers backend
  if (PHONE_REGEX.test(trimmed) && trimmed.replace(/\D/g, '').length >= 4) return 'phone';
  if (trimmed.split(/\s+/).length > 3) return 'message';

  return 'text';
}

// ─── Règles de détection URL ──────────────────────────────────────────────────

interface URLFlags {
  hasIP: boolean;
  hasPunycode: boolean;
  hasSuspiciousTLD: boolean;
  hasTyposquatting: boolean;
  hasShortener: boolean;
  hasPort: boolean;
  hasLongSubdomain: boolean;
  brandMatch: string | null;
}

const SUSPICIOUS_TLDS = new Set([
  'tk', 'ml', 'ga', 'cf', 'gq', // Freenom
  'xyz', 'top', 'club', 'work', 'click', 'link', // Low-cost
  'racing', 'win', 'bid', 'download', // Gambling-ish
  'cc', 'pw', 'ws', // Privacy-focused
]);

const BRAND_KEYWORDS: Record<string, string[]> = {
  'laposte': ['laposte', 'colissimo', 'suivi-colis'],
  'amazon': ['amazon', 'amzn', 'prime-amazon'],
  'paypal': ['paypal', 'pp', 'paypal-secure'],
  'microsoft': ['microsoft', 'ms', 'windows', 'office365'],
  'apple': ['apple', 'icloud', 'apple-support'],
  'google': ['google', 'gmail', 'gmail-support'],
  'impots': ['impots', 'gov', 'taxe'],
  'caf': ['caf', 'allocations-familiales'],
};

function analyzeURLFlags(value: string): URLFlags {
  const url = value.toLowerCase();
  let host = '';

  try {
    host = new URL(value).hostname.toLowerCase();
  } catch {
    host = url.replace(/^https?:\/\//, '').split(/[/?#]/)[0] ?? '';
  }

  const hasIP = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
  const hasPunycode = host.startsWith('xn--');
  const tld = host.split('.').pop() ?? '';
  const hasSuspiciousTLD = SUSPICIOUS_TLDS.has(tld);

  // Typosquatting basique (caractères spéciaux dans le nom de domaine)
  const hasTyposquatting = /[0o9]/i.test(host.split('.')[0] ?? '') ||
    (host.includes('-') && (host.includes('secure') || host.includes('verify')));

  const hasShortener = ['bit.ly', 'tinyurl', 'goo.gl', 't.co', 'ow.ly'].some(s => host.includes(s));
  const hasPort = value.includes(':');
  const hasLongSubdomain = (host.match(/\./g) ?? []).length >= 2;

  // Brand matching
  let brandMatch: string | null = null;
  for (const [brand, keywords] of Object.entries(BRAND_KEYWORDS)) {
    if (keywords.some(kw => host.includes(kw))) {
      brandMatch = brand;
      break;
    }
  }

  return {
    hasIP,
    hasPunycode,
    hasSuspiciousTLD,
    hasTyposquatting,
    hasShortener,
    hasPort,
    hasLongSubdomain,
    brandMatch,
  };
}

export function analyzeURL(value: string): RegexResult {
  const triggers: RegexTrigger[] = [];
  const flags = analyzeURLFlags(value);
  let score = 10; // Score de base pour toute URL

  if (flags.hasIP) {
    score += 30;
    triggers.push({
      type: 'ip-address',
      pattern: 'ip-in-url',
      match: value.slice(0, 50),
      severity: 'high',
      description: "L'URL utilise une adresse IP au lieu d'un nom de domaine",
    });
  }

  if (flags.hasPunycode) {
    score += 25;
    triggers.push({
      type: 'punycode',
      pattern: 'internationalized-domain',
      match: value.slice(0, 50),
      severity: 'high',
      description: "Domaine internationalisé (risque d'homoglyphe)",
    });
  }

  if (flags.hasSuspiciousTLD) {
    score += 15;
    triggers.push({
      type: 'suspicious-tld',
      pattern: 'low-reputation-tld',
      match: value.slice(0, 50),
      severity: 'medium',
      description: 'Extension de domaine à risque',
    });
  }

  if (flags.hasTyposquatting) {
    score += 35;
    triggers.push({
      type: 'typosquatting',
      pattern: 'brand-impersonation',
      match: value.slice(0, 50),
      severity: 'critical',
      description: "Nom de domaine suspect (usurpation de marque probable)",
    });
  }

  if (flags.hasShortener) {
    score += 10;
    triggers.push({
      type: 'url-shortener',
      pattern: 'shortened-url',
      match: value.slice(0, 50),
      severity: 'low',
      description: 'URL raccourcie (la destination est masquée)',
    });
  }

  if (flags.hasPort) {
    score += 5;
    triggers.push({
      type: 'non-standard-port',
      pattern: 'port-in-url',
      match: value.slice(0, 50),
      severity: 'low',
      description: "Port non-standard spécifié dans l'URL",
    });
  }

  if (flags.hasLongSubdomain) {
    score += 10;
    triggers.push({
      type: 'deep-subdomain',
      pattern: 'multiple-subdomains',
      match: value.slice(0, 50),
      severity: 'medium',
      description: 'Multiples sous-domaines (technique de camouflage)',
    });
  }

  if (flags.brandMatch && flags.hasTyposquatting) {
    score += 20;
    triggers.push({
      type: 'brand-impersonation',
      pattern: 'typosquatting-brand',
      match: value.slice(0, 50),
      severity: 'critical',
      description: `Usurpation de la marque "${flags.brandMatch}" suspectée`,
    });
  }

  return {
    score: Math.min(100, score),
    triggers,
    details: { flags },
  };
}

// ─── Règles de détection Email ────────────────────────────────────────────────

interface EmailFlags {
  isDisposable: boolean;
  hasFreeProvider: boolean;
  hasSuspiciousDomain: boolean;
  brandMatch: string | null;
}

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com', 'guerrillamail.com', 'tempmail.com',
  '10minutemail.com', 'throwaway.email', 'yopmail.com',
]);

const FREE_PROVIDERS = new Set([
  'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com',
  'protonmail.com', 'mail.com',
]);

function analyzeEmailFlags(value: string): EmailFlags {
  const domain = value.split('@')[1]?.toLowerCase() ?? '';

  const isDisposable = DISPOSABLE_DOMAINS.has(domain);
  const hasFreeProvider = FREE_PROVIDERS.has(domain);
  const hasSuspiciousDomain = domain.length > 25 || /[0-9]{2,}/.test(domain);

  let brandMatch: string | null = null;
  for (const [brand, keywords] of Object.entries(BRAND_KEYWORDS)) {
    if (keywords.some(kw => value.toLowerCase().includes(kw))) {
      brandMatch = brand;
      break;
    }
  }

  return {
    isDisposable,
    hasFreeProvider,
    hasSuspiciousDomain,
    brandMatch,
  };
}

export function analyzeEmail(value: string): RegexResult {
  const triggers: RegexTrigger[] = [];
  const flags = analyzeEmailFlags(value);
  let score = 5;

  if (!EMAIL_REGEX.test(value)) {
    score += 20;
    triggers.push({
      type: 'invalid-format',
      pattern: 'email-format',
      match: value.slice(0, 50),
      severity: 'medium',
      description: "Format d'email invalide",
    });
  }

  if (flags.isDisposable) {
    score += 40;
    triggers.push({
      type: 'disposable-email',
      pattern: 'temporary-email',
      match: value.slice(0, 50),
      severity: 'high',
      description: 'Email jetable détecté',
    });
  }

  if (flags.hasSuspiciousDomain) {
    score += 15;
    triggers.push({
      type: 'suspicious-domain',
      pattern: 'email-domain',
      match: value.slice(0, 50),
      severity: 'medium',
      description: "Nom de domaine d'email suspect",
    });
  }

  if (flags.brandMatch && !flags.hasFreeProvider) {
    score += 25;
    triggers.push({
      type: 'brand-impersonation',
      pattern: 'email-brand',
      match: value.slice(0, 50),
      severity: 'high',
      description: `Email usurpant la marque "${flags.brandMatch}"`,
    });
  }

  return {
    score: Math.min(100, score),
    triggers,
    details: { flags },
  };
}

// ─── Règles de détection Téléphone ────────────────────────────────────────────

interface PhoneFlags {
  isPremium: boolean;
  isInternational: boolean;
  isEmergency: boolean;
  countryCode: string | null;
}

const PREMIUM_PREFIXES = ['089', '088', '087', '086', '082', '081'];
const EMERGENCY_NUMBERS = ['15', '17', '18', '112', '114', '115', '116117'];

function analyzePhoneFlags(value: string): PhoneFlags {
  const digits = value.replace(/\D/g, '');
  const cleanDigits = digits.replace(/^33/, '');

  const isPremium = PREMIUM_PREFIXES.some(p => cleanDigits.startsWith(p));
  const isInternational = value.startsWith('+') || digits.length > 10;
  const isEmergency = EMERGENCY_NUMBERS.some(n => digits === n || digits.startsWith(n));
  const countryCode = value.startsWith('+33') ? 'FR' : value.startsWith('+') ? 'UNKNOWN' : 'FR';

  return {
    isPremium,
    isInternational,
    isEmergency,
    countryCode,
  };
}

export function analyzePhone(value: string): RegexResult {
  const triggers: RegexTrigger[] = [];
  const flags = analyzePhoneFlags(value);
  let score = 5;

  if (!PHONE_REGEX.test(value)) {
    score += 10;
    triggers.push({
      type: 'invalid-format',
      pattern: 'phone-format',
      match: value.slice(0, 20),
      severity: 'low',
      description: 'Format de numéro invalide',
    });
  }

  if (flags.isPremium) {
    score += 50;
    triggers.push({
      type: 'premium-rate',
      pattern: 'surtaxed-number',
      match: value.slice(0, 20),
      severity: 'critical',
      description: 'Numéro surtaxé détecté',
    });
  }

  if (flags.isInternational && !value.startsWith('+33')) {
    score += 15;
    triggers.push({
      type: 'international',
      pattern: 'foreign-number',
      match: value.slice(0, 20),
      severity: 'medium',
      description: `Numéro international (${flags.countryCode})`,
    });
  }

  if (flags.isEmergency) {
    triggers.push({
      type: 'emergency',
      pattern: 'emergency-number',
      match: value.slice(0, 20),
      severity: 'low',
      description: "Numéro d'urgence (non analysé)",
    });
    return {
      score: 0,
      triggers,
      details: { flags, isEmergency: true },
    };
  }

  return {
    score: Math.min(100, score),
    triggers,
    details: { flags },
  };
}

// ─── Règles de détection Message ──────────────────────────────────────────────

interface MessageFlags {
  hasUrgency: boolean;
  hasMoney: boolean;
  hasThreat: boolean;
  hasLink: boolean;
  hasEmail: boolean;
  hasPhone: boolean;
  hasGrammarIssues: boolean;
  greetingGeneric: boolean;
}

const URGENCY_WORDS = ['urgent', 'vite', 'rapidement', 'immédiat', 'délai', 'expire', 'dernier', '24h', '48h'];
const MONEY_WORDS = ['argent', 'gain', 'gagner', 'prix', 'lot', 'cadeau', 'remboursement', 'frais', 'payer', 'carte', 'banque'];
const THREAT_WORDS = ['menace', 'poursuite', 'tribunal', 'avocat', 'police', 'gendarmerie', 'saisie', 'blocage', 'suspension'];
const GENERIC_GREETINGS = ['cher client', 'cher utilisateur', 'bonjour', 'madame', 'monsieur'];

function analyzeMessageFlags(value: string): MessageFlags {
  const lower = value.toLowerCase();

  const hasUrgency = URGENCY_WORDS.some(w => lower.includes(w));
  const hasMoney = MONEY_WORDS.some(w => lower.includes(w));
  const hasThreat = THREAT_WORDS.some(w => lower.includes(w));
  const hasLink = URL_REGEX.test(lower);
  const hasEmail = EMAIL_REGEX.test(lower);
  const hasPhone = PHONE_REGEX.test(lower) && lower.replace(/\D/g, '').length >= 4;
  const hasGrammarIssues = (lower.match(/[^a-zà-ÿ0-9\s.,!?;:'"-]/g) ?? []).length > value.length * 0.05;
  const greetingGeneric = GENERIC_GREETINGS.some(g => lower.startsWith(g));

  return {
    hasUrgency,
    hasMoney,
    hasThreat,
    hasLink,
    hasEmail,
    hasPhone,
    hasGrammarIssues,
    greetingGeneric,
  };
}

export function analyzeMessage(value: string, context?: string): RegexResult {
  const triggers: RegexTrigger[] = [];
  const fullText = context ? `${value}\n${context}` : value;
  const flags = analyzeMessageFlags(fullText);
  let score = 5;

  if (flags.hasUrgency) {
    score += 15;
    triggers.push({
      type: 'urgency',
      pattern: 'urgency-words',
      match: value.slice(0, 50),
      severity: 'medium',
      description: 'Sentiment d\'urgence détecté',
    });
  }

  if (flags.hasMoney) {
    score += 10;
    triggers.push({
      type: 'money',
      pattern: 'money-words',
      match: value.slice(0, 50),
      severity: 'low',
      description: 'Mention d\'argent ou de gain',
    });
  }

  if (flags.hasThreat) {
    score += 25;
    triggers.push({
      type: 'threat',
      pattern: 'threat-words',
      match: value.slice(0, 50),
      severity: 'high',
      description: 'Menaces ou intimidation détectées',
    });
  }

  if (flags.hasLink) {
    score += 10;
    triggers.push({
      type: 'embedded-link',
      pattern: 'url-in-message',
      match: value.slice(0, 50),
      severity: 'medium',
      description: 'Lien présent dans le message',
    });

    // Analyser le lien trouvé
    const urlMatch = fullText.match(/https?:\/\/[^\s]+/i);
    if (urlMatch) {
      const urlResult = analyzeURL(urlMatch[0]);
      score = Math.max(score, urlResult.score);
      triggers.push(...urlResult.triggers.map(t => ({
        ...t,
        type: `embedded-${t.type}`,
      })));
    }
  }

  if (flags.hasEmail) {
    score += 5;
    triggers.push({
      type: 'embedded-email',
      pattern: 'email-in-message',
      match: value.slice(0, 50),
      severity: 'low',
      description: 'Email présent dans le message',
    });
  }

  if (flags.hasGrammarIssues) {
    score += 10;
    triggers.push({
      type: 'grammar',
      pattern: 'poor-grammar',
      match: value.slice(0, 50),
      severity: 'low',
      description: 'Nombreuses erreurs orthographiques',
    });
  }

  if (flags.greetingGeneric) {
    score += 5;
    triggers.push({
      type: 'generic-greeting',
      pattern: 'impersonal-greeting',
      match: value.slice(0, 50),
      severity: 'low',
      description: 'Salutation générique (pas de personnalisation)',
    });
  }

  return {
    score: Math.min(100, score),
    triggers,
    details: { flags },
  };
}

// ─── Scoring final ────────────────────────────────────────────────────────────

export function scoreToRisk(score: number): RiskLevel {
  if (score <= 20) return 'safe';
  if (score <= 30) return 'low';
  if (score <= 50) return 'suspicious';
  if (score <= 70) return 'dangerous';
  return 'critical';
}

export function getRecommendations(score: number, scamTypes: ScamType[]): string[] {
  const recommendations: string[] = [];

  if (score >= 70) {
    recommendations.push(
      '🚨 SUPPRIMEZ IMMÉDIATEMENT ce message',
      '📵 BLOQUEZ l\'expéditeur',
      '🚫 NE CLIQUEZ SUR AUCUN LIEN',
      '🤐 NE FOURNISSEZ AUCUNE information personnelle',
      '📋 SIGNALEZ sur Pharos.gouv.fr',
    );
  } else if (score >= 50) {
    recommendations.push(
      '⚠️ Restez prudent',
      '🔍 Vérifiez l\'identité de l\'expéditeur',
      '📞 Contactez l\'organisme via ses coordonnées officielles',
    );
  } else if (score >= 30) {
    recommendations.push(
      'ℹ️ Soyez vigilant',
      '✅ Vérifiez les informations avant de répondre',
    );
  } else {
    recommendations.push(
      '✅ Contenu semble légitime',
      'ℹ️ Restez tout de même prudent',
    );
  }

  return recommendations;
}

// ─── Fonction d'analyse principale ────────────────────────────────────────────

/**
 * Analyse une valeur localement (sans appel API).
 * Utilise uniquement les règles regex et le scoring de base.
 */
export function analyzeLocal(
  value: string,
  options: AnalyzeOptions = {},
): AnalysisResult {
  const type = options.type ?? detectType(value);
  let regexResult: RegexResult;

  switch (type) {
    case 'url':
      regexResult = analyzeURL(value);
      break;
    case 'email':
      regexResult = analyzeEmail(value);
      break;
    case 'phone':
      regexResult = analyzePhone(value);
      break;
    case 'message':
    case 'text':
      regexResult = analyzeMessage(value, options.context);
      break;
    default:
      regexResult = analyzeMessage(value, options.context);
  }

  const score = regexResult.score;
  const risk = scoreToRisk(score);
  const scamTypes = inferScamTypes(regexResult, type);
  const actions = getRecommendations(score, scamTypes);

  const recommendation = score >= 70
    ? '🚨 DANGER — Ce contenu présente des signes évidents d\'arnaque.'
    : score >= 50
      ? '⚠️ SUSPECT — Plusieurs signaux d\'alerte détectés.'
      : score >= 30
        ? 'ℹ️ PRUDENCE — Quelques éléments méritent attention.'
        : '✅ SÛR — Aucun signal d\'alerte majeur détecté.';

  return {
    analysisId: `local_${Date.now().toString(36)}`,
    inputType: type,
    inputValue: value.slice(0, 200),
    score,
    risk,
    scamTypes,
    recommendation,
    actions,
    triggers: regexResult.triggers.map(t => `${t.type}: ${t.description ?? ''}`),
    regex: regexResult,
    ai: null,
    timestamp: new Date().toISOString(),
    cached: false,
  };
}

/**
 * Déduit les types d'arnaque à partir des triggers.
 */
function inferScamTypes(result: RegexResult, type: AnalyzableType): ScamType[] {
  const scamTypes = new Set<ScamType>();

  for (const trigger of result.triggers) {
    if (trigger.type.includes('phishing') || trigger.type.includes('typosquatting')) {
      scamTypes.add('phishing');
    }
    if (trigger.type.includes('premium')) {
      scamTypes.add('scam-call');
    }
    if (trigger.type.includes('brand')) {
      scamTypes.add('impersonation');
    }
    if (trigger.type.includes('threat')) {
      scamTypes.add('social-engineering');
    }
    if (trigger.type.includes('money') && type === 'email') {
      scamTypes.add('lottery');
    }
  }

  if (scamTypes.size === 0) {
    scamTypes.add('unknown');
  }

  return Array.from(scamTypes);
}
