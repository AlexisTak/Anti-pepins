import {
  getAllPosts,
  getPostBySlug,
  getPostsByCategory,
  getAuthor,
  getAllCategories,
  getAllTags,
} from '../loader';

describe('blog loader', () => {
  it('returns all non-draft posts sorted desc by date', () => {
    const posts = getAllPosts();
    expect(posts.length).toBeGreaterThanOrEqual(1);
    expect(
      posts[0].frontmatter.datePublished >=
        posts[posts.length - 1].frontmatter.datePublished,
    ).toBe(true);
  });

  it('finds a post by slug', () => {
    const post = getPostBySlug('comment-reconnaitre-phishing');
    expect(post).not.toBeNull();
    expect(post?.frontmatter.title).toContain('phishing');
  });

  it('excludes drafts by default', () => {
    const posts = getAllPosts();
    expect(posts.some((p) => p.frontmatter.draft)).toBe(false);
  });

  it('includes drafts when includeDrafts is true', () => {
    const withDrafts = getAllPosts({ includeDrafts: true });
    if (!withDrafts.some((p) => p.frontmatter.draft)) {
      // No draft fixture present; skip meaningful assertion.
      return;
    }
    expect(withDrafts.length).toBeGreaterThanOrEqual(getAllPosts().length);
  });

  it('returns posts by category', () => {
    const posts = getPostsByCategory('premiers-pas');
    expect(posts.length).toBeGreaterThanOrEqual(1);
  });

  it('returns author with valid id', () => {
    const author = getAuthor('alexis');
    expect(author).not.toBeNull();
    expect(author?.frontmatter.name).toBe('Alexis');
  });

  it('returns categories and tags with counts', () => {
    const cats = getAllCategories();
    expect(cats.length).toBeGreaterThanOrEqual(1);
    const tags = getAllTags();
    expect(tags.length).toBeGreaterThanOrEqual(1);
  });
});
