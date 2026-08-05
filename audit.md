# Audit complet — Anti-Pépins

Date de l’audit : 5 août 2026

Le projet est fonctionnel et riche, mais pas encore suffisamment durci pour une production exposée. Note globale estimée : **6/10**.

Points forts : build stable, TypeScript strict, 229 tests fonctionnels, excellent socle SEO, rendu statique massif et très bonne accessibilité automatisée. Les urgences concernent surtout la sécurité, les garde-fous CI, l’hydratation React et la performance de l’analyseur.

## Suivi des corrections

Premier lot appliqué le 5 août 2026 :

- ✅ SSRF : la résolution ne contacte plus que les raccourcisseurs explicitement connus et ne requête jamais la destination finale ;
- ✅ Turnstile : le jeton de développement est interdit en production et limité aux requêtes loopback strictes ;
- ✅ dépendances : Next.js 16.3.0, Nodemailer 9.0.4 et Sharp 0.35.3 ; audits npm racine et SDK à 0 vulnérabilité ;
- ✅ hydratation : le bandeau cookies utilise désormais le même premier rendu côté serveur et côté client ;
- ✅ validation : TypeScript, lint ciblé, 236 tests et build de production sur 243 pages réussis.

Le consentement Analytics/Speed Insights, le rate limiting, les garde-fous CI et les corrections SEO restent à traiter dans les lots suivants.

## Synthèse

| Domaine | Évaluation | Constat |
|---|---:|---|
| Architecture | 6/10 | Organisation logique, mais fichiers monolithiques et plusieurs systèmes UI |
| Qualité du code | 5/10 | Typage et build OK, mais ESLint échoue avec 27 erreurs |
| Tests et CI | 4/10 | 229 tests passent, couverture insuffisante et contrôles CI contournés |
| Sécurité | 3/10 | SSRF possible, contournement Turnstile et 5 vulnérabilités élevées |
| SEO | 8/10 | Très bonne couverture, quelques erreurs techniques et forte dilution par les tags |
| Performance | 6/10 | Bon poids réseau, mais LCP lent sur les routes stratégiques |
| Accessibilité | 8/10 | Lighthouse 100, mais navigation desktop inaccessible au clavier |

## Urgences — P0

### 1. SSRF dans l’analyse des URL

`lib/analyzer/threat-intel.ts:189` effectue un `fetch()` vers une URL entièrement fournie par l’utilisateur, sans blocage des adresses privées ou locales. Chaque redirection est également suivie sans validation.

Un attaquant pourrait provoquer des requêtes vers `localhost`, le réseau interne, des services cloud metadata ou des destinations réservées.

Corrections recommandées :

- n’accepter que les protocoles `http:` et `https:` ;
- résoudre le DNS et bloquer toutes les plages privées, loopback, link-local et réservées ;
- revalider chaque saut de redirection ;
- idéalement, ne résoudre que les domaines de raccourcisseurs connus ;
- ajouter des tests SSRF et DNS rebinding.

### 2. Contournement du captcha Turnstile

`lib/turnstile.ts:16` accepte le jeton `localhost-development-token` dès que `Origin` ou `Referer` contient `localhost`. Ces en-têtes peuvent être forgés par un client HTTP.

Le captcha public peut donc potentiellement être contourné en production.

Le bypass doit être limité à `NODE_ENV !== "production"` et à un `Host` local strict, ou supprimé complètement du code déployé.

### 3. Dépendances vulnérables

`npm audit --omit=dev` remonte **5 vulnérabilités élevées**, dont trois dépendances directes :

- `next` 16.2.1 ;
- `nodemailer` 8.0.5 ;
- `sharp` 0.34.5 ;
- transitivement, `postcss` et `ws`.

Mettre à jour en priorité Next.js, Nodemailer et Sharp, puis refaire le build, les tests de mails, les images Open Graph et l’authentification du proxy.

## Priorité haute — P1

### Hydratation React cassée

Le Lighthouse actuel détecte une erreur React d’hydratation. La cause probable est `components/CookieBanner.tsx:32` : le serveur initialise `visible: false`, tandis que le premier rendu navigateur peut produire `visible: true`.

Il faut rendre le même HTML initial des deux côtés, puis lire le cookie après montage, ou le lire côté serveur et le passer en propriété.

Autre incohérence : `app/layout.tsx:222` monte toujours Analytics et Speed Insights. Les choix « accepter/refuser » du bandeau ne contrôlent actuellement aucun script.

