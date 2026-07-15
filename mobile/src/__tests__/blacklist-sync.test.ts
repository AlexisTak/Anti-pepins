/**
 * Tests unitaires pour la synchronisation de la blacklist Call Screening.
 */

import { syncCallBlacklist, getLastSyncTime } from '../blacklist-sync';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CallScreening } from 'expo-modules-core';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => {
  const items = new Map<string, string>();
  return {
    getItem: jest.fn(async (key: string) => items.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      items.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      items.delete(key);
    }),
    clear: jest.fn(async () => {
      items.clear();
    }),
  };
});

// Mock expo-modules-core
jest.mock('expo-modules-core', () => ({
  CallScreening: {
    setBlacklist: jest.fn(),
  },
}));

// Mock fetch global
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock getApiUrl en mockant ./storage
jest.mock('../storage', () => ({
  getApiUrl: jest.fn(() => Promise.resolve('https://api.example.com')),
  getDeviceId: jest.fn(() => Promise.resolve('test-device-id')),
}));

describe('syncCallBlacklist', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('syncs new blacklist when no ETag exists', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ['+33162000000', '+33163000000'],
      headers: {
        get: jest.fn().mockReturnValue('"v1"'),
      },
    });

    const result = await syncCallBlacklist();

    expect(CallScreening.setBlacklist).toHaveBeenCalledWith(['+33162000000', '+33163000000']);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('call-blacklist-etag', '"v1"');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      'call-blacklist-last-sync',
      expect.any(String),
    );
    expect(result.synced).toBe(true);
    expect(result.count).toBe(2);
  });

  it('sends If-None-Match header when ETag exists', async () => {
    (AsyncStorage.getItem as jest.Mock).mockImplementation((key: string) =>
      key === 'call-blacklist-etag' ? Promise.resolve('"v1"') : Promise.resolve(null),
    );
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ['+33162000000'],
      headers: {
        get: jest.fn().mockReturnValue('"v2"'),
      },
    });

    await syncCallBlacklist();

    expect(mockFetch).toHaveBeenCalledWith(
      'https://api.example.com/api/mobile/v1/blacklist/phones',
      expect.objectContaining({
        headers: expect.objectContaining({
          'If-None-Match': '"v1"',
        }),
      }),
    );
  });

  it('skips sync on 304 Not Modified', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('"v1"');
    mockFetch.mockResolvedValue({
      status: 304,
      ok: false,
    });

    const result = await syncCallBlacklist();

    expect(CallScreening.setBlacklist).not.toHaveBeenCalled();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(result.synced).toBe(true);
    expect(result.count).toBe(0);
  });

  it('fails silently on network error', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    const result = await syncCallBlacklist();

    expect(CallScreening.setBlacklist).not.toHaveBeenCalled();
    expect(result.synced).toBe(false);
    expect(result.count).toBe(0);
  });

  it('fails silently on HTTP error', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Internal Server Error' }),
    });

    const result = await syncCallBlacklist();

    expect(CallScreening.setBlacklist).not.toHaveBeenCalled();
    expect(result.synced).toBe(false);
    expect(result.count).toBe(0);
  });

  it('handles response without ETag header', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ['+33162000000'],
      headers: {
        get: jest.fn().mockReturnValue(null),
      },
    });

    const result = await syncCallBlacklist();

    expect(CallScreening.setBlacklist).toHaveBeenCalledWith(['+33162000000']);
    expect(result.synced).toBe(true);
    expect(result.count).toBe(1);
  });
});

describe('getLastSyncTime', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns null when no sync has occurred', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);

    const result = await getLastSyncTime();

    expect(result).toBe(null);
  });

  it('returns the timestamp of the last sync', async () => {
    const timestamp = Date.now();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(timestamp.toString());

    const result = await getLastSyncTime();

    expect(result).toBe(timestamp);
  });

  it('returns null on invalid timestamp', async () => {
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue('invalid');

    const result = await getLastSyncTime();

    expect(result).toBeNaN();
  });
});
