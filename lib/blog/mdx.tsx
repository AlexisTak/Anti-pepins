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
  type JsonLdNode,
} from '@/components/blog';

const components = {
  Callout,
  ScamExample,
};

const mdxOptions: CompileOptions = {
  remarkPlugins: [remarkGfm],
  rehypePlugins: [
    rehypeSlug,
    [rehypeAutolinkHeadings, { behavior: 'wrap' }],
    [rehypeShiki, { theme: 'nord' }],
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

export function PostContent({
  source,
  push,
}: {
  source: string;
  push?: (node: JsonLdNode) => void;
}) {
  const componentsWithPush = {
    ...components,
    FAQ: (props: React.ComponentProps<typeof FAQ>) => (
      <FAQ {...props} push={push} />
    ),
    HowTo: (props: React.ComponentProps<typeof HowTo>) => (
      <HowTo {...props} push={push} />
    ),
    ClaimReview: (props: React.ComponentProps<typeof ClaimReview>) => (
      <ClaimReview {...props} push={push} />
    ),
  };

  return (
    <MDXRemote
      source={source}
      components={componentsWithPush}
      options={{ mdxOptions }}
    />
  );
}
