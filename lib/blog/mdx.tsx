import React from 'react';
import { MDXRemote, compileMDX as compileMDXRemote } from 'next-mdx-remote/rsc';
import type { CompileOptions } from '@mdx-js/mdx';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeShiki from '@shikijs/rehype';

import {
  Callout,
  ScamExample,
  FAQ,
  HowTo,
  ClaimReview,
} from '@/components/blog';

const components = {
  Callout,
  ScamExample,
  FAQ,
  HowTo,
  ClaimReview,
};

const mdxOptions: CompileOptions = {
  remarkPlugins: [remarkGfm],
  rehypePlugins: [
    rehypeSlug,
    [rehypeAutolinkHeadings, { behavior: 'wrap' }],
    [rehypeShiki, { themes: { light: 'github-light', dark: 'github-dark' } }],
  ],
};

export async function compileMDX(
  source: string,
  extraComponents?: Record<string, React.ComponentType<unknown>>,
): Promise<{ content: React.ReactNode }> {
  const merged = { ...components, ...extraComponents };
  const result = await compileMDXRemote({
    source,
    components: merged,
    options: { mdxOptions },
  });
  return { content: result.content };
}

export function PostContent({ source }: { source: string }) {
  return (
    <MDXRemote
      source={source}
      components={components}
      options={{ mdxOptions }}
    />
  );
}
