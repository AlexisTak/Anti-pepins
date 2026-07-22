import type { Post } from './types';

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const value of a) {
    if (b.has(value)) intersection++;
  }
  return intersection / (a.size + b.size - intersection);
}

export function getRelatedPosts(
  current: Post,
  all: readonly Post[],
  count = 4,
): Post[] {
  const currentSet = new Set([
    ...current.frontmatter.categories,
    ...current.frontmatter.tags,
  ]);

  const scored = all
    .filter((post) => post.slug !== current.slug && !post.frontmatter.draft)
    .map((post) => ({
      post,
      score: jaccard(
        currentSet,
        new Set([...post.frontmatter.categories, ...post.frontmatter.tags]),
      ),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const dateComparison = b.post.frontmatter.datePublished.localeCompare(
        a.post.frontmatter.datePublished,
      );
      if (dateComparison !== 0) return dateComparison;
      return a.post.slug.localeCompare(b.post.slug);
    });

  return scored.slice(0, count).map((entry) => entry.post);
}
