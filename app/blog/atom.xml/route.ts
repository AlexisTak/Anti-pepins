import { Feed } from 'feed';
import { NextResponse } from 'next/server';
import { getAllPosts, getAuthor } from '@/lib/blog/loader';
import { BASE_URL } from '@/lib/blog/jsonld';

export const dynamic = 'force-static';

export async function GET(): Promise<NextResponse> {
  const posts = getAllPosts();
  const siteUrl = BASE_URL.replace(/\/$/, '');

  const feed = new Feed({
    title: 'Blog Anti-Pépins',
    description: 'Guides pratiques pour repérer et signaler les arnaques en ligne.',
    id: `${siteUrl}/blog`,
    link: `${siteUrl}/blog`,
    language: 'fr-FR',
    image: `${siteUrl}/logo.webp`,
    favicon: `${siteUrl}/favicon.ico`,
    copyright: `© ${new Date().getFullYear()} Anti-Pépins`,
    updated: posts.length > 0 ? new Date(posts[0].frontmatter.datePublished) : new Date(),
    feedLinks: {
      rss: `${siteUrl}/blog/rss.xml`,
      atom: `${siteUrl}/blog/atom.xml`,
    },
  });

  for (const post of posts) {
    const author = getAuthor(post.frontmatter.author);
    const url = `${siteUrl}/blog/${post.slug}`;
    feed.addItem({
      title: post.frontmatter.title,
      id: url,
      link: url,
      description: post.frontmatter.excerpt,
      content: post.content,
      author: author ? [{ name: author.frontmatter.name }] : undefined,
      date: new Date(post.frontmatter.datePublished),
      category: post.frontmatter.categories.map((name) => ({ name })),
    });
  }

  return new NextResponse(feed.atom1(), {
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
    },
  });
}
