// Mock for expo-modules-core in tests
export const CallScreening = {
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
};
