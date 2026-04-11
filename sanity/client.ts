// 📁 sanity/client.ts
// Client Sanity typé — deux instances :
//   client       → production, cache CDN activé (SSG/ISR)
//   previewClient → no-cache, token de prévisualisation (SSR preview mode)

import { createClient } from '@sanity/client'

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? 'tlpegekm'
const dataset   = process.env.NEXT_PUBLIC_SANITY_DATASET   ?? 'production'
const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION ?? '2024-01-01'

// ─── Client production (SSG / ISR) ───────────────────────────────────────────
// useCdn: true → répond depuis le CDN de Sanity, très rapide, mis en cache
// Idéal pour generateStaticParams et les pages statiques
export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
})

// ─── Client preview / SSR ─────────────────────────────────────────────────────
// useCdn: false → accès direct à l'API Sanity, contenu toujours à jour
// Utilisé pour le rendu SSR et le mode preview (brouillons, derniers drafts)
export const previewClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  // Token de lecture requis pour accéder aux documents _type == "draft.*"
  // Ne jamais exposer côté client (Server Component uniquement)
  token: process.env.SANITY_API_READ_TOKEN,
})

// ─── Helper fetch typé ────────────────────────────────────────────────────────
// Raccourci pratique avec typage générique
export async function sanityFetch<T>(
  query: string,
  params?: Record<string, unknown>,
  options?: { preview?: boolean }
): Promise<T> {
  const c = options?.preview ? previewClient : client
  return c.fetch<T>(query, params ?? {})
}