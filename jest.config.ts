import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  // Par défaut, Jest traite tout fichier sous __tests__/ comme une suite, y
  // compris les fixtures partagées. On n'exécute que les *.test.ts.
  testMatch: ['**/*.test.ts'],
  moduleNameMapper: {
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
