// app/robots.ts
// robots.txt dynamique — Next.js App Router.
//
// Trois familles de règles :
//   1. `*` — règle par défaut, la seule qui compte pour les crawlers inconnus.
//   2. Les moteurs de recherche nommés — mêmes autorisations, déclarées
//      explicitement pour lever toute ambiguïté chez les agents qui
//      n'appliquent pas correctement l'héritage de la règle générique.
//   3. Les crawlers des moteurs génératifs — autorisés délibérément.
//
// Sur le point 3 : l'objectif du projet est d'être *cité* par ChatGPT, Claude,
// Gemini ou Perplexity quand quelqu'un demande comment vérifier une arnaque.
// Bloquer ces agents protégerait un contenu que nous publions précisément pour
// qu'il circule ; l'arbitrage d'un média payant ne s'applique pas ici.

import type { MetadataRoute } from 'next'

const SITE_URL = 'https://anti-pepins.biscuits-ia.com'

/** Chemins sans valeur d'indexation, ou réservés à l'administration. */
const DISALLOWED = ['/api/', '/admin/', '/studio/', '/_next/', '/quiz/results']

/** Moteurs de recherche classiques. */
const SEARCH_ENGINES = [
  'Googlebot',
  'Googlebot-Image',
  'Bingbot',
  'DuckDuckBot',
  'Qwantify',
  'Applebot',
]

/**
 * Crawlers des moteurs génératifs et de leurs fonctions de recherche.
 * `Google-Extended` et `Applebot-Extended` ne sont pas des crawlers mais des
 * jetons de consentement à l'entraînement, lus par les robots existants.
 */
const AI_CRAWLERS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-User',
  'Claude-SearchBot',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
  'CCBot',
  'Amazonbot',
  'meta-externalagent',
  'MistralAI-User',
  'cohere-ai',
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: DISALLOWED },
      ...SEARCH_ENGINES.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: DISALLOWED,
      })),
      ...AI_CRAWLERS.map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: DISALLOWED,
      })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
