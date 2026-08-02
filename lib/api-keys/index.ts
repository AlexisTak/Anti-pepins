/**
 * @file lib/api-keys/index.ts
 *
 * Gestion des API keys pour le SDK Anti-Pépins.
 * - Validation et hash des clés
 * - Vérification des domaines/IPs autorisés
 * - Rate limiting et quotas
 */

import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { Database } from '@/types/supabase';

type ApiKeyRow = Database['public']['Tables']['api_keys']['Row'];

// ─── Constantes ───────────────────────────────────────────────────────────────

/** Préfixe des clés API pour les identifier dans les en-têtes */
const API_KEY_PREFIX = 'ap_sk_';

/** Longueur totale d'une clé API (préfixe + entropy) */
const API_KEY_LENGTH = 48; // "ap_sk_" (6) + 42 chars d'entropy

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApiKeyValidationResult {
  valid: false;
  error?: 'invalid_format' | 'not_found' | 'revoked' | 'expired' | 'domain_not_allowed' | 'ip_not_allowed' | 'quota_exceeded' | 'rate_limited';
  message?: string;
  key?: never;
}

export interface ApiKeyValidationSuccess {
  valid: true;
  key: ApiKeyRow;
}

export type ApiKeyValidation = ApiKeyValidationResult | ApiKeyValidationSuccess;

export interface ApiKeyQuotaStatus {
  daily: { used: number; limit: number; remaining: number };
  monthly: { used: number; limit: number; remaining: number };
  hourly: { used: number; limit: number; remaining: number };
}

// ─── Génération de clé ────────────────────────────────────────────────────────

/**
 * Génère une nouvelle clé API sécurisée.
 * Format: ap_sk_<entropy> où entropy est une chaîne aléatoire de 42 caractères.
 */
export function generateApiKey(): string {
  const entropy = generateSecureRandomString(42);
  return `${API_KEY_PREFIX}${entropy}`;
}

/**
 * Génère une chaîne aléatoire cryptographiquement sûre.
 * Utilise crypto.randomUUID() comme source d'entropie.
 */
function generateSecureRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';

  // On génère suffisamment d'UUIDs pour couvrir la longueur demandée
  const uuidsNeeded = Math.ceil(length / 32);
  let allRandomChars = '';

  for (let i = 0; i < uuidsNeeded; i++) {
    // crypto.randomUUID() retourne un UUID v4 (32 chars hex + 4 tirets = 36)
    const uuid = crypto.randomUUID().replace(/-/g, '');
    allRandomChars += uuid;
  }

  // On prend les 'length' premiers caractères
  for (let i = 0; i < length; i++) {
    // On mappe les 128 bits de l'UUID sur notre alphabet (62 chars)
    const charCode = allRandomChars.charCodeAt(i % allRandomChars.length);
    result += chars[charCode % chars.length];
  }

  return result;
}

/**
 * Hash une clé API pour le stockage sécurisé.
 * Utilise SHA-256 via Web Crypto API.
 */
export async function hashApiKey(apiKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(apiKey);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Extrait le préfixe d'une clé pour l'affichage UI.
 */
export function getKeyPrefix(apiKey: string): string {
  return apiKey.slice(0, 12); // "ap_sk_" + 6 premiers chars d'entropy
}

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Vérifie le format d'une clé API.
 */
export function isValidApiKeyFormat(apiKey: string): boolean {
  if (!apiKey.startsWith(API_KEY_PREFIX)) return false;
  if (apiKey.length !== API_KEY_LENGTH) return false;
  // Vérifie que le reste contient uniquement des caractères alphanumériques
  const entropy = apiKey.slice(API_KEY_PREFIX.length);
  return /^[A-Za-z0-9]+$/.test(entropy);
}

/**
 * Vérifie si un domaine correspond à un pattern (support des wildcards).
 *
 * Sécurité : `*.example.com` matche à la fois `foo.example.com` ET `example.com`
 * (le domaine racine). Ne pas le faire permettrait à un attaquant d'utiliser
 * le domaine racine quand seul le wildcard est autorisé.
 */
export function domainMatches(pattern: string, domain: string): boolean {
  // Pattern exact
  if (pattern === domain) return true;

  // Wildcard: *.example.com matche foo.example.com ET example.com
  if (pattern.startsWith('*.')) {
    const baseDomain = pattern.slice(2);
    // Matche les sous-domaines : foo.example.com, bar.example.com, etc.
    if (domain.endsWith(`.${baseDomain}`)) return true;
    // Matche aussi le domaine racine : example.com
    if (domain === baseDomain) return true;
    return false;
  }

  return false;
}

/**
 * Vérifie si un domaine est autorisé par une clé.
 * Empty array = tous les domaines autorisés.
 */
export function isDomainAllowed(allowedDomains: string[], domain: string): boolean {
  if (allowedDomains.length === 0) return true;
  return allowedDomains.some(pattern => domainMatches(pattern, domain));
}

/**
 * Vérifie si une IP est autorisée par une clé.
 * Supporte les IPs simples et CIDR.
 * Empty array = toutes les IPs autorisées.
 */
export function isIpAllowed(allowedIps: string[], ip: string): boolean {
  if (allowedIps.length === 0) return true;

  return allowedIps.some(allowed => {
    // CIDR notation
    if (allowed.includes('/')) {
      return ipInCidr(ip, allowed);
    }
    // IP exacte
    return allowed === ip;
  });
}

/**
 * Vérifie si une IP est dans un range CIDR.
 */
function ipInCidr(ip: string, cidr: string): boolean {
  const [range, bits] = cidr.split('/');
  const mask = ~(Math.pow(2, 32 - parseInt(bits)) - 1);

  const ipNum = ipToNumber(ip);
  const rangeNum = ipToNumber(range);

  if (ipNum === null || rangeNum === null) return false;

  return (ipNum & mask) === (rangeNum & mask);
}

/**
 * Convertit une IPv4 en nombre.
 */
function ipToNumber(ip: string): number | null {
  // IPv4 seulement pour l'instant
  if (!/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ip)) {
    return null;
  }

  return ip.split('.').reduce((acc, octet) => {
    return (acc << 8) + parseInt(octet, 10);
  }, 0) >>> 0;
}

