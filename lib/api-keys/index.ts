import 'server-only';

import { z } from 'zod';

const API_KEY_PREFIX = 'ap_sk_';
const API_KEY_LENGTH = 48;
const MAX_CONFIG_LENGTH = 300_000;

export interface ApiKeyValidationResult {
  valid: false;
  error?: 'invalid_format' | 'not_found' | 'revoked' | 'expired' | 'domain_not_allowed' | 'ip_not_allowed' | 'quota_exceeded' | 'rate_limited';
  message?: string;
  key?: never;
}

export type ApiKeyValidation = ApiKeyValidationResult | { valid: true; key: { id: string } };

export function isValidApiKeyFormat(apiKey: string): boolean {
  return apiKey.startsWith(API_KEY_PREFIX) && apiKey.length === API_KEY_LENGTH
    && /^[A-Za-z0-9]{42}$/.test(apiKey.slice(API_KEY_PREFIX.length));
}

/** The operator stores a digest of a high-entropy key, never the cleartext key. */
export async function hashApiKey(apiKey: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(apiKey));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function normalizedDomain(domain: string): string {
  return domain.toLowerCase().replace(/\.$/, '');
}

function isDomainPattern(value: string): boolean {
  const domain = value.startsWith('*.') ? value.slice(2) : value;
  return domain.length <= 253 && domain.split('.').every((label) =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

export function domainMatches(pattern: string, domain: string): boolean {
  const normalized = normalizedDomain(domain);
  const scope = normalizedDomain(pattern);
  return scope.startsWith('*.')
    ? normalized === scope.slice(2) || normalized.endsWith('.' + scope.slice(2))
    : normalized === scope;
}

function ipv4(value: string): number | undefined {
  const octets = value.split('.');
  if (octets.length !== 4 || octets.some((octet) => !/^(?:0|[1-9][0-9]{0,2})$/.test(octet) || Number(octet) > 255)) {
    return undefined;
  }
  return octets.reduce((address, part) => (address << 8) | Number(part), 0) >>> 0;
}

function canonicalIp(value: string): string | undefined {
  if (ipv4(value) !== undefined) return value;
  if (!value.includes(':') || !/^[0-9a-f:.]+$/i.test(value)) return undefined;
  try {
    return new URL('http://[' + value + ']/').hostname;
  } catch {
    return undefined;
  }
}

function ipv4Cidr(value: string): readonly [number, number] | undefined {
  const [base, prefix, ...remaining] = value.split('/');
  if (remaining.length || !prefix || !/^(?:0|[1-9][0-9]?)$/.test(prefix) || Number(prefix) > 32) return undefined;
  const address = ipv4(base);
  if (address === undefined) return undefined;
  return [address, Number(prefix)];
}

function ipMatches(pattern: string, ip: string): boolean {
  if (!pattern.includes('/')) return canonicalIp(pattern) === canonicalIp(ip);
  const range = ipv4Cidr(pattern);
  const address = ipv4(ip);
  if (!range || address === undefined) return false;
  const [base, bits] = range;
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (address & mask) === (base & mask);
}

const limit = z.number().int().positive().max(1_000_000_000);
const keyList = z.array(z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
  keyHash: z.string().regex(/^[0-9a-f]{64}$/),
  allowedDomains: z.array(z.string().refine(isDomainPattern)).max(100),
  allowedIps: z.array(z.string().refine((ip) => ip.includes('/') ? !!ipv4Cidr(ip) : !!canonicalIp(ip))).max(100),
  quotaDaily: limit,
  quotaMonthly: limit,
  rateLimit: limit,
  expiresAt: z.iso.datetime({ offset: true }).optional(),
})).min(1).max(200);
type ConfigKey = z.infer<typeof keyList>[number];

interface KeyConfig {
  byHash: Map<string, ConfigKey>;
  byId: Map<string, ConfigKey>;
}

let rememberedSource: string | undefined;
let rememberedConfig: KeyConfig | undefined;

interface Bucket { stamp: string; count: number }
interface Usage { hourly: Bucket; daily: Bucket; monthly: Bucket }
const usageById = new Map<string, Usage>();

