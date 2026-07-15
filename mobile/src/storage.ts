/**
 * Persistance locale (AsyncStorage) :
 *  - device id (identité anti-abus pour le rate limiting serveur)
 *  - réglages (URL de l'API)
 *  - historique local des analyses (reste sur l'appareil, jamais uploadé)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LocalHistoryEntry } from './types';

const KEYS = {
  deviceId:    'antipepins.deviceId',
  apiUrl:      'antipepins.apiUrl',
  history:     'antipepins.history',
  pushEnabled: 'antipepins.pushEnabled',
} as const;

export const DEFAULT_API_URL = 'https://anti-pepins.biscuits-ia.com';

const MAX_HISTORY = 100;

/**
 * UUID v4 basé sur Math.random : identité de rate limiting uniquement,
 * aucun usage cryptographique — pas besoin d'expo-crypto pour ça.
 */
function generateUuidV4(): string {
  const hex = '0123456789abcdef';
  let uuid = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) uuid += '-';
    else if (i === 14) uuid += '4';
    else if (i === 19) uuid += hex[(Math.floor(Math.random() * 4) + 8)];
    else uuid += hex[Math.floor(Math.random() * 16)];
  }
  return uuid;
}

export async function getDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(KEYS.deviceId);
  if (existing) return existing;
  const fresh = generateUuidV4();
  await AsyncStorage.setItem(KEYS.deviceId, fresh);
  return fresh;
}

export async function getApiUrl(): Promise<string> {
  return (await AsyncStorage.getItem(KEYS.apiUrl)) ?? DEFAULT_API_URL;
}

export async function setApiUrl(url: string): Promise<void> {
  const trimmed = url.trim().replace(/\/+$/, '');
  await AsyncStorage.setItem(KEYS.apiUrl, trimmed.length > 0 ? trimmed : DEFAULT_API_URL);
}

export async function getPushEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEYS.pushEnabled)) === 'true';
}

export async function setPushEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.pushEnabled, enabled ? 'true' : 'false');
}

export async function getLocalHistory(): Promise<LocalHistoryEntry[]> {
  const raw = await AsyncStorage.getItem(KEYS.history);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export async function addLocalHistoryEntry(entry: LocalHistoryEntry): Promise<void> {
  const history = await getLocalHistory();
  const updated = [entry, ...history].slice(0, MAX_HISTORY);
  await AsyncStorage.setItem(KEYS.history, JSON.stringify(updated));
}

export async function markLocalEntryReported(analysisId: string): Promise<void> {
  const history = await getLocalHistory();
  const updated = history.map((entry) =>
    entry.analysisId === analysisId ? { ...entry, reported: true } : entry,
  );
  await AsyncStorage.setItem(KEYS.history, JSON.stringify(updated));
}

export async function clearLocalHistory(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.history);
}
