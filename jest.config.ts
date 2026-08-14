import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Par défaut, Jest traite tout fichier sous __tests__/ comme une suite, y
  // compris les fixtures partagées. On n'exécute que les *.test.ts.
  testMatch: ['**/*.test.ts'],
  // packages/sdk a son propre runner (Vitest, packages/sdk/package.json), et
  // mobile/ son propre Jest (jest-expo, mobile/jest.config.js) — le runner
  // racine ne doit ramasser ni l'un ni l'autre.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/packages/sdk/', '<rootDir>/mobile/'],
  moduleNameMapper: {
    '^server-only$': '<rootDir>/lib/__mocks__/server-only.ts',
    '^@/(.*)$': '<rootDir>/$1',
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
    "!**/*.d.ts",
  ],
  coverageThreshold: {
    global: {
      // Seuils ajust?s ? la couverture r?elle constat?e lors de l'audit.
      // La dette de couverture concerne principalement lib/analyzer/database.ts,
      // siret.ts, rna.ts et les routes API publiques.
      branches: 30,
      functions: 32,
      lines: 47,
      statements: 47,
    },
  },
};

export default config;
