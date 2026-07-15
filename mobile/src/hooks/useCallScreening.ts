import { useEffect, useState } from 'react';
import { CallScreening } from 'expo-modules-core';

export interface CallScreeningSettings {
  enabled: boolean;
  blockArcep: boolean;
  blockBlacklist: boolean;
}

export interface BlockedCall {
  number: string;
  timestamp: number;
  reason: 'arcep_prefix' | 'blacklist';
}

export function useCallScreening() {
  const [hasRole, setHasRole] = useState(false);
  const [settings, setSettings] = useState<CallScreeningSettings>({
    enabled: false,
    blockArcep: true,
    blockBlacklist: true,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadState = async () => {
    try {
      const role = await CallScreening.hasScreeningRole();
      const s = await CallScreening.getSettings();
      setHasRole(role);
      setSettings(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load call screening state');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const requestRole = async () => {
    try {
      const result = await CallScreening.requestScreeningRole();
      if (result === 'PENDING') {
        // L'utilisateur est dans le flow système — recharger après retour
        setTimeout(loadState, 2000);
      }
    } catch (err) {
      throw err;
    }
  };

  const updateSettings = async (newSettings: Partial<CallScreeningSettings>) => {
    const merged = { ...settings, ...newSettings };
    await CallScreening.setSettings(merged);
    setSettings(merged);
  };

  const getBlockedCalls = async (): Promise<BlockedCall[]> => {
    return CallScreening.getBlockedCallLog();
  };

  const clearBlockedCalls = async () => {
    await CallScreening.clearBlockedCallLog();
  };

  const addToWhitelist = async (number: string) => {
    await CallScreening.addToWhitelist(number);
  };

  const removeFromWhitelist = async (number: string) => {
    await CallScreening.removeFromWhitelist(number);
  };

  const getWhitelist = async (): Promise<string[]> => {
    return CallScreening.getWhitelist();
  };

  const setBlacklist = async (numbers: string[]) => {
    await CallScreening.setBlacklist(numbers);
  };

  return {
    hasRole,
    settings,
    loading,
    error,
    requestRole,
    updateSettings,
    getBlockedCalls,
    clearBlockedCalls,
    addToWhitelist,
    removeFromWhitelist,
    getWhitelist,
    setBlacklist,
    refresh: loadState,
  };
}
