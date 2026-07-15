/**
 * Synchronisation de la blacklist des numéros de téléphone pour le Call Screening Android.
 *
 * Récupère la liste depuis l'API `/api/mobile/v1/blacklist/phones` avec support ETag,
 * puis met à jour le module natif CallScreening.
 *
 * En cas d'échec, le service continue avec la dernière liste synchronisée (échec silencieux).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { CallScreening } from 'expo-modules-core';
import { getApiUrl } from './storage';

const ETAG_KEY = 'call-blacklist-etag';
const LAST_SYNC_KEY = 'call-blacklist-last-sync';

/**
 * Synchronise la blacklist des numéros depuis l'API vers le module natif.
 *
 * @returns Promise résolue avec `{ synced: boolean, count: number }`
 * - `synced: true` si la sync a réussi (même si 304 = pas de changement)
 * - `count: 0` en cas d'échec ou 304, sinon nombre de numéros synchronisés
 */
export async function syncCallBlacklist(): Promise<{ synced: boolean; count: number }> {
  try {
    const apiUrl = await getApiUrl();
    const etag = await AsyncStorage.getItem(ETAG_KEY);

    const headers: Record<string, string> = {};
    if (etag) {
      headers['If-None-Match'] = etag;
    }

    const response = await fetch(`${apiUrl}/api/mobile/v1/blacklist/phones`, {
      method: 'GET',
      headers,
    });

    if (response.status === 304) {
      // Pas de changement depuis la dernière sync
      return { synced: true, count: 0 };
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const numbers = (await response.json()) as string[];
    const newEtag = response.headers.get('etag');

    // Mettre à jour le module natif
    await CallScreening.setBlacklist(numbers);

    // Sauvegarder ETag et timestamp
    if (newEtag) {
      await AsyncStorage.setItem(ETAG_KEY, newEtag);
    }
    await AsyncStorage.setItem(LAST_SYNC_KEY, Date.now().toString());

    return { synced: true, count: numbers.length };
  } catch (error) {
    // Échec silencieux — le service continue avec la dernière liste
    console.error('Call blacklist sync failed:', error);
    return { synced: false, count: 0 };
  }
}

/**
 * Récupère le timestamp du dernier sync réussi (en ms depuis epoch).
 *
 * @returns Promise résolue avec le timestamp ou `null` si jamais synchronisé
 */
export async function getLastSyncTime(): Promise<number | null> {
  const value = await AsyncStorage.getItem(LAST_SYNC_KEY);
  if (!value) return null;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? null : parsed;
}