function getConfig(): KeyConfig | undefined {
  const source = process.env.SDK_GATEWAY_LIMITS_CONFIRMED === 'true'
    ? process.env.SDK_API_KEYS_JSON : undefined;
  if (rememberedSource === source) return rememberedConfig;
  rememberedSource = source;
  rememberedConfig = undefined;
  if (!source || source.length > MAX_CONFIG_LENGTH) {
    usageById.clear();
    return undefined;
  }
  try {
    const keys = keyList.safeParse(JSON.parse(source));
    if (!keys.success) return undefined;
    const byHash = new Map<string, ConfigKey>();
    const byId = new Map<string, ConfigKey>();
    for (const key of keys.data) {
      if (byHash.has(key.keyHash) || byId.has(key.id)) return undefined;
      byHash.set(key.keyHash, key);
      byId.set(key.id, key);
    }
    for (const id of usageById.keys()) if (!byId.has(id)) usageById.delete(id);
    return rememberedConfig = { byHash, byId };
  } catch {
    return undefined;
  }
}

export function isSdkAnalysisEnabled(): boolean {
  return getConfig() !== undefined;
}

function isExpired(key: ConfigKey, now: number): boolean {
  return !!key.expiresAt && Date.parse(key.expiresAt) <= now;
}

export async function validateApiKey(
  apiKey: string,
  options: { domain?: string; ip?: string } = {},
): Promise<ApiKeyValidation> {
  if (!isValidApiKeyFormat(apiKey)) return { valid: false, error: 'invalid_format' };
  const config = getConfig();
  if (!config) return { valid: false, error: 'not_found' };
  const key = config.byHash.get(await hashApiKey(apiKey));
  if (!key) return { valid: false, error: 'not_found' };
  if (isExpired(key, Date.now())) return { valid: false, error: 'expired', message: 'Cette clé API a expiré.' };
  const domain = options.domain ? normalizedDomain(options.domain) : undefined;
  if (key.allowedDomains.length > 0 && (!domain || domain.includes('*') || !isDomainPattern(domain)
    || !key.allowedDomains.some((pattern) => domainMatches(pattern, domain)))) {
    return { valid: false, error: 'domain_not_allowed', message: 'Domaine non autorisé pour cette clé.' };
  }
  const ip = options.ip;
  if (key.allowedIps.length > 0 && (!ip || !canonicalIp(ip)
    || !key.allowedIps.some((pattern) => ipMatches(pattern, ip)))) {
    return { valid: false, error: 'ip_not_allowed', message: 'Adresse IP non autorisée pour cette clé.' };
  }
  return { valid: true, key: { id: key.id } };
}

function bucket(previous: Bucket | undefined, stamp: string): Bucket {
  return previous?.stamp === stamp ? previous : { stamp, count: 0 };
}

/** Local, event-loop-atomic quotas. The external gateway owns the global limit. */
export async function incrementUsageAndCheckQuota(apiKeyId: string): Promise<{ success: boolean; error?: string }> {
  const key = getConfig()?.byId.get(apiKeyId);
  const now = new Date();
  if (!key || isExpired(key, now.getTime())) return { success: false, error: 'Clé API indisponible.' };

  const usage = usageById.get(apiKeyId);
  const utc = now.toISOString();
  const hourly = bucket(usage?.hourly, utc.slice(0, 13));
  const daily = bucket(usage?.daily, utc.slice(0, 10));
  const monthly = bucket(usage?.monthly, utc.slice(0, 7));

  if (monthly.count >= key.quotaMonthly) return { success: false, error: 'Quota mensuel dépassé.' };
  if (daily.count >= key.quotaDaily) return { success: false, error: 'Quota journalier dépassé.' };
  if (hourly.count >= key.rateLimit) return { success: false, error: 'Quota horaire dépassé.' };

  hourly.count++;
  daily.count++;
  monthly.count++;
  usageById.set(apiKeyId, { hourly, daily, monthly });
  return { success: true };
}
