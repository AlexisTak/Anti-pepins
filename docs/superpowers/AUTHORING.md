# Guide de rédaction du blog Anti-Pépins

## Créer un article

```bash
npm run blog:new -- mon-nouvel-article
```

Éditez le fichier généré dans `content/blog/mon-nouvel-article.mdx`, puis lancez `npm run build`.

## Frontmatter obligatoire

| Champ | Description | Contraintes |
| --- | --- | --- |
| `title` | Titre de l'article | 1–120 caractères |
| `excerpt` | Résumé SEO/SMO | 40–280 caractères |
| `datePublished` | Date ISO 8601 | `YYYY-MM-DDTHH:mm:ssZ` |
| `author` | ID de l'auteur | doit exister dans `content/authors/` |
| `categories` | Taxonomie principale | 1–3 éléments |
| `tags` | Mots-clés secondaires | 0–8 éléments |
| `aiSummary` | TL;DR + bullets + FAQ | voir schéma ci-dessous |

## Frontmatter optionnel

| Champ | Usage |
| --- | --- |
| `slug` | Par défaut, le nom du fichier sans `.mdx`. |
| `dateModified` | Met à jour le JSON-LD `dateModified` et le sitemap. |
| `cover.src`, `cover.alt`, `cover.credit` | Image d'entête et crédit. |
| `draft: true` | Masqué en production mais visible en dev. |
| `seo.title`, `seo.description`, `seo.canonical`, `seo.noindex` | Contrôles SEO fins. |
| `social.ogImage`, `social.twitterCard` | Override d'image Open Graph. |
| `claimReview` | Fact-checking structuré (ClaimReview). |

## `aiSummary`

```yaml
aiSummary:
  tldr: "Phrase résumé (20–280 caractères)."
  bullets:
    - "Point clé 1."
    - "Point clé 2."
  faq:
    - q: "Question fréquente ?"
      a: "Réponse concise et utile."
```

Les FAQ du résumé sont injectées dans le JSON-LD `FAQPage`.

## Composants MDX disponibles

- `<Callout type="info|warning|success|error" title="Titre">` — encart.
- `<ScamExample sender="" channel="" hook="" request="" />` — exemple d'arnaque.
- `<FAQ question="" answer="" />` — question/answer enrichie en FAQ JSON-LD.
- `<HowTo title="" steps={[{name:"", text:""}]} />` — tutoriel structuré.
- `<ClaimReview claim="" verdict="False" reviewedPublisher="" reviewedUrl="" />` — fact-check.

## Ce qui est généré automatiquement

- **SEO** : `title`, `meta description`, canonical, `robots`, JSON-LD Article + BreadcrumbList.
- **SMO** : OG/Twitter card dynamique via `/api/og/{slug}` (1200×630).
- **SXO** : table des matières sticky, progression de lecture, articles similaires, CTA.
- **AEO** : résumé AI, FAQPage JSON-LD, `/llms.txt`, `/blog/{slug}/md`.
- **Feeds** : `/blog/rss.xml`, `/blog/atom.xml`.
- **Taxonomies** : `/blog/categorie/{cat}`, `/blog/tag/{tag}`, `/blog/auteur/{author}`.
- **Sitemap** : posts, catégories, tags, auteurs, OG, feeds, llms.txt.

## Indexation

Après publication, soumettez le sitemap à IndexNow :

```bash
npm run indexnow
```

## Validation

Avant de pousser :

```bash
npm run lint
npm run build
```
