// 📁 sanity/image.ts
// Builder d'URL d'images Sanity — optimisation WebP automatique
// Utilise createImageUrlBuilder (API non-deprecated de @sanity/image-url v1+)

import { createImageUrlBuilder } from '@sanity/image-url'
import type { SanityImageSource } from '@sanity/image-url'
import { client } from './client'

// ─── Builder de base ──────────────────────────────────────────────────────────
// createImageUrlBuilder remplace le default export (deprecated depuis v1.1)
const builder = createImageUrlBuilder(client)

/**
 * urlFor — point d'entrée principal.
 * Retourne un builder chaînable pour transformer les images Sanity.
 *
 * @example
 * urlFor(post.mainImage).width(800).height(500).format('webp').quality(85).url()
 */
export function urlFor(source: SanityImageSource) {
  return builder.image(source)
}

// ─── Presets WebP réutilisables ───────────────────────────────────────────────

/** Image hero (LCP critique) — qualité max, dimensions fixes pour éviter le CLS */
export function heroImageUrl(source: SanityImageSource, width = 1200, height = 630): string {
  return urlFor(source).width(width).height(height).format('webp').quality(90).fit('crop').auto('format').url()
}

/** Image Open Graph 1200×630 */
export function ogImageUrl(source: SanityImageSource): string {
  return urlFor(source).width(1200).height(630).format('webp').quality(85).fit('crop').url()
}

/** Image de carte listing */
export function cardImageUrl(source: SanityImageSource, width = 600, height = 400): string {
  return urlFor(source).width(width).height(height).format('webp').quality(80).fit('crop').auto('format').url()
}

/** Avatar auteur — carré */
export function avatarImageUrl(source: SanityImageSource, size = 96): string {
  return urlFor(source).width(size).height(size).format('webp').quality(85).fit('crop').url()
}

/** Image dans le corps de l'article (lazy) */
export function bodyImageUrl(source: SanityImageSource, width = 800, height = 500): string {
  return urlFor(source).width(width).height(height).format('webp').quality(85).fit('max').auto('format').url()
}