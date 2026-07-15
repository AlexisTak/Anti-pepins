module.exports = {
  testEnvironment: 'node',
  preset: 'ts-jest',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        module: 'commonjs',
        types: ['jest'],
        isolatedModules: true,
        rootDir: '..',
      },
    }],
  },
  moduleNameMapper: {
    '@anti-pepins/shared': '<rootDir>/../packages/shared/src/index.ts',
    '^react-native$': 'react-native-web',
    '^expo-modules-core$': '<rootDir>/src/__mocks__/expo-modules-core.ts',
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  setupFilesAfterEnv: ['@testing-library/react-native'],
};