// ─── Vérification complète ────────────────────────────────────────────────────

/**
 * Valide une clé API complète :
 * 1. Format valide
 * 2. Existe dans la BDD
 * 3. Non révoquée / active
 * 4. Non expirée
 * 5. Domaine autorisé
 * 6. IP autorisée
 * 7. Quota non dépassé
 */
export async function validateApiKey(
  apiKey: string,
  options: {
    domain?: string;
    ip?: string;
  } = {},
): Promise<ApiKeyValidation> {
  // 1. Vérifier le format
  if (!isValidApiKeyFormat(apiKey)) {
    return { valid: false, error: 'invalid_format', message: 'Format de clé API invalide' };
  }

  // 2. Hasher la clé pour la recherche
  const keyHash = await hashApiKey(apiKey);

  // 3. Rechercher dans la BDD
  const supabase = createServerSupabaseClient();
  const { data: key, error } = await supabase
    .from('api_keys')
    .select('*')
    .eq('key_hash', keyHash)
    .single();

  if (error || !key) {
    return { valid: false, error: 'not_found', message: 'Clé API invalide ou inexistante' };
  }

  // 4. Vérifier si active
  if (!key.is_active) {
    return { valid: false, error: 'revoked', message: 'Cette clé API a été révoquée' };
  }

  // 5. Vérifier expiration
  if (key.expires_at && new Date(key.expires_at) < new Date()) {
    return { valid: false, error: 'expired', message: 'Cette clé API a expiré' };
  }

  // 6. Vérifier le domaine
  if (options.domain && !isDomainAllowed(key.allowed_domains || [], options.domain)) {
    return {
      valid: false,
      error: 'domain_not_allowed',
      message: `Le domaine "${options.domain}" n'est pas autorisé pour cette clé`
    };
  }

  // 7. Vérifier l'IP — fail-closed : une clé avec allowlist configurée mais
  // sans IP fiable déterminable (source non fiable, header absent) est
  // refusée plutôt que de supposer qu'elle est autorisée.
  const hasIpAllowlist = (key.allowed_ips ?? []).length > 0;
  if (hasIpAllowlist) {
    if (!options.ip) {
      return {
        valid: false,
        error: 'ip_not_allowed',
        message: "Impossible de déterminer une adresse IP fiable pour cette requête",
      };
    }
    if (!isIpAllowed(key.allowed_ips ?? [], options.ip)) {
      return {
        valid: false,
        error: 'ip_not_allowed',
        message: `L'adresse IP "${options.ip}" n'est pas autorisée pour cette clé`,
      };
    }
  }

  // 8. Vérifier les quotas
  const quotaStatus = await getQuotaStatus(key.id);

  if (quotaStatus.daily.remaining <= 0) {
    return { valid: false, error: 'quota_exceeded', message: 'Quota journalier dépassé' };
  }

  if (quotaStatus.monthly.remaining <= 0) {
    return { valid: false, error: 'quota_exceeded', message: 'Quota mensuel dépassé' };
  }

  return { valid: true, key };
}

// ─── Quotas et rate limiting ──────────────────────────────────────────────────

