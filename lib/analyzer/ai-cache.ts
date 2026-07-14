/**
 * @file ai-cache.ts
 * Cache des verdicts IA, partagé entre instances via Upstash Redis.
 *
 * POURQUOI PAS UNE `Map`
 * ──────────────────────
 * En serverless, chaque instance a sa propre mémoire et meurt au bout de
 * quelques minutes d'inactivité. Un cache en mémoire est donc vide à chaque
 * démarrage à froid, et n'est jamais partagé entre les instances qui tournent en
 * parallèle : en pratique il ne sert presque jamais, et chaque analyse repart en
 * appel Mistral facturé.
 *
 * POURQUOI 24 H ET NON 5 MINUTES
 * ──────────────────────────────
 * Une campagne d'arnaque circule pendant des semaines : le même SMS est soumis
 * par des dizaines de victimes différentes sur plusieurs jours. Un TTL de 5
 * minutes garantissait de payer un appel Mistral pour chacune d'elles.
 *
 * DÉGRADATION
 * ───────────
 * Sans Redis configuré (dev local), on retombe sur un cache mémoire. Toute
 * erreur Redis est absorbée : un cache indisponible doit ralentir le service,
 * jamais le casser.
 */

import { Redis } from "@upstash/redis";

import type { AIResult } from "./types";

const TTL_SECONDS = 24 * 60 * 60; // 24 h
const KEY_PREFIX = "ai:v2:"; // v2 : l'ancien hash tronqué à 500 chars est invalidé.

/** Cache mémoire de repli, utilisé quand Redis n'est pas configuré. */
const MEMORY_TTL_MS = 5 * 60 * 1_000;
const MEMORY_MAX_SIZE = 500;

interface MemoryEntry {
  readonly result: AIResult;
  readonly expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry>();

let _redis: Redis | null = null;
let _redisChecked = false;

function getRedis(): Redis | null {
  if (_redisChecked) return _redis;
  _redisChecked = true;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    console.warn("[ai-cache] Upstash non configuré — cache mémoire uniquement.");
    return null;
  }

  _redis = new Redis({ url, token });
  return _redis;
}

// ─── Cache mémoire ────────────────────────────────────────────────────────────

function getFromMemory(key: string): AIResult | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }

  // Réinsertion = l'entrée redevient la plus récente (éviction LRU).
  memoryCache.delete(key);
  memoryCache.set(key, entry);
  return entry.result;
}

function setInMemory(key: string, result: AIResult): void {
  if (memoryCache.size >= MEMORY_MAX_SIZE) {
    const oldest = memoryCache.keys().next().value;
    if (oldest !== undefined) memoryCache.delete(oldest);
  }
  memoryCache.set(key, { result, expiresAt: Date.now() + MEMORY_TTL_MS });
}

// ─── API publique ─────────────────────────────────────────────────────────────

export async function getCachedAIResult(key: string): Promise<AIResult | null> {
  const fromMemory = getFromMemory(key);
  if (fromMemory) return fromMemory;

  const redis = getRedis();
  if (!redis) return null;

  try {
    const cached = await redis.get<AIResult>(`${KEY_PREFIX}${key}`);
    if (!cached) return null;

    // On repeuple la mémoire locale : les requêtes suivantes de CETTE instance
    // évitent l'aller-retour réseau.
    setInMemory(key, cached);
    return cached;
  } catch (err) {
    console.error("[ai-cache] Lecture Redis impossible :", err);
    return null;
  }
}

export async function setCachedAIResult(key: string, result: AIResult): Promise<void> {
  setInMemory(key, result);

  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.set(`${KEY_PREFIX}${key}`, result, { ex: TTL_SECONDS });
  } catch (err) {
    console.error("[ai-cache] Écriture Redis impossible :", err);
  }
}

export function clearMemoryCache(): void {
  memoryCache.clear();
}

export function getMemoryCacheStats(): {
  size: number;
  maxSize: number;
  ttlMs: number;
  redisEnabled: boolean;
} {
  return {
    size: memoryCache.size,
    maxSize: MEMORY_MAX_SIZE,
    ttlMs: MEMORY_TTL_MS,
    redisEnabled: getRedis() !== null,
  };
}