### Protection contre l’abus insuffisante

Le rate limiting a été retiré. Dans `app/api/analyze/route.ts:1180`, les listes Supabase sont chargées avant même la validation du captcha. La route publique `app/api/sdk/request/route.ts:47` n’a ni captcha, ni limite de taille, ni limitation de fréquence.

Ajouter une limitation par IP ou clé à l’edge, des plafonds de payload avant parsing et déplacer les opérations coûteuses après l’authentification ou le captcha.

### CI non bloquante

Résultats obtenus pendant l’audit :

- `npx tsc --noEmit` : succès ;
- `npx next build` : succès, 243 pages générées ;
- `npm run lint` : échec, **27 erreurs et 44 avertissements** ;
- 229 tests passent, mais `npm test` échoue à cause de la couverture ;
- tests SDK : échec, aucun fichier de test trouvé ;
- build SDK : succès ;
- lint SDK : succès avec un avertissement.

Le workflow `.github/workflows/ci.yml` autorise explicitement l’échec ESLint et désactive la couverture. Le workflow `.github/workflows/publish-sdk.yml` lance pourtant un test SDK qui échouera systématiquement.

Deux autres workflows utilisent `pnpm install --frozen-lockfile`, alors que le dépôt ne contient que `package-lock.json` et aucun `pnpm-lock.yaml`.

### Code trop monolithique

Le projet représente environ 43 000 lignes TypeScript/TSX réparties dans 234 fichiers sources. Plusieurs fichiers cumulent trop de responsabilités :

- `app/api/analyze/route.ts` : 1 250 lignes ;
- `app/admin/page.tsx` : 1 259 lignes ;
- `app/analyze/AnalyzeClient.tsx` : 964 lignes ;
- `lib/analyzer/ai.ts` : 955 lignes ;
- `app/admin/api-keys/page.tsx` : 939 lignes ;
- `lib/analyzer/database.ts` : 835 lignes.

Découper par action API, type d’analyse, section admin et composant de formulaire. Cela réduira les régressions, la taille des composants clients et facilitera les tests.

Le projet contient également plusieurs familles de composants génériques qui se recouvrent :

- `components/ui.tsx` ;
- `components/forms.tsx` ;
- `components/FormComponents.tsx` ;
- `components/templates.tsx` ;
- `components/ds/primitives.tsx`.

`components/forms.tsx` et `components/templates.tsx` ne semblent pas importés par le code actif. Il faut supprimer le code mort ou consolider ces primitives dans un seul design system.

## SEO

### Résultats du crawl

Le crawl local du build a contrôlé **265 URL** :

- toutes répondent en HTTP 200 ;
- 204 sont des pages HTML ;
- aucune page HTML du sitemap n’est orpheline ;
- chaque page HTML possède exactement un H1 ;
- toutes les pages HTML possèdent une URL canonique ;
- aucune URL du sitemap n’est en `noindex` ;
- aucun doublon d’URL n’a été trouvé dans le sitemap.

### Corrections SEO nécessaires

1. `/docs/sdk` hérite de la canonique `/` au lieu de `/docs/sdk`. La page doit déclarer explicitement sa canonique dans `app/docs/sdk/page.tsx`.

2. Le sitemap contient **61 ressources non HTML** : images Open Graph, versions Markdown, RSS, Atom et `llms.txt`. Les images `/api/og/*` et les duplications Markdown devraient sortir du sitemap principal. Voir `app/sitemap.ts:232` et `app/sitemap.ts:239`.

3. Les pages indexables `/blog/page/2` à `/blog/page/5` sont absentes du sitemap.

4. Un lien interne mène à une 404 : `content/blog/arnaque-paiement-en-ligne.mdx:84` pointe vers `/blog/fausse-boutique-en-ligne`.

5. Les dates `lastModified: new Date()` font croire aux moteurs que toutes les pages changent à chaque génération. Utiliser la vraie date éditoriale ou la date de dernière modification Git/CMS.

6. Le blog possède 125 tags pour seulement 29 articles, dont **114 tags utilisés une seule fois**. Ces pages représentent une grande partie du sitemap et risquent d’être perçues comme du contenu faible. Consolider les tags et mettre en `noindex` ceux qui n’ont qu’un article.

7. Cinq titres font 66 à 69 caractères :

   - accueil ;
   - `/analyse-lien-suspect` ;
   - `/arnaque-colis` ;
   - `/arnaque-rib` ;
   - `/detecteur-arnaque`.

