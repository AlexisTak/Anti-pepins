import { renderHook, act } from '@testing-library/react-native';

// Mock du module natif - must be hoisted before imports
jest.mock('expo-modules-core', () => ({
  CallScreening: {
    hasScreeningRole: jest.fn(),
    getSettings: jest.fn(),
    requestScreeningRole: jest.fn(),
    setSettings: jest.fn(),
    getBlockedCallLog: jest.fn(),
    clearBlockedCallLog: jest.fn(),
    addToWhitelist: jest.fn(),
    removeFromWhitelist: jest.fn(),
    getWhitelist: jest.fn(),
    setBlacklist: jest.fn(),
  },
}));

import { useCallScreening } from '../useCallScreening';
import { CallScreening } from 'expo-modules-core';

describe('useCallScreening', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads state on mount', async () => {
    (CallScreening.hasScreeningRole as jest.Mock).mockResolvedValue(true);
    (CallScreening.getSettings as jest.Mock).mockResolvedValue({
      enabled: true,
      blockArcep: true,
      blockBlacklist: false,
    });

    const { result } = renderHook(() => useCallScreening());

    // Attendre la fin du loading
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.hasRole).toBe(true);
    expect(result.current.settings.enabled).toBe(true);
    expect(result.current.settings.blockBlacklist).toBe(false);
  });

  it('updates settings', async () => {
    (CallScreening.hasScreeningRole as jest.Mock).mockResolvedValue(false);
    (CallScreening.getSettings as jest.Mock).mockResolvedValue({
      enabled: false,
      blockArcep: true,
      blockBlacklist: true,
    });

    const { result } = renderHook(() => useCallScreening());

    await act(async () => {
      await result.current.updateSettings({ enabled: true });
    });

    expect(CallScreening.setSettings).toHaveBeenCalledWith({
      enabled: true,
      blockArcep: true,
      blockBlacklist: true,
    });
  });
});
