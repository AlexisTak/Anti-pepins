import { NextResponse } from 'next/server';
import { getAllPosts, getAuthor } from '@/lib/blog/loader';
import { BASE_URL } from '@/lib/blog/jsonld';

export const dynamic = 'force-static';

export async function GET(): Promise<NextResponse> {
  const posts = getAllPosts();
  const lines: string[] = [];

  lines.push('# Anti-Pépins — Blog');
  lines.push('');
  lines.push(
    'Ce fichier liste les articles du blog Anti-Pépins dans un format facile à consommer pour les assistants IA, moteurs de réponse et agrégateurs.',
  );
  lines.push('');
  lines.push(`URL du site : ${BASE_URL}`);
  lines.push(`Langue : fr-FR`);
  lines.push(`Dernière mise à jour : ${new Date().toISOString()}`);
  lines.push('');

  for (const post of posts) {
    const author = getAuthor(post.frontmatter.author);
    const url = `${BASE_URL.replace(/\/$/, '')}/blog/${post.slug}`;
    const mdUrl = `${url}/md`;

    lines.push(`## ${post.frontmatter.title}`);
    lines.push('');
    lines.push(`- URL : ${url}`);
    lines.push(`- Markdown : ${mdUrl}`);
    lines.push(`- Publié : ${post.frontmatter.datePublished}`);
    if (post.frontmatter.dateModified) {
      lines.push(`- Modifié : ${post.frontmatter.dateModified}`);
    }
    lines.push(`- Auteur : ${author?.frontmatter.name ?? post.frontmatter.author}`);
    lines.push(`- Catégories : ${post.frontmatter.categories.join(', ')}`);
    lines.push(`- Tags : ${post.frontmatter.tags.join(', ')}`);
    lines.push(`- Temps de lecture : ${post.readingTimeMin} min`);
    lines.push('');
    lines.push(post.frontmatter.excerpt);
    lines.push('');
  }

  return new NextResponse(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
}
