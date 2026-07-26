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

type Verdict = 'False' | 'Mostly False' | 'Mixture' | 'Mostly True' | 'True';

function verdictToRatingValue(verdict: Verdict): number {
  const map: Record<string, number> = {
    False: 1,
    'Mostly False': 2,
    Mixture: 3,
    'Mostly True': 4,
    True: 5,
  };
  return map[verdict] ?? 3;
}

function buildClaimReviewed(
  claim: string,
  reviewedUrl?: string,
  reviewedPublisher?: string,
): JsonLdNode {
  return {
    '@type': 'Claim',
    name: claim,
    ...(reviewedUrl ? { url: reviewedUrl } : {}),
    ...(reviewedPublisher
      ? { author: { '@type': 'Organization', name: reviewedPublisher } }
      : {}),
  };
}

function buildReviewRating(verdict: Verdict): JsonLdNode {
  return {
    '@type': 'Rating',
    alternateName: verdict,
    worstRating: 1,
    bestRating: 5,
    ratingValue: verdictToRatingValue(verdict),
  };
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
    // `fm.title` et non `fm.seo.title` : le headline des données structurées
    // doit refléter le titre visible (le H1), pas la variante raccourcie
    // réservée à la balise <title>.
    headline: fm.title,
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

export function buildFaqQuestionJsonLd(q: string, a: string): JsonLdNode {
  return {
    '@context': 'https://schema.org',
    '@type': 'Question',
    name: q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: a,
    },
  };
}

export interface InlineClaimReviewInput {
  readonly claim: string;
  readonly verdict: Verdict;
  readonly reviewedUrl?: string;
  readonly reviewedPublisher?: string;
}

export function buildInlineClaimReviewJsonLd(
  input: InlineClaimReviewInput,
): JsonLdNode | null {
  if (!input.reviewedUrl && !input.reviewedPublisher) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'ClaimReview',
    claimReviewed: buildClaimReviewed(
      input.claim,
      input.reviewedUrl,
      input.reviewedPublisher,
    ),
    reviewRating: buildReviewRating(input.verdict),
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
    claimReviewed: buildClaimReviewed(
      cr.claim,
      cr.claimReviewedUrl,
      cr.claimReviewedPublisher,
    ),
    reviewRating: buildReviewRating(cr.verdict),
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

function dedupeQuestions(questions: readonly JsonLdNode[]): JsonLdNode[] {
  const seen = new Set<string>();
  return questions.filter((q) => {
    const name = String(q.name ?? '').toLowerCase();
    if (seen.has(name)) return false;
    seen.add(name);
    return true;
  });
}

export function mergeRegistryNodes(nodes: readonly JsonLdNode[]): JsonLdNode[] {
  const questions: JsonLdNode[] = [];
  const others: JsonLdNode[] = [];

  for (const node of nodes) {
    if (node['@type'] === 'Question') {
      questions.push(node);
    } else {
      others.push(node);
    }
  }

  const result: JsonLdNode[] = [...others];

  if (questions.length > 0) {
    result.unshift({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: dedupeQuestions(questions),
    });
  }

  return result;
}