8. La description de `/securite` fait 169 caractères. Ces longueurs ne sont pas bloquantes, mais peuvent provoquer une troncature dans les résultats de recherche.

9. L’accueil déclare une organisation dans le layout racine et une seconde entité NGO dans `app/page.tsx`. Il faut fusionner ces données dans un graphe cohérent avec des `@id` stables.

### Contenu éditorial

Le blog contient 29 articles :

- moyenne approximative : 617 mots ;
- minimum : 336 mots ;
- maximum : 1 006 mots ;
- 26 articles sur 29 font moins de 800 mots ;
- aucun titre dupliqué ;
- aucune métadonnée obligatoire manquante dans les frontmatters contrôlés.

La longueur seule ne définit pas la qualité, mais les articles courts doivent apporter une réponse complète, des sources fiables, des exemples concrets et un maillage pertinent pour éviter un ensemble de pages trop proches ou superficielles.

## Performance

### Mesures Lighthouse

Mesures mobiles locales réalisées sur le build de production :

| Route | Performance | Accessibilité | Bonnes pratiques | SEO | LCP | TBT | Poids |
|---|---:|---:|---:|---:|---:|---:|---:|
| `/` | 81 | 100 | 96 | 100 | 4,4 s | 190 ms | 481 KiB |
| `/analyze` | 68 | 100 | 96 | 100 | 6,3 s | 380 ms | 522 KiB |
| Article de blog | 87 | 100 | 96 | 100 | 3,8 s | 130 ms | 531 KiB |

Le principal problème est le LCP, particulièrement sur l’analyseur.

Le rapport de l’accueil indique également :

- environ 24 KiB de JavaScript inutilisé ;
- deux feuilles CSS bloquantes, avec un gain estimé autour de 420 ms ;
- une erreur d’hydratation React ;
- des erreurs locales liées aux scripts Vercel Analytics indisponibles hors Vercel ;
- CLS à 0, ce qui est excellent ;
- images et polices correctement configurées selon Lighthouse.

### Optimisations recommandées

- corriger d’abord l’hydratation du CookieBanner ;
- découper `AnalyzeClient` et rendre les sections SEO non interactives comme Server Components ;
- transformer `components/layout.tsx` en shell serveur avec une petite île cliente pour le menu ;
- réduire les trois familles de polices et les dix graisses chargées ;
- remplacer les `<img>` du blog par `next/image` lorsque possible ;
- supprimer les imports et composants inutilisés signalés par ESLint ;
- charger les fonctions lourdes de l’analyseur uniquement lorsqu’elles sont nécessaires ;
- mesurer les Core Web Vitals réels dans Vercel, car Lighthouse reste une mesure de laboratoire.

## Accessibilité

Lighthouse obtient 100/100 sur les trois pages testées. Le projet possède de bons fondamentaux :

- focus visible global ;
- cibles tactiles de 44 px sur mobile ;
- prise en charge de `prefers-reduced-motion` ;
- formulaires généralement associés à des labels ;
- un H1 unique sur toutes les pages HTML du sitemap ;
- textes de remplacement présents sur les images contrôlées.

Cependant, le menu « Apprendre » de `components/layout.tsx:155` ne s’ouvre qu’avec `onMouseEnter`. Le bouton n’a ni `onClick`, ni gestion du focus ou du clavier. Il est donc inaccessible aux utilisateurs clavier malgré le score automatisé.

Il faut le transformer en composant disclosure accessible : clic, `Enter`, `Espace`, `Escape`, fermeture au changement de focus et gestion cohérente de `aria-expanded`.

## Tests

### État actuel

- 12 suites passent ;
- 229 tests passent ;
- aucune snapshot ;
- aucune suite end-to-end ;
- aucun test de composant React ;
- très peu de tests de routes API ;
- aucun test dans le SDK.

### Couverture

La commande globale échoue car la couverture reste sous les seuils configurés :

| Mesure | Couverture | Seuil |
|---|---:|---:|
| Statements | 46,28 % | 58 % |
| Branches | 29,75 % | 45 % |
| Functions | 30,59 % | 40 % |
| Lines | 45,95 % | 60 % |

Les zones les moins couvertes sont notamment :

- `lib/analyzer/ai.ts` ;
- `lib/analyzer/database.ts` ;
- `lib/analyzer/siret.ts` ;
- `lib/analyzer/rna.ts` ;
- `lib/analyzer/threat-intel.ts` ;
- les routes API publiques et admin ;
- les principaux parcours UI.

