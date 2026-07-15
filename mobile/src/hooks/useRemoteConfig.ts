/**
 * Hook de configuration distante.
 *
 * Récupère `/api/mobile/v1/config` au lancement, la met en cache, et expose
 * `updateRequired` si la version installée est inférieure à `minAppVersion`.
 */

import { useEffect, useState } from 'react';
import Constants from 'expo-constants';
import { getRemoteConfig, type RemoteConfig } from '../api';

function compareVersions(a: string, b: string): number {
  const partsA = a.split('.').map(Number);
  const partsB = b.split('.').map(Number);
  for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
    const left = partsA[i] ?? 0;
    const right = partsB[i] ?? 0;
    if (left < right) return -1;
    if (left > right) return 1;
  }
  return 0;
}

export function useRemoteConfig() {
  const [config, setConfig] = useState<RemoteConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentVersion = Constants.expoConfig?.version ?? '0.0.0';
  const updateRequired =
    config !== null && compareVersions(currentVersion, config.minAppVersion) < 0;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const remote = await getRemoteConfig();
        if (!cancelled) setConfig(remote);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Erreur de configuration distante');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { config, loading, error, updateRequired, currentVersion };
}
