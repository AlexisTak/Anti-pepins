import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildHowToJsonLd,
  buildClaimReviewJsonLd,
} from '../jsonld';
import type { Post, Author } from '../types';

const basePost: Post = {
  slug: 'foo',
  frontmatter: {
    title: 'Foo',
    excerpt: 'Bar baz.',
    datePublished: '2026-07-22T00:00:00Z',
    dateModified: '2026-07-23T00:00:00Z',
    author: 'alexis',
    categories: ['premiers-pas'],
    tags: ['phishing'],
    draft: false,
    aiSummary: {
      tldr: 'TLDR.',
      bullets: ['a', 'b'],
      faq: [{ q: 'Q?', a: 'A.' }],
    },
    seo: { noindex: false },
    social: { twitterCard: 'summary_large_image' as const },
  },
  content: '',
  headings: [],
  wordCount: 100,
  readingTimeMin: 2,
};

const baseAuthor: Author = {
  id: 'alexis',
  frontmatter: {
    id: 'alexis',
    name: 'Alexis',
    bio: 'Bio.',
    links: {},
  },
  content: '',
};

describe('jsonld', () => {
  it('builds Article schema', () => {
    const article = buildArticleJsonLd(basePost, baseAuthor);
    expect(article['@type']).toBe('Article');
    expect(article.headline).toBe('Foo');
    expect(article.description).toBe('Bar baz.');
    expect(article.inLanguage).toBe('fr-FR');
    expect(article.author).toMatchObject({
      '@type': 'Person',
      name: 'Alexis',
    });
    expect(article.keywords).toEqual(['premiers-pas', 'phishing']);
  });

  it('builds BreadcrumbList schema', () => {
    type Breadcrumb = {
      '@type': string;
      itemListElement: Array<{ '@type': string; position: number; name: string }>;
    };
    const breadcrumb = buildBreadcrumbJsonLd(
      'foo',
      'premiers-pas',
      'Foo',
    ) as Breadcrumb;
    expect(breadcrumb['@type']).toBe('BreadcrumbList');
    expect(breadcrumb.itemListElement).toHaveLength(4);
    expect(breadcrumb.itemListElement[0]).toMatchObject({
      '@type': 'ListItem',
      position: 1,
      name: 'Accueil',
    });
    expect(breadcrumb.itemListElement[3]).toMatchObject({
      position: 4,
      name: 'Foo',
    });
  });

  it('builds FAQPage schema', () => {
    type FaqPage = {
      '@type': string;
      mainEntity: Array<{
        '@type': string;
        name: string;
        acceptedAnswer: { '@type': string; text: string };
      }>;
    };
    const faq = buildFaqJsonLd([
      { q: 'Q1?', a: 'A1.' },
      { q: 'Q2?', a: 'A2.' },
    ]) as FaqPage;
    expect(faq['@type']).toBe('FAQPage');
    expect(faq.mainEntity).toHaveLength(2);
    expect(faq.mainEntity[0]).toMatchObject({
      '@type': 'Question',
      name: 'Q1?',
      acceptedAnswer: { '@type': 'Answer', text: 'A1.' },
    });
  });

  it('builds HowTo schema', () => {
    type HowTo = {
      '@type': string;
      name: string;
      step: Array<{ '@type': string; position: number; name: string; text: string }>;
    };
    const howTo = buildHowToJsonLd('Test', [
      { name: 'Step 1', text: 'Do this.' },
      { name: 'Step 2', text: 'Do that.' },
    ]) as HowTo;
    expect(howTo['@type']).toBe('HowTo');
    expect(howTo.name).toBe('Test');
    expect(howTo.step).toHaveLength(2);
    expect(howTo.step[1]).toMatchObject({
      '@type': 'HowToStep',
      position: 2,
      name: 'Step 2',
      text: 'Do that.',
    });
  });

  it('builds ClaimReview schema from frontmatter', () => {
    const post: Post = {
      ...basePost,
      frontmatter: {
        ...basePost.frontmatter,
        claimReview: {
          claim: 'A claim.',
          verdict: 'False',
          claimReviewedPublisher: 'Rumeurs',
          claimReviewedUrl: 'https://example.com/source',
        },
      },
    };
    const claimReview = buildClaimReviewJsonLd(post);
    expect(claimReview?.['@type']).toBe('ClaimReview');
    expect(claimReview?.claimReviewed).toMatchObject({
      '@type': 'Claim',
      name: 'A claim.',
    });
    expect(claimReview?.reviewRating).toMatchObject({
      alternateName: 'False',
      ratingValue: 1,
    });
  });

  it('skips ClaimReview when neither publisher nor URL is provided', () => {
    const post: Post = {
      ...basePost,
      frontmatter: {
        ...basePost.frontmatter,
        claimReview: {
          claim: 'A claim.',
          verdict: 'False',
        },
      },
    };
    expect(buildClaimReviewJsonLd(post)).toBeNull();
  });

  it('uses BASE_URL from environment', () => {
    const article = buildArticleJsonLd(basePost, baseAuthor);
    expect(article.mainEntityOfPage).toMatchObject({
      '@id': expect.stringContaining('/blog/foo'),
    });
  });
});