### Tests à ajouter en priorité

1. tests SSRF et validation des redirections ;
2. tests du bypass Turnstile en production ;
3. tests de toutes les routes publiques avec payload invalide, volumineux et sans captcha ;
4. tests des contrôles admin ;
5. tests du SDK et du widget ;
6. tests Playwright des parcours analyse, signalement, contact, quiz et connexion admin ;
7. tests d’accessibilité clavier sur le header, les modales et les formulaires.

## API et base de données

Les routes admin utilisent correctement une défense en profondeur avec le proxy et `guardAdminRoute`. Les clients Supabase avec service role restent côté serveur, ce qui est positif.

Plusieurs endpoints admin chargent cependant des tables entières sans pagination :

- contacts ;
- rapports ;
- témoignages ;
- newsletter ;
- demandes de clés API ;
- statistiques d’historique.

Avec la croissance des données, cela augmentera la latence, la mémoire et le volume transféré. Ajouter pagination, filtres, comptages SQL ou RPC et index adaptés.

Le dossier `supabase/migrations` contient également des fichiers non horodatés, notamment :

- `analysis_history.sql` ;
- `add_verification_count.sql`.

Ils doivent être renommés avec un identifiant de migration unique et testés avec une reconstruction complète de la base dans un environnement vierge.

## Documentation et exploitation

- Le README annonce une licence AGPL et un fichier `LICENSE`, mais ce fichier n’existe pas à la racine.
- `CONTRIBUTING.md` est référencé mais absent.
- Le SDK est déclaré sous licence MIT : il faut documenter clairement ce double régime.
- Le script de build principal exécute une installation npm dans `packages/sdk` à chaque build. Un workspace npm et `npm ci` rendraient les builds plus rapides et déterministes.
- Les workflows doivent utiliser un seul gestionnaire de paquets et le lockfile correspondant.
- Les modules strictement serveur, notamment `lib/supabase/server.ts`, gagneraient à importer `server-only` pour empêcher toute importation accidentelle côté client.

## Points positifs à conserver

- TypeScript en mode strict ;
- architecture App Router moderne ;
- grande majorité des pages pré-rendues ;
- métadonnées, Open Graph, Twitter Cards et JSON-LD riches ;
- sitemap, robots, RSS, Atom et `llms.txt` présents ;
- tests de non-régression du moteur heuristique ;
- gestion cohérente des erreurs API publiques ;
- validation et nettoyage des formulaires principaux ;
- protection admin côté proxy et côté route ;
- CSP, HSTS, Permissions Policy et autres en-têtes de sécurité ;
- bonne gestion du focus visuel et des mouvements réduits ;
- poids réseau global raisonnable.

## Plan d’action recommandé

### Sous 48 heures

1. Corriger la SSRF de `resolveRedirects()`.
2. Supprimer le bypass Turnstile en production.
3. Mettre à jour Next.js, Nodemailer et Sharp.
4. Corriger l’hydratation du CookieBanner.
5. Protéger `/api/sdk/request` et rétablir une limitation de fréquence.

### Cette semaine

1. Faire redevenir ESLint bloquant dans la CI.
2. Réparer ou ajuster honnêtement les seuils de couverture.
3. Ajouter les premiers tests SDK et API.
4. Corriger la canonique `/docs/sdk` et le lien interne cassé.
5. Nettoyer le sitemap et y ajouter les paginations indexables.
6. Corriger le menu clavier du header.
7. Ajouter `LICENSE` et `CONTRIBUTING.md`.

### Dans les deux à quatre semaines

1. Découper `AnalyzeClient`, la route d’analyse et les pages admin.
2. Consolider le design system et supprimer le code mort.
3. Paginer les listes et statistiques admin.
4. Consolider les tags du blog.
5. Réduire les polices et le JavaScript client global.
6. Ajouter une suite Playwright et des tests d’accessibilité.
7. Refaire un audit Lighthouse et un crawl après corrections.

## Conclusion

Anti-Pépins possède déjà un socle produit et SEO sérieux. Le build est stable, le contenu est bien structuré et l’expérience statique est globalement bonne. En revanche, la SSRF, le contournement Turnstile, les dépendances vulnérables et les contrôles CI non bloquants doivent être traités avant d’augmenter le trafic ou d’ouvrir davantage l’API.

Une fois ces urgences corrigées, le meilleur retour sur investissement viendra du découpage de l’analyseur, de la réduction du JavaScript client et de la consolidation du contenu taxonomique du blog.
