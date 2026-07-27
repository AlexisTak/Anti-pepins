import { NextResponse } from 'next/server';
import { getAllPosts, getAuthor } from '@/lib/blog/loader';
import { BASE_URL } from '@/lib/blog/jsonld';
import { COCON_PAGES } from '@/lib/seo/cocon';

export const dynamic = 'force-static';

export async function GET(): Promise<NextResponse> {
  const posts = getAllPosts();
  const base = BASE_URL.replace(/\/$/, '');
  const lines: string[] = [];

  // ── H1 obligatoire (spec llmstxt.org) ────────────────────────────────────
  lines.push('# Anti-Pépins');
  lines.push('');
  lines.push(
    '> Plateforme française anti-arnaques : identifier, signaler et prévenir les escroqueries en ligne (phishing, vishing, smishing, arnaques sentimentales, deepfakes, etc.).',
  );
  lines.push('');

  // ── Pages principales ─────────────────────────────────────────────────────
  lines.push('## Pages principales');
  lines.push('');
  lines.push(`- [Accueil](${base})`);
  lines.push(`- [Analyser un message suspect](${base}/analyze)`);
  lines.push(`- [Signaler une arnaque](${base}/report)`);
  lines.push(`- [Témoigner](${base}/temoignage)`);
  lines.push(`- [Contact](${base}/contact)`);
  lines.push(`- [FAQ](${base}/faq)`);
  lines.push(`- [Documentation API mobile](${base}/docs/sdk)`);
  lines.push(`- [Méthode d'analyse et limites](${base}/transparence)`);
  lines.push(`- [Sécurité et protection des données](${base}/securite)`);
  lines.push('');

  // ── Pages piliers ─────────────────────────────────────────────────────────
  // Placées avant les articles : ce sont les réponses de référence, celles
  // qu'un moteur génératif doit citer plutôt qu'un article de détail.
  lines.push('## Vérifier une arnaque — pages de référence');
  lines.push('');
  for (const page of COCON_PAGES) {
    lines.push(`- [${page.h1}](${base}/${page.slug}) — ${page.metaDescription}`);
  }
  lines.push('');

  // ── Blog (index + pagination) ─────────────────────────────────────────────
  lines.push('## Blog');
  lines.push('');
  lines.push(`- [Index du blog (page 1)](${base}/blog)`);
  const totalPages = Math.max(1, Math.ceil(posts.length / 6));
  for (let p = 2; p <= totalPages; p += 1) {
    lines.push(`- [Page ${p}](${base}/blog/page/${p})`);
  }
  lines.push(`- [Flux RSS](${base}/blog/rss.xml)`);
  lines.push(`- [Flux Atom](${base}/blog/atom.xml)`);
  lines.push('');

  // ── Articles ──────────────────────────────────────────────────────────────
  lines.push('## Articles');
  lines.push('');
  for (const post of posts) {
    const author = getAuthor(post.frontmatter.author);
    const url = `${base}/blog/${post.slug}`;
    const mdUrl = `${url}/md`;
    const authorName = author?.frontmatter.name ?? post.frontmatter.author;

    lines.push(`### [${post.frontmatter.title}](${url})`);
    lines.push('');
    lines.push(post.frontmatter.excerpt);
    lines.push('');
    lines.push(`- Auteur : ${authorName}`);
    lines.push(`- Publié : ${post.frontmatter.datePublished}`);
    if (post.frontmatter.dateModified) {
      lines.push(`- Modifié : ${post.frontmatter.dateModified}`);
    }
    lines.push(`- Catégories : ${post.frontmatter.categories.join(', ')}`);
    if (post.frontmatter.tags.length) {
      lines.push(`- Tags : ${post.frontmatter.tags.join(', ')}`);
    }
    lines.push(`- Temps de lecture : ${post.readingTimeMin} min`);
    lines.push(`- Version Markdown : ${mdUrl}`);
    lines.push('');
  }

  // ── Pied de page ──────────────────────────────────────────────────────────
  lines.push('## Métadonnées');
  lines.push('');
  lines.push(`- Langue : fr-FR`);
  lines.push(`- Contact : ${base}/contact`);
  lines.push(`- Source : [Anti-Pépins sur GitHub](https://github.com/AlexisTak/Anti-pepins)`);
  lines.push(`- Dernière mise à jour : ${new Date().toISOString()}`);
  lines.push('');

  return new NextResponse(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
}
