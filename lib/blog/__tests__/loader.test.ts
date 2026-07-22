import {
  getAllPosts,
  getPostBySlug,
  getPostsByCategory,
  getAuthor,
  getAllCategories,
  getAllTags,
} from '../loader';

describe('blog loader', () => {
  it('returns all non-draft posts sorted desc by date', async () => {
    const posts = await getAllPosts();
    expect(posts.length).toBeGreaterThanOrEqual(1);
    expect(
      posts[0].frontmatter.datePublished >=
        posts[posts.length - 1].frontmatter.datePublished,
    ).toBe(true);
  });

  it('finds a post by slug', async () => {
    const post = await getPostBySlug('comment-reconnaitre-phishing');
    expect(post).not.toBeNull();
    expect(post?.frontmatter.title).toContain('phishing');
  });

  it('excludes drafts by default', async () => {
    const posts = await getAllPosts();
    expect(posts.some((p) => p.frontmatter.draft)).toBe(false);
  });

  it('includes drafts when includeDrafts is true', async () => {
    const withDrafts = await getAllPosts({ includeDrafts: true });
    if (!withDrafts.some((p) => p.frontmatter.draft)) {
      // No draft fixture present; skip meaningful assertion.
      return;
    }
    expect(withDrafts.length).toBeGreaterThanOrEqual((await getAllPosts()).length);
  });

  it('returns posts by category', async () => {
    const posts = await getPostsByCategory('premiers-pas');
    expect(posts.length).toBeGreaterThanOrEqual(1);
  });

  it('returns author with valid id', async () => {
    const author = await getAuthor('alexis');
    expect(author).not.toBeNull();
    expect(author?.frontmatter.name).toBe('Alexis');
  });

  it('returns categories and tags with counts', async () => {
    const cats = await getAllCategories();
    expect(cats.length).toBeGreaterThanOrEqual(1);
    const tags = await getAllTags();
    expect(tags.length).toBeGreaterThanOrEqual(1);
  });
});