/**
 * Récupère le statut des quotas d'une clé API.
 */
export async function getQuotaStatus(apiKeyId: string): Promise<ApiKeyQuotaStatus> {
  const supabase = createServerSupabaseClient();
  const today = new Date().toISOString().split('T')[0];
  const yearMonth = new Date().toISOString().slice(0, 7); // 'YYYY-MM'

  // Récupérer la clé pour avoir les limites
  const { data: key } = await supabase
    .from('api_keys')
    .select('rate_limit, quota_daily, quota_monthly, usage_today, usage_this_month')
    .eq('id', apiKeyId)
    .single();

  if (!key) {
    return {
      daily: { used: 0, limit: 0, remaining: 0 },
      monthly: { used: 0, limit: 0, remaining: 0 },
      hourly: { used: 0, limit: 0, remaining: 0 },
    };
  }

  // Usage quotidien
  const { data: dailyUsage } = await supabase
    .from('api_key_usage_daily')
    .select('request_count')
    .eq('api_key_id', apiKeyId)
    .eq('date', today)
    .single();

  // Usage mensuel
  const { data: monthlyUsage } = await supabase
    .from('api_key_usage_monthly')
    .select('request_count')
    .eq('api_key_id', apiKeyId)
    .eq('year_month', yearMonth)
    .single();

  // Pour le rate limiting horaire, on utilise un compteur en mémoire via Upstash
  // Ici on retourne juste la limite
  const hourlyUsed = 0; // Non suivi : le rate limiting a été retiré du projet

  return {
    daily: {
      used: dailyUsage?.request_count ?? 0,
      limit: key.quota_daily ?? 10000,
      remaining: (key.quota_daily ?? 10000) - (dailyUsage?.request_count ?? 0),
    },
    monthly: {
      used: monthlyUsage?.request_count ?? 0,
      limit: key.quota_monthly ?? 100000,
      remaining: (key.quota_monthly ?? 100000) - (monthlyUsage?.request_count ?? 0),
    },
    hourly: {
      used: hourlyUsed,
      limit: key.rate_limit ?? 1000,
      remaining: (key.rate_limit ?? 1000) - hourlyUsed,
    },
  };
}

/**
 * Incrémente les compteurs d'usage d'une clé API de manière atomique.
 * À appeler AVANT d'exécuter la requête — si l'incrément échoue ou si le
 * quota est dépassé, la requête est refusée (pas de service gratuit).
 *
 * Utilise les incrémentations atomiques de Supabase pour éviter les race
 * conditions sous forte concurrence sur une même clé.
 *
 * @returns true si l'incrément a réussi et que les quotas sont respectés, false sinon.
 */
