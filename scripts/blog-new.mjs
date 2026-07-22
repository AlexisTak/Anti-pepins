#!/usr/bin/env node
// scripts/blog-new.mjs
// Scaffolds a new MDX blog post with a valid frontmatter template.
// Usage: npm run blog:new -- mon-nouvel-article

import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const slug = process.argv[2];

if (!slug) {
  console.error('Usage: npm run blog:new -- <slug>');
  process.exit(1);
}

if (!/^[a-z0-9-]+$/.test(slug)) {
  console.error(`Invalid slug "${slug}". Use only lowercase letters, numbers and hyphens.`);
  process.exit(1);
}

const filePath = join('content', 'blog', `${slug}.mdx`);

if (existsSync(filePath) && process.argv[3] !== '--force') {
  console.error(`File already exists: ${filePath}. Pass --force to overwrite.`);
  process.exit(1);
}

const now = new Date().toISOString();

const template = `---
title: Titre de l'article (120 caractères max)
excerpt: Rédigez un résumé accrocheur de 40 à 280 caractères qui apparaîtra dans les moteurs de recherche et les cartes de partage.
datePublished: '${now}'
# dateModified: '${now}'
author: alexis
categories:
  - premiers-pas
tags:
  - arnaque
aiSummary:
  tldr: Résumez l'article en une phrase claire et actionable de 20 à 280 caractères.
  bullets:
    - Premier point clé à retenir pour le lecteur.
    - Deuxième point clé à retenir pour le lecteur.
    - Troisième point clé à retenir pour le lecteur.
  faq:
    - q: Posez ici une question fréquente du lecteur ?
      a: Donnez une réponse concise et utile entre 10 et 500 caractères.
# seo:
#   title: Titre SEO optionnel (70 caractères max)
#   description: Description SEO optionnelle (40–200 caractères)
#   canonical: https://anti-pepins.biscuits-ia.com/blog/${slug}
#   noindex: false
# social:
#   ogImage: /images/blog/${slug}.png
#   twitterCard: summary_large_image
# claimReview:
#   claim: "L'affirmation factuelle à vérifier, sur au moins 10 caractères."
#   verdict: "False"
#   claimReviewedPublisher: "Nom de l'éditeur de l'affirmation initiale"
#   claimReviewedUrl: "https://exemple.com/source"
---

Rédigez ici le contenu de l'article en MDX. Utilisez les composants disponibles :
<Callout type="info" title="Pour info">Un encart informatif pour mettre en valeur une précision.</Callout>

<ScamExample
  sender="Nom de l'expéditeur"
  channel="E-mail / SMS / Appel"
  hook="Le message ou la phrase d'accroche utilisée par l'arnaqueur."
  request="Ce que l'escroc demande à la victime."
/>

<FAQ
  question="Une question fréquente ?"
  answer="La réponse, claire et complète."
/>
`;

writeFileSync(filePath, template, 'utf-8');
console.log(`Created ${filePath}`);
console.log(`\nNext steps:`);
console.log(`  1. Edit ${filePath}`);
console.log(`  2. Run: npm run build`);
console.log(`  3. Optional: node scripts/indexnow-submit.mjs`);
