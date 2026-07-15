import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Par défaut, Jest traite tout fichier sous __tests__/ comme une suite, y
  // compris les fixtures partagées. On n'exécute que les *.test.ts.
  testMatch: ['**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^@anti-pepins/shared$': '<rootDir>/packages/shared/src/index.ts',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: 'tsconfig.jest.json',
      },
    ],
  },
  collectCoverage: true,
  coverageDirectory: "coverage",
  coverageReporters: ["text", "lcov"],
  collectCoverageFrom: [
    "lib/analyzer/**/*.ts",
    "lib/ratelimit/**/*.ts",
    "!**/*.d.ts",
  ],
  coverageThreshold: {
    global: {
      branches: 45,
      functions: 40,
      lines: 60,
      statements: 58,
    },
  },
};

export default config;
