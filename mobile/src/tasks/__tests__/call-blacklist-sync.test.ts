/**
 * Tests unitaires pour la tâche background de synchronisation de la blacklist.
 */

import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { syncCallBlacklist } from '../../blacklist-sync';

// Mock expo-background-task
jest.mock('expo-background-task', () => ({
  BackgroundTaskResult: {
    Success: 0,
    Failed: 1,
  },
  registerTaskAsync: jest.fn(),
  unregisterTaskAsync: jest.fn(),
}));

// Mock expo-task-manager
jest.mock('expo-task-manager', () => ({
  defineTask: jest.fn(),
  isRegisteredAsync: jest.fn(),
  unregisterTaskAsync: jest.fn(),
}));

// Mock syncCallBlacklist
jest.mock('../../blacklist-sync', () => ({
  syncCallBlacklist: jest.fn(),
}));

// Mock console
const mockConsoleLog = jest.fn();
const mockConsoleWarn = jest.fn();
const mockConsoleError = jest.fn();

beforeAll(() => {
  console.log = mockConsoleLog;
  console.warn = mockConsoleWarn;
  console.error = mockConsoleError;
});

afterAll(() => {
  jest.restoreAllMocks();
});

describe('call-blacklist-sync', () => {
  const BACKGROUND_SYNC_TASK = 'call-blacklist-sync';
  let taskHandler: () => Promise<number>;

  beforeEach(() => {
    jest.clearAllMocks();

    // Capturer le handler de tâche depuis l'appel à defineTask
    (TaskManager.defineTask as jest.Mock).mockImplementation((name: string, handler: () => Promise<number>) => {
      if (name === BACKGROUND_SYNC_TASK) {
        taskHandler = handler;
      }
    });

    // Import dynamique pour que les mocks soient en place
    jest.isolateModules(() => {
      require('../call-blacklist-sync');
    });
  });

  describe('TaskManager.defineTask', () => {
    it('defines the background task with correct handler', () => {
      expect(TaskManager.defineTask).toHaveBeenCalledWith(
        BACKGROUND_SYNC_TASK,
        expect.any(Function),
      );
    });

    it('returns Success when sync completes successfully', async () => {
      (syncCallBlacklist as jest.Mock).mockResolvedValue({ synced: true, count: 5 });

      const result = await taskHandler();

      expect(result).toBe(BackgroundTask.BackgroundTaskResult.Success);
      expect(syncCallBlacklist).toHaveBeenCalled();
      expect(mockConsoleLog).toHaveBeenCalledWith('Call blacklist sync completed: 5 numbers');
    });

    it('returns Failed when sync returns synced: false', async () => {
      (syncCallBlacklist as jest.Mock).mockResolvedValue({ synced: false, count: 0 });

      const result = await taskHandler();

      expect(result).toBe(BackgroundTask.BackgroundTaskResult.Failed);
      expect(syncCallBlacklist).toHaveBeenCalled();
      expect(mockConsoleWarn).toHaveBeenCalledWith(
        'Call blacklist sync failed, will retry next period',
      );
    });

    it('returns Failed and logs error when sync throws', async () => {
      const error = new Error('Network error');
      (syncCallBlacklist as jest.Mock).mockRejectedValue(error);

      const result = await taskHandler();

      expect(result).toBe(BackgroundTask.BackgroundTaskResult.Failed);
      expect(syncCallBlacklist).toHaveBeenCalled();
      expect(mockConsoleError).toHaveBeenCalledWith(
        'Call blacklist background sync error:',
        error,
      );
    });
  });

  describe('registerCallBlacklistSync', () => {
    it('registers the task with 24h minimum interval', async () => {
      const { registerCallBlacklistSync } = require('../call-blacklist-sync');
      await registerCallBlacklistSync();

      expect(BackgroundTask.registerTaskAsync).toHaveBeenCalledWith(
        BACKGROUND_SYNC_TASK,
        {
          minimumInterval: 86400, // 24 heures
        },
      );
    });

    it('awaits the registration promise', async () => {
      const mockPromise = Promise.resolve();
      (BackgroundTask.registerTaskAsync as jest.Mock).mockReturnValue(mockPromise);

      const { registerCallBlacklistSync } = require('../call-blacklist-sync');
      await registerCallBlacklistSync();

      expect(BackgroundTask.registerTaskAsync).toHaveBeenCalled();
    });
  });
});
