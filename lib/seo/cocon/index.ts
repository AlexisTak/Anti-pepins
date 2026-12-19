// lib/seo/cocon/index.ts
// Registre des pages piliers du cocon sémantique + helpers metadata/JSON-LD.

import { SITE_URL } from '@/lib/seo/site-url';
import type { Metadata } from 'next';
import { OUTIL_PAGES } from './pages-outils';
import { ARNAQUE_PAGES } from './pages-arnaques';
import type { CoconPage } from './types';

export type { CoconPage, CoconFaq, CoconLink, CoconSignal, CoconStep, CoconExample } from './types';
export { OUTIL_PAGES } from './pages-outils';
export { ARNAQUE_PAGES } from './pages-arnaques';

export { SITE_URL };

export const COCON_PAGES: readonly CoconPage[] = [...OUTIL_PAGES, ...ARNAQUE_PAGES];

const BY_SLUG = new Map(COCON_PAGES.map((page) => [page.slug, page]));

export function getCoconPage(slug: string): CoconPage | undefined {
  return BY_SLUG.get(slug);
}

/**
 * Variante stricte pour les routes : un slug absent est une erreur de build,
 * pas un 404. Évite le `!` non nul dans chaque `page.tsx`.
 */
export function requireCoconPage(slug: string): CoconPage {
  const page = BY_SLUG.get(slug);
  if (!page) {
    throw new Error(`[cocon] Aucune page pilier déclarée pour le slug « ${slug} ».`);
  }
  return page;
}

export function coconUrl(page: CoconPage): string {
  return `${SITE_URL}/${page.slug}`;
}

/**
 * Metadata Next.js dérivée du contenu, pour éviter que title/description
 * divergent du corps de la page au fil des relectures éditoriales.
 */
export function buildCoconMetadata(page: CoconPage): Metadata {
  const url = coconUrl(page);
  const socialTitle = `${page.metaTitle} — Anti-Pépins`;

  return {
    // `absolute` : `metaTitle` est déjà calibré pour la SERP (≤ 60 caractères
    // marque comprise). Laisser le template racine y ajouter « | Anti-Pépins »
    // le ferait tronquer.
    title: { absolute: `${page.metaTitle} | Anti-Pépins` },
    description: page.metaDescription,
    keywords: [...page.keywords],
    openGraph: {
      title: socialTitle,
      description: page.metaDescription,
      type: 'article',
      url,
      siteName: 'Anti-Pépins',
      locale: 'fr_FR',
      modifiedTime: page.updated,
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: page.metaDescription,
    },
    alternates: {
      canonical: url,
      languages: { 'fr-FR': url, fr: url },
    },
  };
}

type JsonLdNode = Record<string, unknown>;

/**
 * Un seul `@graph` par page plutôt que quatre balises `<script>` : les nœuds
 * peuvent se référencer par `@id` (le WebPage pointe vers son breadcrumb),
 * ce que des blocs séparés ne permettent pas.
 */
export function buildCoconJsonLd(page: CoconPage): JsonLdNode {
  const url = coconUrl(page);

  const breadcrumb: JsonLdNode = {
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: page.h1, item: url },
    ],
  };

  const webPage: JsonLdNode = {
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: page.metaTitle,
    description: page.metaDescription,
    inLanguage: 'fr-FR',
    isPartOf: { '@id': `${SITE_URL}#website` },
    breadcrumb: { '@id': `${url}#breadcrumb` },
    dateModified: page.updated,
    publisher: {
      '@type': 'Organization',
      name: 'Anti-Pépins',
      url: SITE_URL,
      logo: `${SITE_URL}/logo.webp`,
    },
    about: page.keywords.slice(0, 3).map((kw) => ({ '@type': 'Thing', name: kw })),
  };

  const faq: JsonLdNode = {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    mainEntity: page.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  const howTo: JsonLdNode = {
    '@type': 'HowTo',
    '@id': `${url}#howto`,
    name: page.stepsTitle,
    inLanguage: 'fr-FR',
    totalTime: 'PT5M',
    step: page.steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
      url: `${url}#etape-${index + 1}`,
    })),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [webPage, breadcrumb, faq, howTo],
  };
}
