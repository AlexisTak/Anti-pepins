// lib/seo/cocon/__tests__/cocon.test.ts
// Garde-fous éditoriaux : ce qui se dégrade silencieusement quand on ajoute
// une page à la main (slug dupliqué, title trop long, lien interne cassé,
// FAQ vide) est vérifié ici plutôt qu'en recette.

import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  COCON_PAGES,
  buildCoconJsonLd,
  buildCoconMetadata,
  getCoconPage,
  requireCoconPage,
} from '..';

const REPO_ROOT = path.resolve(__dirname, '../../../..');

describe('registre du cocon', () => {
  it('expose au moins les onze pages piliers', () => {
    expect(COCON_PAGES.length).toBeGreaterThanOrEqual(11);
  });

  it('n’a aucun slug dupliqué', () => {
    const slugs = COCON_PAGES.map((page) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('n’a aucun H1 dupliqué', () => {
    const titles = COCON_PAGES.map((page) => page.h1);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('déclare une route Next.js pour chaque slug', () => {
    for (const page of COCON_PAGES) {
      const route = path.join(REPO_ROOT, 'app', page.slug, 'page.tsx');
      expect(existsSync(route)).toBe(true);
    }
  });

  it('lève une erreur explicite sur un slug inconnu', () => {
    expect(getCoconPage('slug-inexistant')).toBeUndefined();
    expect(() => requireCoconPage('slug-inexistant')).toThrow(/slug-inexistant/);
  });
});

describe.each(COCON_PAGES.map((page) => [page.slug, page] as const))(
  'page « %s »',
  (_slug, page) => {
    it('a un slug en minuscules sans accent ni slash', () => {
      expect(page.slug).toMatch(/^[a-z0-9-]+$/);
    });

    it('a un title compatible SERP (30–70 caractères, suffixe compris)', () => {
      const full = `${page.metaTitle} | Anti-Pépins`;
      expect(full.length).toBeGreaterThanOrEqual(30);
      expect(full.length).toBeLessThanOrEqual(70);
    });

    it('a une meta description de 110 à 165 caractères', () => {
      expect(page.metaDescription.length).toBeGreaterThanOrEqual(110);
      expect(page.metaDescription.length).toBeLessThanOrEqual(165);
    });

    it('a du contenu réel dans chaque section', () => {
      expect(page.intro.length).toBeGreaterThan(300);
      expect(page.pedagogy.paragraphs.length).toBeGreaterThanOrEqual(2);
      expect(page.signals.length).toBeGreaterThanOrEqual(4);
      expect(page.examples.length).toBeGreaterThanOrEqual(2);
      expect(page.steps.length).toBeGreaterThanOrEqual(4);
      expect(page.faq.length).toBeGreaterThanOrEqual(5);
      expect(page.related.length).toBeGreaterThanOrEqual(4);
    });

    it('a une date de relecture au format ISO', () => {
      expect(page.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('ne pointe que vers des liens internes existants', () => {
      for (const link of page.related) {
        expect(link.href.startsWith('/')).toBe(true);
        expect(link.href).not.toBe(`/${page.slug}`); // pas d'auto-référence

        // Une route Next.js, un article MDX ou un guide statique doivent exister.
        const asRoute = path.join(REPO_ROOT, 'app', link.href, 'page.tsx');
        const blogMatch = /^\/blog\/([a-z0-9-]+)$/.exec(link.href);
        const guideMatch = /^\/resources\/([a-z0-9-]+)$/.exec(link.href);

        const exists =
          existsSync(asRoute) ||
          (blogMatch !== null &&
            existsSync(path.join(REPO_ROOT, 'content/blog', `${blogMatch[1]}.mdx`))) ||
          guideMatch !== null;

        expect(exists).toBe(true);
      }
    });

    it('produit une metadata canonique absolue', () => {
      const metadata = buildCoconMetadata(page);
      expect(metadata.alternates?.canonical).toBe(
        `https://anti-pepins.biscuits-ia.com/${page.slug}`,
      );
    });

    it('produit un graphe JSON-LD complet et rattaché au WebSite', () => {
      const graph = buildCoconJsonLd(page) as {
        '@graph': Array<Record<string, unknown>>;
      };
      const types = graph['@graph'].map((node) => node['@type']);
      expect(types).toEqual(['WebPage', 'BreadcrumbList', 'FAQPage', 'HowTo']);

      const webPage = graph['@graph'][0];
      expect(webPage.isPartOf).toEqual({
        '@id': 'https://anti-pepins.biscuits-ia.com#website',
      });

      const faq = graph['@graph'][2] as { mainEntity: unknown[] };
      expect(faq.mainEntity).toHaveLength(page.faq.length);
    });
  },
);
