/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest/css-stub.js',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFiles: ['<rootDir>/jest/setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)',
  ],
  collectCoverageFrom: ['src/domain/**/*.{ts,tsx}'],
  // Les tests de contrat (*.contract.test.ts) appellent le vrai serveur — jamais dans
  // la suite par défaut (CI, npm test), seulement via `npm run test:contract`
  // (qui repasse explicitement testPathIgnorePatterns à 'node_modules' seul).
  testPathIgnorePatterns: ['/node_modules/', '\\.contract\\.test\\.ts$'],
};
