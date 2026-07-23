import { cache } from 'react';
import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import matter from 'gray-matter';
import readingTime from 'reading-time';

import {
  validatePostFrontmatter,
  validateAuthorFrontmatter,
} from './schema';
import type { Post, Author } from './types';
import { extractHeadings } from './toc';

const POSTS_DIR = path.join(process.cwd(), 'content/blog');
const AUTHORS_DIR = path.join(process.cwd(), 'content/authors');

export interface LoaderOptions {
  readonly includeDrafts?: boolean;
}

function shouldInclude(post: Post, opts?: LoaderOptions): boolean {
  return opts?.includeDrafts ? true : !post.frontmatter.draft;
}

function isMissingDirError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === 'ENOENT'
  );
}

function readAuthors(): Map<string, Author> {
  const authorsById = new Map<string, Author>();

  try {
    const authorFiles = readdirSync(AUTHORS_DIR);
    for (const file of authorFiles) {
      if (!file.endsWith('.mdx')) continue;
      const filePath = path.join(AUTHORS_DIR, file);
      const raw = readFileSync(filePath, 'utf-8');
      const parsed = matter(raw);
      const frontmatter = validateAuthorFrontmatter(parsed.data);
      const author: Author = {
        id: frontmatter.id,
        frontmatter,
        content: parsed.content,
      };
      authorsById.set(frontmatter.id, author);
    }
  } catch (error) {
    if (!isMissingDirError(error)) throw error;
  }

  return authorsById;
}

function readPosts(authorsById: Map<string, Author>): Post[] {
  const posts: Post[] = [];

  try {
    const postFiles = readdirSync(POSTS_DIR);
    for (const file of postFiles) {
      if (!file.endsWith('.mdx')) continue;
      const filePath = path.join(POSTS_DIR, file);
      const raw = readFileSync(filePath, 'utf-8');
      const parsed = matter(raw);
      const frontmatter = validatePostFrontmatter(parsed.data);
      const slug = frontmatter.slug ?? path.basename(file, '.mdx');
      const author = authorsById.get(frontmatter.author);

      if (!author) {
        throw new Error(
          `Missing author "${frontmatter.author}" for post "${slug}"`,
        );
      }

      const stats = readingTime(parsed.content);
      const post: Post = {
        slug,
        frontmatter,
        content: parsed.content,
        headings: extractHeadings(parsed.content),
        wordCount: stats.words,
        readingTimeMin: Math.max(1, Math.round(stats.minutes)),
      };
      posts.push(post);
    }
  } catch (error) {
    if (!isMissingDirError(error)) throw error;
  }

  posts.sort((a, b) =>
    b.frontmatter.datePublished.localeCompare(a.frontmatter.datePublished),
  );

  return posts;
}

const loadData = cache(function loadData(): {
  posts: Post[];
  authors: Map<string, Author>;
} {
  const authors = readAuthors();
  const posts = readPosts(authors);
  return { posts, authors };
});

export const getAllPosts = cache(function getAllPosts(
  opts?: LoaderOptions,
): Post[] {
  const { posts } = loadData();
  return posts.filter((post) => shouldInclude(post, opts));
});

export const getPostBySlug = cache(function getPostBySlug(
  slug: string,
  opts?: LoaderOptions,
): Post | null {
  const posts = getAllPosts(opts);
  return posts.find((post) => post.slug === slug) ?? null;
});

export const getPostsByCategory = cache(function getPostsByCategory(
  cat: string,
  opts?: LoaderOptions,
): Post[] {
  const posts = getAllPosts(opts);
  return posts.filter((post) => post.frontmatter.categories.includes(cat));
});

export const getPostsByTag = cache(function getPostsByTag(
  tag: string,
  opts?: LoaderOptions,
): Post[] {
  const posts = getAllPosts(opts);
  return posts.filter((post) => post.frontmatter.tags.includes(tag));
});

export const getPostsByAuthor = cache(function getPostsByAuthor(
  authorId: string,
  opts?: LoaderOptions,
): Post[] {
  const posts = getAllPosts(opts);
  return posts.filter((post) => post.frontmatter.author === authorId);
});

export const getAllCategories = cache(function getAllCategories(): {
  name: string;
  count: number;
}[] {
  const posts = getAllPosts();
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const cat of post.frontmatter.categories) {
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
});

export const getAllTags = cache(function getAllTags(): {
  name: string;
  count: number;
}[] {
  const posts = getAllPosts();
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.frontmatter.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
});

export const getAuthor = cache(function getAuthor(id: string): Author | null {
  const { authors } = loadData();
  return authors.get(id) ?? null;
});

export const POSTS_PER_PAGE = 6;

/**
 * Découpe une liste de posts en pages. Chaque page contient
 * au plus `POSTS_PER_PAGE` articles. Statique au build (SSG).
 */
export function paginatePosts<T extends { frontmatter: { datePublished: string } }>(
  posts: T[],
  pageSize: number = POSTS_PER_PAGE,
): T[][] {
  if (pageSize <= 0) return [posts];
  const pages: T[][] = [];
  for (let i = 0; i < posts.length; i += pageSize) {
    pages.push(posts.slice(i, i + pageSize));
  }
  return pages;
}
