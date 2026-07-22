import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllPosts, getPostBySlug, getAuthor } from '@/lib/blog/loader';
import { PostContent } from '@/lib/blog/mdx';
import { JsonLdProvider, JsonLdScript } from '@/components/blog/JsonLd';
import { PostHeader } from '@/components/blog/PostHeader';
import { AISummary } from '@/components/blog/AISummary';
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  buildSpeakableJsonLd,
  buildClaimReviewJsonLd,
  BASE_URL,
} from '@/lib/blog/jsonld';
import { createJsonLdCollector } from '@/lib/blog/jsonld-collector';

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  const fm = post.frontmatter;
  const titleBase = fm.seo.title ?? fm.title;
  const title = titleBase;
  const description = fm.seo.description ?? fm.excerpt;
  const url = `${BASE_URL.replace(/\/$/, '')}/blog/${slug}`;
  const canonical = fm.seo.canonical ?? url;
  const noindex =
    fm.seo.noindex || (fm.draft && process.env.NODE_ENV === 'production');

  return {
    title,
    description,
    alternates: { canonical },
    robots: noindex
      ? { index: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            'max-snippet': -1,
            'max-image-preview': 'large',
            'max-video-preview': -1,
          },
        },
    openGraph: {
      url,
      title,
      description,
      type: 'article',
      publishedTime: fm.datePublished,
      modifiedTime: fm.dateModified ?? fm.datePublished,
      authors: [fm.author],
      section: fm.categories[0],
      tags: fm.tags,
      locale: 'fr_FR',
      siteName: 'Anti-Pepins',
      images: [
        {
          url: `${BASE_URL.replace(/\/$/, '')}/api/og/${slug}`,
          width: 1200,
          height: 630,
          alt: titleBase,
        },
      ],
    },
    twitter: {
      card: fm.social.twitterCard ?? 'summary_large_image',
      title,
      description,
      images: [`${BASE_URL.replace(/\/$/, '')}/api/og/${slug}`],
    },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<React.ReactElement> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post || (post.frontmatter.draft && process.env.NODE_ENV === 'production')) {
    notFound();
  }

  const author = getAuthor(post.frontmatter.author);
  if (!author) {
    notFound();
  }

  const claimReviewNode = buildClaimReviewJsonLd(post);
  const initialNodes = [
    buildArticleJsonLd(post, author, post.frontmatter.cover?.src),
    buildBreadcrumbJsonLd(slug, post.frontmatter.categories[0], post.frontmatter.title),
    buildSpeakableJsonLd(
      '.post-prose > p:first-of-type, .post-prose > h2:nth-of-type(1)',
    ),
    ...(claimReviewNode ? [claimReviewNode] : []),
  ];
  const collector = createJsonLdCollector(initialNodes);

  return (
    <JsonLdProvider>
      <main className="mx-auto max-w-7xl px-4 py-12 lg:grid lg:grid-cols-[1fr_280px] lg:gap-12">
        <article className="post-prose">
          <PostHeader post={post} author={author} />
          <AISummary summary={post.frontmatter.aiSummary} push={collector.push} />
          <PostContent source={post.content} push={collector.push} />
          <JsonLdScript nodes={collector.nodes} />
        </article>
        <aside className="hidden lg:block" aria-label="Compléments">
          {/* TOC rendered later in Task 6 */}
        </aside>
      </main>
    </JsonLdProvider>
  );
}
