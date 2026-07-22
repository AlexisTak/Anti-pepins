import { getRelatedPosts } from '../related';
import type { Post } from '../types';

function createFrontmatter(
  categories: string[],
  tags: string[],
  overrides: Partial<Post['frontmatter']> = {},
): Post['frontmatter'] {
  return {
    title: 'Titre de test suffisamment long',
    excerpt:
      'Un extrait de test qui contient au moins quarante caractères pour passer la validation.',
    datePublished: '2026-07-22T08:00:00Z',
    author: 'alexis',
    categories,
    tags,
    draft: false,
    aiSummary: {
      tldr: 'Un résumé de test avec au moins vingt caractères.',
      bullets: [
        'Première puce avec suffisamment de caractères.',
        'Deuxième puce avec suffisamment de caractères.',
      ],
      faq: [
        {
          q: 'Une question de test ?',
          a: 'Une réponse de test avec au moins dix caractères.',
        },
      ],
    },
    ...overrides,
  } as Post['frontmatter'];
}

function makePost(
  slug: string,
  categories: string[],
  tags: string[],
  overrides: Partial<Post['frontmatter']> = {},
): Post {
  return {
    slug,
    frontmatter: createFrontmatter(categories, tags, overrides),
    content: 'Contenu de test.',
    headings: [],
    wordCount: 100,
    readingTimeMin: 1,
  };
}

describe('getRelatedPosts', () => {
  it('returns an empty array when no candidates are provided', () => {
    const current = makePost('current', ['premiers-pas'], ['phishing']);
    expect(getRelatedPosts(current, [], 4)).toEqual([]);
  });

  it('excludes the current post from results', () => {
    const current = makePost('current', ['premiers-pas'], ['phishing']);
    const same = makePost('current', ['premiers-pas'], ['phishing']);
    const other = makePost('other', ['arnaques-connues'], ['faux-support']);
    const related = getRelatedPosts(current, [same, other], 4);
    expect(related.map((p) => p.slug)).toEqual(['other']);
  });

  it('excludes draft posts from results', () => {
    const current = makePost('current', ['premiers-pas'], ['phishing']);
    const draft = makePost('draft', ['premiers-pas'], ['phishing'], {
      draft: true,
    });
    const other = makePost('other', ['premiers-pas'], ['email']);
    const related = getRelatedPosts(current, [draft, other], 4);
    expect(related.map((p) => p.slug)).toEqual(['other']);
  });

  it('ranks posts by Jaccard similarity on categories and tags', () => {
    const current = makePost('current', ['premiers-pas'], ['phishing']);
    const perfect = makePost('perfect', ['premiers-pas'], ['phishing']);
    const partial = makePost('partial', ['premiers-pas'], ['phishing', 'email']);
    const low = makePost('low', ['premiers-pas'], ['email']);
    const none = makePost('none', ['arnaques-connues'], ['faux-support']);
    const related = getRelatedPosts(current, [perfect, partial, low, none], 4);
    expect(related.map((p) => p.slug)).toEqual(['perfect', 'partial', 'low', 'none']);
  });

  it('limits results to the requested count', () => {
    const current = makePost('current', ['premiers-pas'], ['phishing']);
    const posts = [
      makePost('a', ['premiers-pas'], ['phishing']),
      makePost('b', ['premiers-pas'], ['phishing']),
      makePost('c', ['premiers-pas'], ['phishing']),
      makePost('d', ['premiers-pas'], ['phishing']),
      makePost('e', ['premiers-pas'], ['phishing']),
    ];
    expect(getRelatedPosts(current, posts, 2).length).toBe(2);
    expect(getRelatedPosts(current, posts, 3).length).toBe(3);
    expect(getRelatedPosts(current, posts).length).toBe(4);
  });

  it('uses the default count of 4', () => {
    const current = makePost('current', ['premiers-pas'], ['phishing']);
    const posts = Array.from({ length: 5 }, (_, i) =>
      makePost(`post-${i}`, ['premiers-pas'], ['phishing']),
    );
    expect(getRelatedPosts(current, posts).length).toBe(4);
  });

  it('breaks ties by date published descending then slug ascending', () => {
    const current = makePost('current', ['premiers-pas'], ['phishing']);
    const older = makePost('older', ['premiers-pas'], ['phishing'], {
      datePublished: '2026-07-21T08:00:00Z',
    });
    const newer = makePost('newer', ['premiers-pas'], ['phishing'], {
      datePublished: '2026-07-23T08:00:00Z',
    });
    const related = getRelatedPosts(current, [older, newer], 2);
    expect(related.map((p) => p.slug)).toEqual(['newer', 'older']);
  });
});
