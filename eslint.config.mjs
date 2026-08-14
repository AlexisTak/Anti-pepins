import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    // Bundle CDN généré par packages/sdk/scripts/build-cdn.mjs (minifié, non source)
    "public/sdk/**",
    "packages/sdk/dist/**",
    "packages/sdk/dist-cdn/**",
    // App mobile React Native (Expo) — projet séparé avec son propre lint/tsconfig.
    "mobile/**",
  ]),
  {
    rules: {
      "@typescript-eslint/ban-ts-comment": "off",
    },
  },
]);

export default eslintConfig;
