#!/usr/bin/env node
/**
 * @file build-cdn.mjs
 *
 * Build le bundle CDN IIFE (via l'API Node de Vite, sans sous-processus),
 * calcule son hash SRI (SHA-384), le copie dans public/sdk/ sous un nom
 * versionné, et écrit public/sdk/manifest.json.
 *
 * La doc (/docs/sdk) lit ce manifest pour afficher le vrai tag <script> avec
 * son intégrité — le hash n'est jamais recopié à la main, il est régénéré
 * à chaque build du SDK.
 */

import { build } from 'vite';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const sdkDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const repoRoot = path.resolve(sdkDir, '..', '..');
const publicSdkDir = path.join(repoRoot, 'public', 'sdk');

const pkg = JSON.parse(readFileSync(path.join(sdkDir, 'package.json'), 'utf8'));
const version = pkg.version;

// 1. Build le bundle IIFE — API Node de Vite plutôt qu'un sous-processus
// (évite tout appel shell et son risque d'injection d'arguments).
await build({
  root: sdkDir,
  configFile: path.join(sdkDir, 'vite.config.cdn.ts'),
});

// 2. Lit le bundle généré et calcule le hash SRI
const bundlePath = path.join(sdkDir, 'dist-cdn', 'anti-pepins-sdk.js');
const bundleContent = readFileSync(bundlePath);
const hash = createHash('sha384').update(bundleContent).digest('base64');
const integrity = `sha384-${hash}`;

// 3. Copie vers public/sdk/ sous un nom versionné (immutable) + alias "latest"
mkdirSync(publicSdkDir, { recursive: true });
const versionedFileName = `v${version}.js`;
copyFileSync(bundlePath, path.join(publicSdkDir, versionedFileName));
copyFileSync(bundlePath, path.join(publicSdkDir, 'latest.js'));

// 4. Écrit le manifest lu par la page de documentation
const manifest = {
  version,
  fileName: versionedFileName,
  url: `https://anti-pepins.biscuits-ia.com/sdk/${versionedFileName}`,
  integrity,
  generatedAt: new Date().toISOString(),
};
writeFileSync(
  path.join(publicSdkDir, 'manifest.json'),
  JSON.stringify(manifest, null, 2) + '\n',
);

console.log(`[build-cdn] ${versionedFileName} — ${integrity}`);
