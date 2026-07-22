import type { PostFrontmatter, AuthorFrontmatter } from './schema';

export interface HeadingNode {
  readonly level: number;
  readonly id: string;
  readonly text: string;
  readonly children: HeadingNode[];
}

export interface Post {
  readonly slug: string;
  readonly frontmatter: PostFrontmatter;
  readonly content: string;
  readonly headings: HeadingNode[];
  readonly wordCount: number;
  readonly readingTimeMin: number;
}

export interface Author {
  readonly id: string;
  readonly frontmatter: AuthorFrontmatter;
  readonly content: string;
}