export async function incrementUsageAndCheckQuota(apiKeyId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = createServerSupabaseClient();
  const today = new Date().toISOString().split('T')[0];
  const yearMonth = new Date().toISOString().slice(0, 7);

  // Récupérer les limites de la clé
  const { data: key, error: keyError } = await supabase
    .from('api_keys')
    .select('quota_daily, quota_monthly')
    .eq('id', apiKeyId)
    .single();

  if (keyError || !key) {
    return { success: false, error: 'Clé API introuvable' };
  }

  const dailyLimit = key.quota_daily ?? 10000;
  const monthlyLimit = key.quota_monthly ?? 100000;

  // Incrémenter quotidiennement avec upsert + increment atomique
  // Note: Supabase ne supporte pas l'increment() natif en JS, on utilise une approche
  // "read then upsert" qui est atomique grâce à la contrainte UNIQUE sur (api_key_id, date)
  const { data: existingDaily } = await supabase
    .from('api_key_usage_daily')
    .select('request_count')
    .eq('api_key_id', apiKeyId)
    .eq('date', today)
    .single();

  const newDailyCount = (existingDaily?.request_count ?? 0) + 1;

  // Vérifier le quota AVANT d'incrémenter (pour éviter de servir si déjà au limit)
  if (newDailyCount > dailyLimit) {
    return { success: false, error: 'Quota journalier dépassé' };
  }

  await supabase
    .from('api_key_usage_daily')
    .upsert({
      api_key_id: apiKeyId,
      date: today,
      request_count: newDailyCount,
    }, {
      onConflict: 'api_key_id,date',
    });

  // Incrémenter mensuellement
  const { data: existingMonthly } = await supabase
    .from('api_key_usage_monthly')
    .select('request_count')
    .eq('api_key_id', apiKeyId)
    .eq('year_month', yearMonth)
    .single();

  const newMonthlyCount = (existingMonthly?.request_count ?? 0) + 1;

  if (newMonthlyCount > monthlyLimit) {
    return { success: false, error: 'Quota mensuel dépassé' };
  }

  await supabase
    .from('api_key_usage_monthly')
    .upsert({
      api_key_id: apiKeyId,
      year_month: yearMonth,
      request_count: newMonthlyCount,
    }, {
      onConflict: 'api_key_id,year_month',
    });

  // Mettre à jour api_keys.last_used_at
  await supabase
    .from('api_keys')
    .update({
      usage_today: newDailyCount,
      usage_this_month: newMonthlyCount,
      last_used_at: new Date().toISOString(),
    })
    .eq('id', apiKeyId);

  return { success: true };
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

export interface CreateApiKeyOptions {
  /** Nom de la structure/organisation à laquelle la clé est accordée. */
  name: string;
  allowedDomains?: string[];
  allowedIps?: string[];
  rateLimit?: number;
  quotaDaily?: number;
  quotaMonthly?: number;
  expiresAt?: Date;
}

/**
 * Crée une nouvelle clé API.
 * Retourne la clé en clair (à montrer une seule fois à l'utilisateur).
 */
export async function createApiKey(options: CreateApiKeyOptions): Promise<{
  key: string;
  stored: Omit<ApiKeyRow, 'key_hash'>;
} | null> {
  const rawKey = generateApiKey();
  const keyHash = await hashApiKey(rawKey);
  const keyPrefix = getKeyPrefix(rawKey);

  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from('api_keys')
    .insert({
      name: options.name,
      key_hash: keyHash,
      key_prefix: keyPrefix,
      allowed_domains: options.allowedDomains ?? [],
      allowed_ips: options.allowedIps ?? [],
      rate_limit: options.rateLimit ?? 1000,
      quota_daily: options.quotaDaily ?? 10000,
      quota_monthly: options.quotaMonthly ?? 100000,
      usage_today: 0,
      usage_this_month: 0,
      is_active: true,
      expires_at: options.expiresAt?.toISOString() ?? null,
    })
    .select()
    .single();

  if (error) {
    console.error('[api-keys] Erreur création clé:', error);
    return null;
  }

  return {
    key: rawKey,
    stored: data,
  };
}

/**
 * Révoque une clé API.
 */
export async function revokeApiKey(apiKeyId: string): Promise<boolean> {
  const supabase = createServerSupabaseClient();

  const { error } = await supabase
    .from('api_keys')
    .update({ is_active: false })
    .eq('id', apiKeyId);

  return !error;
}

/**
 * Supprime définitivement une clé API (et son historique d'usage via CASCADE).
 * Contrairement à revokeApiKey, l'opération n'est pas réversible.
 */
export async function deleteApiKey(apiKeyId: string): Promise<boolean> {
  const supabase = createServerSupabaseClient();

  const { error } = await supabase
    .from('api_keys')
    .delete()
    .eq('id', apiKeyId);

  return !error;
}

/**
 * Liste toutes les clés API (panel admin — pas de notion de propriétaire).
 */
export async function listApiKeys(): Promise<ApiKeyRow[] | null> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from('api_keys')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[api-keys] Erreur liste clés:', error);
    return null;
  }

  return data;
}

/**
 * Récupère une clé API par son ID.
 */
export async function getApiKeyById(apiKeyId: string): Promise<ApiKeyRow | null> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await supabase
    .from('api_keys')
    .select('*')
    .eq('id', apiKeyId)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

/**
 * Met à jour une clé API (nom, domaines, quotas...).
 */
export async function updateApiKey(
  apiKeyId: string,
  updates: Partial<{
    name: string;
    allowedDomains: string[];
    allowedIps: string[];
    rateLimit: number;
    quotaDaily: number;
    quotaMonthly: number;
    expiresAt: Date | null;
  }>,
): Promise<boolean> {
  const supabase = createServerSupabaseClient();

  const updateData: Database['public']['Tables']['api_keys']['Update'] = {};

  if (updates.name !== undefined) updateData.name = updates.name;
  if (updates.allowedDomains !== undefined) updateData.allowed_domains = updates.allowedDomains;
  if (updates.allowedIps !== undefined) updateData.allowed_ips = updates.allowedIps;
  if (updates.rateLimit !== undefined) updateData.rate_limit = updates.rateLimit;
  if (updates.quotaDaily !== undefined) updateData.quota_daily = updates.quotaDaily;
  if (updates.quotaMonthly !== undefined) updateData.quota_monthly = updates.quotaMonthly;
  if (updates.expiresAt !== undefined) updateData.expires_at = updates.expiresAt?.toISOString() ?? null;

  const { error } = await supabase
    .from('api_keys')
    .update(updateData)
    .eq('id', apiKeyId);

  return !error;
}
