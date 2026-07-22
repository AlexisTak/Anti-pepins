import type { Post, Author } from './types';

export const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://anti-pepins.biscuits-ia.com';

export type JsonLdNode = Record<string, unknown>;

export interface FaqItem {
  readonly q: string;
  readonly a: string;
}

export interface HowToStep {
  readonly name: string;
  readonly text: string;
}

function absoluteUrl(path?: string): string {
  if (!path) return BASE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  const base = BASE_URL.replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

function authorSameAs(author: Author): string[] {
  const links = author.frontmatter.links ?? {};
  return [links.x, links.linkedin, links.website].filter(
    (url): url is string => typeof url === 'string' && url.length > 0,
  );
}

function verdictToRatingValue(
  verdict: 'False' | 'Mostly False' | 'Mixture' | 'Mostly True' | 'True',
): number {
  const map: Record<string, number> = {
    False: 1,
    'Mostly False': 2,
    Mixture: 3,
    'Mostly True': 4,
    True: 5,
  };
  return map[verdict] ?? 3;
}

export function buildArticleJsonLd(
  post: Post,
  author: Author,
  coverUrl?: string,
  ogImage?: string,
): JsonLdNode {
  const fm = post.frontmatter;
  const dateModified = fm.dateModified ?? fm.datePublished;

  const images = [
    ogImage,
    coverUrl,
    fm.social?.ogImage,
    fm.cover?.src,
  ].filter((url): url is string => typeof url === 'string' && url.length > 0);

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: fm.seo?.title ?? fm.title,
    description: fm.seo?.description ?? fm.excerpt,
    image: images.map(absoluteUrl),
    datePublished: fm.datePublished,
    dateModified,
    author: {
      '@type': 'Person',
      name: author.frontmatter.name,
      url: absoluteUrl(`/blog/auteur/${author.id}`),
      sameAs: authorSameAs(author),
    },
    publisher: {
      '@type': 'Organization',
      name: 'Anti-Pepins',
      url: BASE_URL,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': absoluteUrl(`/blog/${post.slug}`),
    },
    keywords: [...fm.categories, ...fm.tags],
    inLanguage: 'fr-FR',
    wordCount: post.wordCount,
  };
}

export function buildBreadcrumbJsonLd(
  slug: string,
  category: string,
  postTitle: string,
): JsonLdNode {
  const items = [
    { name: 'Accueil', item: absoluteUrl('/') },
    { name: 'Blog', item: absoluteUrl('/blog') },
    { name: category, item: absoluteUrl(`/blog/categorie/${category}`) },
    { name: postTitle, item: absoluteUrl(`/blog/${slug}`) },
  ];

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.item,
    })),
  };
}

export function buildFaqJsonLd(faqs: readonly FaqItem[]): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a,
      },
    })),
  };
}

export function buildHowToJsonLd(
  title: string,
  steps: readonly HowToStep[],
): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: title,
    step: steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  };
}

export function buildClaimReviewJsonLd(post: Post): JsonLdNode | null {
  const cr = post.frontmatter.claimReview;
  if (!cr) return null;
  if (!cr.claimReviewedPublisher && !cr.claimReviewedUrl) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'ClaimReview',
    url: absoluteUrl(`/blog/${post.slug}`),
    datePublished: post.frontmatter.datePublished,
    author: {
      '@type': 'Organization',
      name: 'Anti-Pepins',
      url: BASE_URL,
    },
    claimReviewed: {
      '@type': 'Claim',
      name: cr.claim,
      ...(cr.claimReviewedUrl ? { url: cr.claimReviewedUrl } : {}),
      ...(cr.claimReviewedPublisher
        ? { author: { '@type': 'Organization', name: cr.claimReviewedPublisher } }
        : {}),
    },
    reviewRating: {
      '@type': 'Rating',
      alternateName: cr.verdict,
      worstRating: 1,
      bestRating: 5,
      ratingValue: verdictToRatingValue(cr.verdict),
    },
  };
}

export function buildSpeakableJsonLd(selector: string | string[]): JsonLdNode {
  const selectors = Array.isArray(selector) ? selector : [selector];
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: selectors,
    },
  };
}
