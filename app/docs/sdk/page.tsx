import { SITE_URL } from '@/lib/seo/site-url';
import { Metadata } from 'next';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import DocsSdkClient from './DocsSdkClient';

const PAGE_URL = `${SITE_URL}/docs/sdk`;

export const metadata: Metadata = {
  title: 'Documentation du SDK JavaScript',
  description: "Documentation du SDK JavaScript Anti-Pépins : installation, référence de l'API, intégration du widget et exemples prêts à copier pour React, Vue et Next.js.",
  alternates: {
    canonical: PAGE_URL,
  },
};

interface SdkManifest {
  version: string;
  fileName: string;
  url: string;
  integrity: string;
  generatedAt: string;
}

/**
 * Lit le manifest généré par `packages/sdk/scripts/build-cdn.mjs` — le hash
 * SRI affiché dans la doc est donc toujours celui du bundle réellement publié,
 * jamais un placeholder recopié à la main.
 */
async function readSdkManifest(): Promise<SdkManifest | null> {
  try {
    const manifestPath = path.join(process.cwd(), 'public', 'sdk', 'manifest.json');
    const raw = await readFile(manifestPath, 'utf8');
    return JSON.parse(raw) as SdkManifest;
  } catch {
    return null;
  }
}

export default async function DocsSdkPage() {
  const manifest = await readSdkManifest();
  return <DocsSdkClient manifest={manifest} />;
}
