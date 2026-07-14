# Anti-Pépins — Audit UX/UI + Refonte V2 + Design System

> Audit réalisé sur le code source réel (`app/`, `components/`, `globals.css`, `tailwind.config.js`) et non sur une simple lecture visuelle.
> Cible : seniors, victimes d'arnaques, grand public non technophile.
> Référentiel : WCAG 2.2 AA · benchmark Stripe / Linear / Proton / Cloudflare / 1Password.

---

# ÉTAPE 1 — Audit UX complet

## 1.1 Problèmes CRITIQUES

### C1 — 35 classes `rounded-*` détruites par un find/replace

**Constat.** Partout dans le code on trouve `bg-white  -2xl`, `px-6 py-3  -lg`, `w-8 h-8  -full`. Le préfixe `rounded` a été supprimé, laissant un token invalide que Tailwind ignore silencieusement.

Fichiers touchés : `app/page.tsx` (3), `app/not-found.tsx` (3), `app/support/page.tsx` (5), `components/CookieBanner.tsx` (10), `components/ErrorBoundary.tsx` (4), `components/forms.tsx` (1), `components/templates.tsx` (8), `components/ui.tsx` (2).

**Pourquoi c'est un problème.** Le design *prévu* était arrondi (cartes 2xl, pastilles `rounded-full`, boutons `rounded-lg`). Le design *rendu* est entièrement à angles droits — y compris les pastilles de numéro d'étape et les avatars, qui apparaissent en carrés. Ce n'est pas une décision esthétique, c'est un artefact.

**Impact UX.** Incohérence visuelle sur toute la home (certaines cartes ont `rounded-2xl` intact, d'autres non → le site paraît "cassé"), pastilles carrées illisibles comme badges, perception d'amateurisme immédiate. C'est le premier signal de non-professionnalisme que perçoit un utilisateur.

**Priorité : Critique.** **Solution :** correction mécanique (`  -2xl` → ` rounded-2xl`), puis suppression du radius arbitraire au profit des tokens du design system (§ Étape 3).

---

### C2 — Contraste insuffisant sur les boutons `outline` et `ghost` (échec WCAG 1.4.3)

**Constat.** `components/ui.tsx` : `outline` et `ghost` utilisent `text-primary-500` = `#f59528` sur fond blanc.

| Couleur | Fond | Ratio | WCAG AA (4.5:1) |
|---|---|---|---|
| `#f59528` (primary-500) | `#ffffff` | **2.16:1** | ❌ Échec |
| `#ea580c` (primary-600) | `#ffffff` | 3.65:1 | ❌ Échec texte normal |
| `#c2410c` (primary-700) | `#ffffff` | 5.42:1 | ✅ |

Or `outline` est le variant du CTA secondaire de la home (« Signaler une arnaque », « Voir tous les témoignages ») et du footer.

**Impact UX.** Le CTA secondaire est illisible pour un senior, un daltonien, ou en plein soleil sur mobile. Sur une plateforme dont la cible principale est *justement* les seniors, c'est disqualifiant.

**Priorité : Critique.** **Solution :** ne jamais utiliser l'orange en dessous de `700` pour du texte. Réserver `500`/`600` aux fonds pleins (avec texte foncé) et aux bordures. Voir la palette V2 (§ Étape 3) qui règle ce problème à la racine en changeant de couleur d'accent.

---

### C3 — Emojis utilisés comme iconographie système (≈ 600 occurrences)

**Constat.** `FEATURES` (🚨📚🔍📖), `HOW_STEPS` (📝🔍📢), `TESTIMONIALS` (👩👨👩‍🦰), `RISK_CONFIG` (✅🟡⚠️🚫🚨), boutons (« 📖 Lire le guide simple »), menu burger (`☰`). `AnalyzeClient.tsx` en contient 285 à lui seul.

**Pourquoi c'est un problème.**
- **Rendu non déterministe** : un emoji s'affiche différemment sur iOS, Android, Windows 10 vs 11. Le 🟡 « risque faible » peut être un cercle plat ou une bille 3D selon la machine.
- **Accessibilité** : ✅ est annoncé « coche blanche lourde » par NVDA quand il n'est pas `aria-hidden`. Les emojis dans les libellés de boutons (`📖 Lire le guide simple`) sont lus intégralement.
- **Crédibilité** : aucun produit du benchmark (Stripe, Proton, 1Password) n'utilise d'emoji dans son interface. Un emoji 🚨 sur un résultat « Très dangereux » infantilise un message qui doit être grave et fiable.

**Impact UX.** Perception « site amateur / bricolé », ce qui est fatal pour une plateforme de cybersécurité : la confiance visuelle **est** la valeur produit.

**Priorité : Critique.** **Solution :** `lucide-react`, jeu d'icônes unique, 24×24, `stroke-width 2`, systématiquement `aria-hidden` + libellé texte.

---

### C4 — Le hero ne dit pas ce qu'est Anti-Pépins

**Constat.** H1 actuel : « Vous avez reçu un message bizarre ? » — puis un logo de 250 px à droite.

**Pourquoi c'est un problème.** La règle des 5 secondes exige de répondre à : *qu'est-ce que c'est / pourquoi vous croire / que dois-je faire*. Ici :
- « message bizarre » est un registre familier qui n'inspire pas la sécurité ;
- rien n'indique qui opère le service avant la 2ᵉ phrase ;
- aucune preuve de fiabilité au-dessus de la ligne de flottaison (pas de RGPD, pas d'hébergement, pas de chiffre) ;
- l'illustration est un **logo**, pas une démonstration du produit. Un logo ne montre pas la valeur.

**Impact UX.** Le visiteur en état de stress (il *vient* de recevoir un SMS suspect) doit deviner. Chute du taux d'analyse.

**Priorité : Critique.** **Solution :** hero « produit-first » (§ Étape 2) : promesse claire + champ d'analyse en position dominante + bandeau de réassurance immédiat + aperçu réel du résultat d'analyse à droite.

---

### C5 — Deux systèmes de design contradictoires cohabitent

**Constat.** Le site mélange **neo-brutalisme** (bordures `border-[3px]`, ombres dures `shadow-[4px_4px_0_0_#d1d5db]`, `uppercase tracking-wide`, translations au hover) et **SaaS moderne doux** (`rounded-2xl`, `shadow-sm`, `border-slate-200`, casse normale).

Exemple sur une même page (`app/page.tsx`) : le CTA final est neo-brutaliste avec ombre dure noire, alors que les cartes témoignages juste au-dessus sont des cartes SaaS classiques `shadow-sm hover:shadow-md`.

**Pourquoi c'est un problème.** Le neo-brutalisme signale « créatif / underground / crypto ». Le SaaS doux signale « institutionnel / fiable ». Les deux ensemble ne signalent rien, sinon l'absence de direction artistique.

**Impact UX.** Aucune identité mémorisable, aucune cohérence entre les pages, coût de maintenance élevé (chaque nouveau composant doit choisir son camp).

**Priorité : Critique.** **Solution :** abandonner le neo-brutalisme. Il est incompatible avec « rassurer une victime d'arnaque de 72 ans ». Direction unique V2 : **Institutional Tech** (§ Étape 2).

---

### C6 — Double source de vérité pour les tokens

**Constat.** `tailwind.config.js` (syntaxe Tailwind v3) coexiste avec `@theme { … }` dans `app/globals.css` (Tailwind v4). En v4, sans directive `@config`, **le fichier JS n'est jamais lu**. Or il définit `gold-500: #f23129` (un rouge) tandis que `@theme` définit `gold-500: #f59e0b` (un ambre).

**Impact UX / DX.** N'importe quel développeur qui lit `tailwind.config.js` pour connaître la palette obtient de **fausses** couleurs. Bombe à retardement.

**Priorité : Critique (dette).** **Solution :** supprimer `tailwind.config.js`, `@theme` devient l'unique source de vérité.

---

## 1.2 Problèmes IMPORTANTS

### I1 — Navigation à 8 entrées, sans hiérarchie

`Accueil · 🔍 Analyse · Quiz · Soutien · Témoignage · À propos · blog · Contact` + un bouton CTA.

Problèmes : un emoji dans un lien de nav ; `blog` en minuscule alors que le reste est capitalisé ; « Soutien » et « Témoignage » sont ambigus (soutien *donné* ou *reçu* ?) ; « Analyse », qui est **le** produit, a le même poids visuel que « Contact » ; le breakpoint mobile est `lg` — donc sur tablette (768–1023 px) tout bascule en burger alors qu'il y a la place.

**Impact.** Loi de Hick : 8 choix indifférenciés = paralysie. Le parcours principal (analyser) se perd.
**Priorité : Important.** **Solution :** nav à 4 entrées + CTA (§ Étape 2).

---

### I2 — Statistiques non sourcées et invérifiables

`+2 400 signalements` · `100 % anonyme` · `IA + règles` · `Biscuits IA`. Ce sont quatre choses de nature différente (une métrique, une promesse, une techno, une marque) présentées dans une grille identique de « chiffres clés ».

**Impact.** « IA + règles » n'est pas une statistique ; le mélange décrédibilise le seul vrai chiffre. Aucune date, aucune source → un utilisateur méfiant (le nôtre, par définition) doute.
**Priorité : Important.** **Solution :** séparer *métriques live* (avec date de mise à jour, tirées de Supabase) et *garanties* (bandeau de confiance distinct).

---

### I3 — CTA en compétition sur la même zone

Le hero propose **trois** actions simultanées : le champ « Analyser » du formulaire, le bouton « Analyser un message suspect », le bouton « Signaler une arnaque ». Les deux premiers font la même chose.

**Impact.** Charge cognitive inutile, dilution du clic. Le bouton « Analyser un message suspect » est redondant avec le champ juste au-dessus.
**Priorité : Important.** **Solution :** un seul CTA primaire (le champ + son bouton), « Signaler » en secondaire textuel.

---

### I4 — Section « débutants » traitée comme une alerte d'erreur

`bg-red-50 border-red-300` + 🆘 pour dire « Vous ne maîtrisez pas l'informatique ? ».

**Impact.** Le rouge = danger dans tout le reste de l'interface (résultat « Dangereux »). L'utiliser pour désigner l'utilisateur novice **stigmatise** : « votre incompétence est une urgence ». Registre condescendant (« Pas de panique ! »).
**Priorité : Important.** **Solution :** surface neutre/bleutée, ton respectueux (« Premier passage ici ? On vous accompagne pas à pas »), et surtout : rendre le parcours principal si simple que cette section devient optionnelle.

---

### I5 — Zéro dark mode, verrouillé en dur

`globals.css` : `/* Force light mode */`. Aucune media query `prefers-color-scheme`.

**Impact.** Un utilisateur qui reçoit un SMS d'arnaque à 23h ouvre le site en pleine lumière. Sur mobile, en dark system, c'est agressif. Attendu par défaut sur tout produit du benchmark.
**Priorité : Important.** **Solution :** tokens sémantiques (§ Étape 3) + `.dark` class + respect de `prefers-color-scheme`.

---

### I6 — `framer-motion` installé, jamais utilisé — et aucun état de chargement soigné

`framer-motion@12` est dans `package.json`, **zéro import** dans le code. `app/analyze/loading.tsx` fait 11 lignes. Aucun skeleton, aucune barre de progression pendant l'analyse (qui appelle Mistral + Safe Browsing + RDAP — donc plusieurs secondes).

**Impact.** L'utilisateur attend devant un écran figé pendant l'appel le plus important du produit. Sans feedback, il croit à un bug et recharge (→ rate limit).
**Priorité : Important.** **Solution :** progression en 3 phases nommées (« Lecture du message » → « Vérification des liens » → « Analyse IA »), skeleton du résultat, révélation animée.

---

### I7 — Cibles tactiles et focus

- Bouton burger : `p-2` autour d'un `text-2xl` ≈ 40 px → sous le minimum 44 px (WCAG 2.5.8).
- `focus:ring-primary-400` = `#fb923c` : anneau orange sur fond blanc, contraste 2.6:1 → échoue WCAG 1.4.11 (3:1 requis pour les indicateurs non textuels).
- Le formulaire hero du `page.tsx` a un `aria-label` sur l'input mais **aucun `<label>`** visible.

**Priorité : Important.** **Solution :** cibles ≥ 44 px, anneau de focus 3 px en couleur dédiée à contraste élevé, labels visibles partout.

---

### I8 — `AnalyzeClient.tsx` : 3 059 lignes dans un seul composant client

Tout le cœur du produit est un fichier monolithique `'use client'`. 285 emojis, `RISK_CONFIG`, `NAME_MATCH_CONFIG`, la logique de formulaire, le rendu du résultat.

**Impact.** Bundle JS énorme sur la page la plus critique → TBT/INP dégradés sur mobile bas de gamme (le téléphone d'un senior). Impossible à maintenir ou à tester visuellement.
**Priorité : Important.** **Solution :** découper en `<AnalyzeForm>` (client) + `<AnalysisResult>` (composants présentiels) + config extraite dans `lib/analyzer/display.ts`.

---

## 1.3 Problèmes MINEURS

| # | Problème | Impact | Solution |
|---|---|---|---|
| M1 | Fautes de casse dans le contenu : « Escroquerie » capitalisé en milieu de phrase, partout (SEO keyword stuffing visible dans l'UI) | Amateurisme perçu, lisibilité | Passer en minuscule ; le SEO ne se fait pas dans la copie visible |
| M2 | `text-slate-500` pour du texte de corps (`StepCard`, sous-titres) = 4.39:1 | Limite AA, échoue sur écran mat | `slate-600` minimum (5.6:1) |
| M3 | `SectionHeader` : `w-15` n'est pas une classe Tailwind valide (pas dans l'échelle) | Le soulignement ne s'affiche pas | `w-16` |
| M4 | Deux boutons flottants (Signaler + Help) empilés en bas à droite, masquant le contenu sur mobile | Occlusion, pouce | Un seul bouton flottant, ou barre d'action mobile |
| M5 | `Image logo.webp` en `priority` 250×250 dans le hero mais sans `sizes` | LCP sous-optimal | Remplacer par une illustration produit optimisée |
| M6 | Line-height body `1.65` global, headings `1.25` — corrects, mais aucune contrainte de `max-width` de ligne sur les paragraphes larges | > 90 caractères/ligne en desktop | `max-w-prose` (65–75 car.) |
| M7 | Aucun `prefers-reduced-motion` malgré les `hover:-translate` partout | Vestibulaire | Media query globale |

---

## 1.4 Scores

| Axe | Score | Justification |
|---|---|---|
| **UI** | **38 / 100** | Deux langages visuels contradictoires, emojis comme icônes, 35 classes cassées, aucun système d'élévation |
| **UX** | **52 / 100** | Le parcours d'analyse *existe* et est le bon ; mais hero flou, 3 CTA concurrents, nav à 8 entrées, aucun feedback pendant l'analyse |
| **Accessibilité** | **44 / 100** | Bases correctes (aria-current, aria-expanded, aria-labelledby, skip nav partiel) mais échecs AA durs : contraste boutons outline, focus ring, cibles < 44 px, emojis lus par les lecteurs d'écran |
| **Responsive** | **58 / 100** | Grilles fluides et mobile-first sur la structure ; mais breakpoint nav à `lg` (tablette dégradée), boutons flottants qui occultent, tableaux de résultat non pensés < 375 px |
| **Performance perçue** | **35 / 100** | Aucun skeleton, aucune progression, monolithe client de 3 059 lignes sur la page produit, `framer-motion` chargé sans usage |
| **Confiance** | **41 / 100** | Le fond est excellent (asso loi 1901, anonyme, gratuit, open source, IA explicable) — **rien de tout ça n'est visible au-dessus de la ligne de flottaison**. Stats non sourcées. Témoignages avec avatars emoji = perçus comme faux |
| **Conversion** | **46 / 100** | Le champ d'analyse en hero est un bon réflexe, mais noyé sous deux boutons redondants, sans preuve sociale ni réassurance à proximité du CTA |
| **GLOBAL** | **45 / 100** | Produit techniquement solide, habillage qui le dessert |

**Diagnostic en une phrase.** Anti-Pépins a un moteur d'analyse sérieux (règles + IA + Safe Browsing + RDAP + feedback loop) enfermé dans une interface qui ressemble à un projet étudiant. **La refonte est un travail de présentation, pas d'ingénierie.**

---

# ÉTAPE 2 — La V2

## 2.1 Direction artistique : « Institutional Tech »

Ce qu'on garde :
- le champ d'analyse en position hero (bonne intuition) ;
- l'architecture de contenu (analyse / signalement / témoignage / quiz / ressources) ;
- la sobriété générale du layout (pas de carrousel, pas de parallaxe).

Ce qu'on jette :
- **tout le neo-brutalisme** (bordures 3 px, ombres dures, uppercase, translations au hover) ;
- **l'orange comme couleur primaire** — l'orange est la couleur du *warning* dans notre propre échelle de risque. Utiliser la couleur du danger comme couleur de marque rend l'échelle de risque illisible ;
- **les emojis** ;
- le logo comme visuel de hero.

Nouvelle identité : **bleu profond institutionnel** (confiance, sécurité, État) + **cyan** (IA, signal) + **échelle de risque intouchable** (vert → ambre → orange → rouge) réservée *exclusivement* aux verdicts. La marque ne doit jamais emprunter une couleur à l'échelle de risque.

> Principe directeur : *« Si un gendarme et une grand-mère regardent la même page, tous deux doivent la trouver crédible. »*

---

## 2.2 Nouvelle navigation

```
┌───────────────────────────────────────────────────────────────────────────┐
│  ▣ Anti-Pépins    Analyser   Signaler   Apprendre   À propos    [Analyser]│
└───────────────────────────────────────────────────────────────────────────┘
```

- **4 entrées** au lieu de 8. `Apprendre` regroupe Quiz + Ressources + FAQ + Guide débutants + Blog (menu déroulant accessible). `À propos` regroupe l'asso, la transparence, le soutien.
- Breakpoint burger à `md` (768 px), pas `lg` : la tablette garde la nav complète.
- Le CTA header est **Analyser**, pas « Signaler » : signaler est un acte altruiste (rare, différé), analyser est l'acte de détresse (fréquent, immédiat). On optimise pour la détresse.
- Bandeau fin permanent au-dessus du header sur mobile : `Urgence ? 17 · Fraude bancaire ? Opposition immédiate` → **on ne fait pas attendre une victime en cours d'arnaque.**

---

## 2.3 Nouvelle homepage — structure

| # | Section | Rôle | Contenu |
|---|---|---|---|
| 0 | **Barre d'urgence** | Sécurité vitale | « Vous êtes en train de perdre de l'argent ? » → numéros d'urgence, 1 clic |
| 1 | **Hero produit** | 5 secondes | H1 + champ d'analyse XXL + 3 puces de réassurance + aperçu réel d'un résultat à droite |
| 2 | **Trust bar** | Crédibilité | Association loi 1901 · Hébergé en France · Aucune donnée revendue · RGPD · Code open source — en icônes + texte, fond neutre |
| 3 | **Comment ça marche** | Compréhension | 3 étapes, timeline horizontale, avec le *vrai* fonctionnement (règles → IA → base communautaire) |
| 4 | **Ce qu'on détecte** | Preuve de compétence | Grille : phishing, faux site marchand, arnaque sentimentale, faux support, usurpation bancaire, colis, crypto |
| 5 | **Métriques live** | Preuve sociale factuelle | 3 chiffres tirés de Supabase + « mis à jour le X » |
| 6 | **Témoignages** | Preuve sociale humaine | Vrais témoignages modérés, initiales dans un cercle (pas d'emoji), type d'arnaque en badge neutre |
| 7 | **Transparence / IA** | Différenciation | « Comment notre IA décide » : encadré expliquant règles + Mistral + Safe Browsing, avec lien vers le code |
| 8 | **Vous n'êtes pas seul** | Aide humaine | Renvoi vers associations spécialisées (le produit ne traite pas les cas individuels — l'assumer ouvertement est un signal de confiance majeur) |
| 9 | **CTA final** | Conversion | Double : « Analyser un message » / « Signaler une arnaque » |
| 10 | **Footer** | Institutionnel | 4 colonnes + mentions asso + statut + contact + accessibilité (niveau déclaré) |

---

## 2.4 Nouveau hero (wireframe)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                                                                              │
│   ◆ Association loi 1901 · Gratuit · Sans inscription                        │
│                                                                              │
│   Ce message est-il une                    ┌────────────────────────────┐    │
│   arnaque ?                                │  ⬤ Analyse terminée        │    │
│                                            │                            │    │
│   Collez un lien, un SMS ou un e-mail.     │   ▰▰▰▰▰▰▰▱▱▱  DANGEREUX    │    │
│   Notre analyse vous répond en 10 secondes.│   Score de risque : 78/100 │    │
│                                            │                            │    │
│   ┌──────────────────────────────┬───────┐ │   ✓ Domaine créé il y a 4j │    │
│   │ Collez ici le message…       │Analyser│ │   ✓ Lien raccourci masqué │    │
│   └──────────────────────────────┴───────┘ │   ✓ Urgence artificielle   │    │
│                                            │                            │    │
│   ✓ Anonyme  ✓ Aucune donnée revendue      │   → Ne cliquez pas.        │    │
│   ✓ Hébergé en France                      └────────────────────────────┘    │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

L'aperçu de droite est **le produit en train de fonctionner**. C'est ce que font Stripe (le code), Linear (le board), 1Password (le coffre). On ne montre pas un logo, on montre le résultat.

---

## 2.5 Nouvelles pages / dashboards

- **`/analyze`** — refonte complète (§ Étape 6).
- **`/analyze/historique`** — historique local (localStorage, pas de compte) des analyses passées, avec possibilité de re-vérifier.
- **`/observatoire`** *(nouveau)* — dashboard public : arnaques en circulation cette semaine, types en hausse, régions touchées. C'est la page qui transforme Anti-Pépins d'outil en **institution**. Données déjà présentes dans Supabase (`reports`).
- **`/transparence`** *(nouveau)* — comment fonctionne l'algorithme, quelles données sont stockées et combien de temps, quel modèle d'IA, quel hébergeur, lien vers le dépôt.
- **`/admin`** — refonte visuelle sur les mêmes primitives (aujourd'hui un panneau séparé et incohérent).

---

# ÉTAPE 3 — Design System

## 3.1 Palette

### Marque

| Token | HEX | Usage | Contraste /blanc |
|---|---|---|---|
| `brand-50` | `#EFF6FF` | Fonds de section, surfaces informatives | — |
| `brand-100` | `#DBEAFE` | Badges, hover sur surfaces | — |
| `brand-200` | `#BFDBFE` | Bordures accentuées | — |
| `brand-300` | `#93C5FD` | Bordures, états désactivés | — |
| `brand-400` | `#60A5FA` | Accents en dark mode | — |
| `brand-500` | `#3B82F6` | Fonds pleins, icônes sur foncé | 3.68:1 |
| `brand-600` | `#2563EB` | **Boutons primaires**, liens | 4.87:1 ✅ |
| `brand-700` | `#1D4ED8` | Hover boutons, texte accentué | 6.55:1 ✅ |
| `brand-800` | `#1E40AF` | Active | 8.59:1 ✅ |
| `brand-900` | `#1E3A8A` | Titres sur fond clair, fond de hero foncé | 10.7:1 ✅ |
| `brand-950` | `#172554` | Surfaces dark, footer institutionnel | 15.6:1 ✅ |

### Accent IA / signal

| Token | HEX | Usage |
|---|---|---|
| `signal-400` | `#22D3EE` | Halo IA, particules, indicateurs live (dark) |
| `signal-500` | `#06B6D4` | Bordure des blocs « analyse IA », curseur de scan |
| `signal-600` | `#0891B2` | Texte « IA » sur fond clair (4.6:1 ✅) |

> Le cyan est **réservé à tout ce qui est produit par l'IA**. Règle d'or : l'utilisateur doit pouvoir distinguer d'un coup d'œil ce qui vient d'une règle déterministe (neutre) de ce qui vient d'un modèle probabiliste (cyan). C'est une exigence de transparence, pas de décoration.

### Échelle de risque — **exclusive, jamais utilisée pour autre chose**

| Niveau | Token | Fond | Bordure | Texte | HEX texte |
|---|---|---|---|---|---|
| Sûr | `risk-safe` | `#ECFDF5` | `#A7F3D0` | `#065F46` | vert, 7.4:1 ✅ |
| Faible | `risk-low` | `#FEFCE8` | `#FDE68A` | `#854D0E` | ambre, 5.9:1 ✅ |
| Suspect | `risk-suspicious` | `#FFF7ED` | `#FDBA74` | `#9A3412` | orange, 6.1:1 ✅ |
| Dangereux | `risk-danger` | `#FEF2F2` | `#FCA5A5` | `#991B1B` | rouge, 7.3:1 ✅ |
| Critique | `risk-critical` | `#7F1D1D` | `#991B1B` | `#FEF2F2` | **inversé** — fond rouge plein, texte blanc, 8.9:1 ✅ |

> **Décision de design importante.** Le niveau *critique* inverse le contraste (fond rouge plein) au lieu d'ajouter une nuance de plus. Un senior ne distingue pas `red-100` de `red-200` ; il distingue un bloc rouge d'un bloc pâle. La gravité doit être perceptible **sans lire**.

### Sémantique

| Rôle | Clair | Foncé |
|---|---|---|
| `success` | `#059669` | `#34D399` |
| `warning` | `#D97706` | `#FBBF24` |
| `danger` | `#DC2626` | `#F87171` |
| `info` | `#2563EB` | `#60A5FA` |

### Surfaces, bordures, fonds

| Token | Light | Dark |
|---|---|---|
| `bg-canvas` | `#FFFFFF` | `#0B1120` |
| `bg-subtle` | `#F8FAFC` | `#0F172A` |
| `bg-muted` | `#F1F5F9` | `#1E293B` |
| `surface` | `#FFFFFF` | `#1E293B` |
| `surface-raised` | `#FFFFFF` | `#273449` |
| `border` | `#E2E8F0` | `#334155` |
| `border-strong` | `#CBD5E1` | `#475569` |
| `text-primary` | `#0F172A` | `#F8FAFC` |
| `text-secondary` | `#475569` | `#CBD5E1` |
| `text-muted` | `#64748B` | `#94A3B8` |
| `focus-ring` | `#2563EB` | `#60A5FA` |

Tous les couples texte/fond ci-dessus passent **AA** ; les couples `text-primary` passent **AAA**.

---

## 3.2 Typographie

**Titres : `Lexend`** — police conçue *spécifiquement* pour réduire la charge de lecture (recherche sur la fluidité de lecture, utilisée en contexte dyslexie). Pour un produit dont les utilisateurs lisent en état de stress, ce n'est pas un choix esthétique mais fonctionnel.
**Corps : `Inter`** — hauteur d'x élevée, chiffres tabulaires, excellent rendu en petites tailles.

> On abandonne `Space Grotesk` (géométrique, « startup crypto ») et `DM Sans` (correct mais sans caractère institutionnel).

| Élément | Font | Taille (mobile → desktop) | Poids | Interlignage | Letter-spacing |
|---|---|---|---|---|---|
| H1 | Lexend | `36px → 56px` | 700 | 1.1 | `-0.02em` |
| H2 | Lexend | `28px → 36px` | 600 | 1.2 | `-0.01em` |
| H3 | Lexend | `20px → 24px` | 600 | 1.3 | `0` |
| H4 | Lexend | `18px` | 600 | 1.4 | `0` |
| Lead | Inter | `18px → 20px` | 400 | 1.6 | `0` |
| Body | Inter | **`17px`** | 400 | 1.65 | `0` |
| Body small | Inter | `15px` | 400 | 1.6 | `0` |
| Caption | Inter | `13px` | 500 | 1.5 | `0.01em` |
| Button | Inter | `16px` (`17px` sur CTA) | 600 | 1 | `0` |
| Label | Inter | `15px` | 600 | 1.4 | `0` |
| Badge | Inter | `13px` | 600 | 1 | `0.02em` |
| Mono / verdict | `JetBrains Mono` | `14px` | 500 | 1.5 | `0` |

> **Body à 17px, pas 16px.** Notre cible médiane a plus de 55 ans. 16px est le minimum absolu ; 17px est le confort. Aucune taille sous **13px** dans toute l'interface. Jamais de texte gris clair sur gris.

---

## 3.3 Espacement — échelle 4pt

| Token | px | Usage |
|---|---|---|
| `space-1` | 4 | Écart icône/texte interne |
| `space-2` | 8 | Padding compact, gap de badges |
| `space-3` | 12 | Padding d'input vertical |
| `space-4` | 16 | Padding de carte compact, gap de grille mobile |
| `space-6` | 24 | **Padding de carte standard**, gap de grille |
| `space-8` | 32 | Écart entre blocs d'une section |
| `space-12` | 48 | Écart titre de section / contenu |
| `space-16` | 64 | Padding vertical de section (mobile) |
| `space-24` | 96 | Padding vertical de section (desktop) |
| `space-32` | 128 | Respiration du hero |

Conteneurs : `max-w-7xl` (1280px) pour les grilles, `max-w-3xl` (768px) pour le texte long, `max-w-prose` (65ch) pour les paragraphes.

---

## 3.4 Radius

| Token | Valeur | Usage |
|---|---|---|
| `radius-xs` | `4px` | Badges, tags |
| `radius-sm` | `6px` | Inputs compacts, checkbox |
| `radius-md` | `8px` | **Boutons, inputs** |
| `radius-lg` | `12px` | Cartes secondaires, alertes |
| `radius-xl` | `16px` | **Cartes principales** |
| `radius-2xl` | `24px` | Panneau de résultat d'analyse, modales |
| `radius-full` | `9999px` | Avatars, pastilles, pilules |

---

## 3.5 Élévation

Ombres **froides** (teintées bleu, pas noir pur) — c'est ce qui distingue une ombre « Stripe » d'une ombre « Bootstrap 2013 ».

```css
--shadow-xs:  0 1px 2px 0 rgb(15 23 42 / 0.04);
--shadow-sm:  0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.04);
--shadow-md:  0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 4px -2px rgb(15 23 42 / 0.04);
--shadow-lg:  0 12px 24px -6px rgb(15 23 42 / 0.10), 0 4px 8px -4px rgb(15 23 42 / 0.05);
--shadow-xl:  0 24px 48px -12px rgb(15 23 42 / 0.14);
--shadow-glow-danger: 0 0 0 1px rgb(220 38 38 / 0.15), 0 8px 24px -6px rgb(220 38 38 / 0.25);
--shadow-glow-ai:     0 0 0 1px rgb(6 182 212 / 0.20), 0 0 24px -4px rgb(6 182 212 / 0.30);
```

Règle : `sm` au repos, `md` au hover, `lg` pour les éléments flottants, `xl` pour les modales. **Une ombre ne remplace jamais une bordure** — en mode clair, chaque carte a `border` *et* `shadow-sm`.

---

## 3.6 Icônes

**`lucide-react`** — 24×24, `stroke-width: 2`, jamais de fill.

Mapping sémantique fixe :

| Concept | Icône |
|---|---|
| Analyser | `ScanSearch` |
| Signaler | `Flag` |
| Sûr | `ShieldCheck` |
| Suspect | `ShieldAlert` |
| Dangereux | `ShieldX` |
| Critique | `OctagonAlert` |
| IA | `Sparkles` |
| Règle déterministe | `Binary` |
| Lien / URL | `Link2` |
| E-mail | `Mail` |
| Téléphone | `Phone` |
| Confidentialité | `Lock` |
| Hébergement France | `MapPin` |
| Open source | `Github` |
| Communauté | `Users` |
| Aide humaine | `LifeBuoy` |

Toutes les icônes décoratives : `aria-hidden="true"`. Toute icône seule dans un bouton : `aria-label` obligatoire.

---

## 3.7 Boutons

| Variant | Repos | Hover | Active | Focus | Disabled | Loading |
|---|---|---|---|---|---|---|
| **Primary** | `bg-brand-600` / texte blanc / `shadow-sm` | `bg-brand-700` | `bg-brand-800` | anneau 3px `brand-600` + offset 2px | `opacity-50`, `cursor-not-allowed` | spinner + texte conservé + `aria-busy` |
| **Secondary** | `bg-slate-100` / `text-slate-900` / `border` | `bg-slate-200` | `bg-slate-300` | idem | idem | idem |
| **Outline** | transparent / `text-brand-700` / `border-brand-300` | `bg-brand-50` | `bg-brand-100` | idem | idem | idem |
| **Ghost** | transparent / `text-slate-700` | `bg-slate-100` | `bg-slate-200` | idem | idem | idem |
| **Danger** | `bg-danger-600` / texte blanc | `bg-danger-700` | `bg-danger-800` | anneau `danger-600` | idem | idem |

Tailles : `sm` 36px · `md` 44px · `lg` 52px · `xl` 60px (CTA hero).
**Aucun bouton sous 44px de hauteur** (WCAG 2.5.8 + doigts de seniors).
Pas de `uppercase`. Pas de translation au hover. Transition `150ms` sur `background-color`, `border-color`, `box-shadow` uniquement — **jamais** sur `transform` pour un élément de layout.

---

## 3.8 Inputs

Base commune : hauteur 48px (`lg` : 56px), `radius-md`, `border` 1.5px, fond `surface`, `text-primary`, placeholder `text-muted`.

| Type | Spécificité |
|---|---|
| **Text** | Compteur de caractères si `maxLength` |
| **Email** | `inputMode="email"`, `autoComplete="email"`, validation au blur (jamais à la frappe) |
| **URL** | `inputMode="url"`, préfixe visuel `Link2`, normalisation `https://` automatique |
| **Téléphone** | `inputMode="tel"`, formatage live via `libphonenumber-js` (déjà installé), indicatif pays en préfixe |
| **SMS / Message** | `<textarea>` auto-resize, 6 lignes min, bouton « Coller depuis le presse-papier » (crucial mobile : un senior ne sait pas faire un appui long) |
| **Upload** | Zone de dépôt + bouton, aperçu de la miniature, taille et type affichés, erreurs explicites (« Cette image fait 12 Mo, la limite est 8 Mo ») |

États : `default` · `focus` (anneau 3px) · `error` (bordure `danger-600` + message **texte** + icône, jamais la couleur seule) · `success` · `disabled` · `readonly`.

Chaque champ a un `<label>` **visible**. Aucun placeholder-as-label.

---

## 3.9 Cartes — 5 variantes

| Variante | Composition | Usage |
|---|---|---|
| **AnalysisCard** | Panneau `radius-2xl`, en-tête avec type détecté, corps = champ, pied = CTA | Formulaire d'analyse |
| **ResultCard** | Bandeau de verdict pleine largeur (couleur de risque) + jauge + liste des signaux + actions | Résultat d'analyse |
| **StatCard** | Chiffre `text-4xl tabular-nums`, label, delta (`↑ +12 % vs semaine dernière`), date de mise à jour | Observatoire, métriques home |
| **CommunityCard** | Avatar à initiales (cercle `brand-100`), nom, ville, badge de type d'arnaque, citation | Témoignages |
| **HistoryCard** | Ligne compacte : icône de type, extrait tronqué, pastille de verdict, date relative, bouton « Re-vérifier » | Historique local |

---

# ÉTAPE 4 — Parcours utilisateur

## 4.1 Les 5 secondes

| Question | Réponse dans la V2 | Où |
|---|---|---|
| **C'est quoi ?** | H1 : « Ce message est-il une arnaque ? » — la question que l'utilisateur se pose déjà. On ne décrit pas le produit, on **formule son problème**. | Hero, ligne 1 |
| **Pourquoi vous croire ?** | Badge au-dessus du H1 : *Association loi 1901 · Gratuit · Sans inscription* + trust bar juste sous le hero (RGPD, France, aucune revente, open source) | Hero, ligne 0 + section 2 |
| **Comment ça marche ?** | L'aperçu du résultat **à droite du hero** montre le produit fini avant même de cliquer | Hero, colonne droite |
| **Que dois-je faire ?** | Un seul champ, un seul bouton, focus automatique dessus au chargement desktop | Hero, centre |

## 4.2 Réduction de la charge cognitive

- **Un objectif par écran.** La home a un seul CTA primaire. La page d'analyse n'a qu'un champ au départ ; les champs de contexte (expéditeur, plateforme, urgence…) sont **repliés** derrière « Améliorer la précision (facultatif) » — aujourd'hui ils sont tous visibles, ce qui donne un formulaire administratif à quelqu'un qui panique.
- **Zéro jargon.** « URL » → « lien ». « Phishing » → « faux message qui imite une entreprise ». Le terme technique reste, entre parenthèses, en second.
- **Pas de compte, jamais.** Aucune inscription n'est requise nulle part. C'est un argument de confiance ET une suppression de friction.

## 4.3 Nombre de clics

| Tâche | Avant | Après |
|---|---|---|
| Analyser un message depuis la home | 2–3 (choisir entre 3 CTA, arriver sur /analyze, choisir le type, coller, valider) | **1** (coller + Entrée depuis la home) |
| Comprendre le verdict | Lecture d'un bloc dense | **0** — le verdict est un bandeau lisible sans lire |
| Signaler après une analyse dangereuse | Retour nav → /report → re-saisir | **1** — bouton « Signaler ce message » pré-rempli avec le contenu analysé |

> **Détection automatique du type.** Aujourd'hui l'utilisateur doit choisir « URL / e-mail / téléphone / message ». `lib/analyzer/extract.ts` sait déjà le faire. Un senior ne doit pas classifier son problème avant de demander de l'aide. **On supprime le sélecteur** : un seul champ, détection automatique, avec un badge « Lien détecté » qui apparaît en direct sous le champ — et une possibilité de correction manuelle si la détection se trompe.

---

# ÉTAPE 5 — Éléments de confiance

| Élément | Emplacement | Formulation |
|---|---|---|
| **Association loi 1901** | Badge au-dessus du H1 + footer + `/about` | « Édité par l'association Biscuits IA (loi 1901) — but non lucratif » |
| **Aucune donnée revendue** | Trust bar (section 2) + sous le champ d'analyse | « Aucune donnée revendue. Jamais. » — phrase courte, ton catégorique |
| **RGPD** | Trust bar + `/transparence` | « Conforme RGPD — vos analyses sont supprimées au bout de 30 jours » (préciser la durée réelle : une promesse vague vaut moins qu'un chiffre) |
| **Hébergement** | Trust bar | « Hébergé en Europe » + nom de l'hébergeur (précis > vague) |
| **IA utilisée** | Sous chaque résultat IA + `/transparence` | « Analyse assistée par Mistral AI (modèle européen) — combinée à 40+ règles de détection » — **nommer le modèle est un acte de transparence rare et fort** |
| **Open source** | Trust bar + footer + `/transparence` | « Code source public » + lien GitHub. Un outil de sécurité fermé demande une confiance aveugle ; un outil ouvert la mérite |
| **Statistiques réelles** | Section 5, tirées de Supabase | 3 chiffres max, chacun avec sa date : « 2 431 signalements · mis à jour le 14 juillet 2026 » |
| **Témoignages** | Section 6 | Modérés (déjà le cas via `temoignages`), initiales + ville, badge de type. **Supprimer les avatars emoji** : ils font paraître les témoignages inventés |
| **Partenaires** | Footer + `/about` | Associations d'aide aux victimes vers lesquelles on redirige. Assumer publiquement « nous ne traitons pas les cas individuels » |
| **FAQ** | `/faq` + accordéon en bas de `/analyze` | Les 5 questions réelles : « Est-ce que vous lisez mes messages ? », « Combien de temps gardez-vous mes données ? », « Puis-je me tromper en vous faisant confiance ? » |
| **Transparence algorithmique** | `/transparence` (nouvelle page) | Le taux d'erreur assumé. Publier « notre analyseur se trompe dans X % des cas, voici pourquoi » est **le signal de confiance le plus puissant possible** pour un outil de sécurité. Aucun concurrent ne le fait |
| **Limites du service** | Sous chaque résultat | « Cette analyse est une aide à la décision, pas une garantie. En cas de doute, ne cliquez pas. » |

---

# ÉTAPE 6 — Refonte de l'affichage du résultat

## 6.1 Architecture visuelle

```
┌───────────────────────────────────────────────────────────────────┐
│  ⛔  DANGEREUX — Ne cliquez pas sur ce lien                        │  ← bandeau pleine largeur, couleur de risque
├───────────────────────────────────────────────────────────────────┤
│                                                                   │
│   Score de risque                       Confiance de l'analyse    │
│   ┌─────────────────────────┐           ┌────────────────────┐    │
│   │ ████████████████░░░░ 78 │           │  Élevée  ●●●○      │    │  ← 2 indicateurs DISTINCTS
│   │ 0 ────────────────  100 │           │  Règles + IA       │    │
│   └─────────────────────────┘           └────────────────────┘    │
│                                                                   │
├───────────────────────────────────────────────────────────────────┤
│   CE QUE NOUS AVONS DÉTECTÉ                                       │
│                                                                   │
│   ⏱  Le domaine a été créé il y a 4 jours          [Règle]        │
│   🔗 Le lien est raccourci et masque sa destination [Règle]        │
│   ✨ Le message crée un sentiment d'urgence         [IA]           │  ← badge de provenance
│   ✨ Le ton imite une communication bancaire        [IA]           │
│                                                                   │
├───────────────────────────────────────────────────────────────────┤
│   POURQUOI                                                        │
│   « Ce message imite une notification de livraison mais le lien   │
│     pointe vers un domaine enregistré il y a 4 jours, sans        │
│     rapport avec le transporteur annoncé. »           ✨ Mistral   │
├───────────────────────────────────────────────────────────────────┤
│   QUE FAIRE MAINTENANT                                            │
│   1 ▸ Ne cliquez sur aucun lien de ce message                     │
│   2 ▸ Supprimez-le                                                │
│   3 ▸ Transférez-le au 33700 (gratuit)         [Copier le numéro] │
│   4 ▸ Si vous avez déjà cliqué → que faire            [Ouvrir]    │  ← parcours de rattrapage
├───────────────────────────────────────────────────────────────────┤
│   [  Signaler cette arnaque  ]   [ Partager ]   [ Nouvelle analyse ]│
└───────────────────────────────────────────────────────────────────┘
```

## 6.2 Décisions clés

**Deux indicateurs, pas un.** Le *score de risque* (« à quel point c'est dangereux ») et la *confiance de l'analyse* (« à quel point nous en sommes sûrs ») sont deux choses différentes qu'aujourd'hui le produit mélange. Un score de 78 avec une confiance faible n'appelle pas la même action qu'un 78 avec une confiance élevée. **Les afficher séparément est une exigence d'honnêteté.**

**Badge de provenance sur chaque signal** — `[Règle]` neutre vs `[IA]` cyan. L'utilisateur voit ce qui est certain (le domaine a *effectivement* 4 jours, c'est un fait RDAP) et ce qui est probabiliste (le ton *semble* urgent). Aucun concurrent ne fait cette distinction. C'est le différenciateur produit de la V2.

**Le verdict se lit sans lire.** Bandeau pleine largeur + icône + couleur + verbe d'action à l'impératif (« Ne cliquez pas »). Un utilisateur en panique ne lit pas un paragraphe.

**Le parcours de rattrapage.** « Si vous avez déjà cliqué » — c'est le cas le plus fréquent et le plus grave, aujourd'hui absent. C'est là que le produit sauve réellement quelqu'un.

**Composants :** jauge SVG animée (`RiskGauge`), timeline verticale des signaux (`SignalTimeline`), bandeau (`VerdictBanner`), plan d'action numéroté (`ActionPlan`), graphe de tendance sur `/observatoire` (`Recharts`).

---

# ÉTAPE 7 — Micro-interactions

Framer Motion est déjà installé et inutilisé. Budget : **discret**. Aucune animation ne doit être remarquée consciemment.

| Interaction | Implémentation | Durée |
|---|---|---|
| Apparition des sections au scroll | `whileInView` + `opacity: 0→1`, `y: 12→0`, `once: true` | 400ms, `easeOut` |
| Analyse en cours | Barre de progression **à étapes nommées** (« Lecture du message » → « Vérification des liens » → « Analyse IA ») — pas un spinner : les étapes nommées font paraître l'attente 2× plus courte et prouvent qu'il se passe quelque chose | réel |
| Squelette du résultat | `SkeletonResult` avec la forme exacte du résultat final → **zéro layout shift** | — |
| Révélation du verdict | Bandeau : `scale 0.98→1` + `opacity` ; jauge : animation de 0 au score final | 600ms, `easeOut` |
| Signaux détectés | Apparition en cascade, `staggerChildren: 0.06` | 300ms |
| Hover carte | `box-shadow` sm→md + `border-color`. **Jamais de `scale`** (décale le layout, gêne les tremblements de main) | 150ms |
| Hover bouton | `background-color` seul | 150ms |
| Signalement utile confirmé | Confettis **sobres** (une seule salve, couleurs de marque, 800ms) + message « Merci, votre signalement protège les autres » | 800ms |
| Copie du 33700 | Bouton → icône `Check` + « Copié » pendant 2s | 200ms |
| Toasts | Slide-in depuis le bas sur mobile, coin en desktop | 250ms |

**Règle absolue :**
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
Et côté React : `useReducedMotion()` de Framer Motion → les confettis ne se déclenchent pas, la cascade devient instantanée.

---

# ÉTAPE 8 — Accessibilité WCAG 2.2 AA

| Critère | État actuel | Action V2 |
|---|---|---|
| **1.4.3** Contraste texte (4.5:1) | ❌ boutons outline/ghost (2.16:1), `slate-500` en corps | Palette V2, tous les couples validés |
| **1.4.11** Contraste non-textuel (3:1) | ❌ anneau de focus orange (2.6:1) | Anneau `brand-600` 3px + offset 2px (4.87:1) |
| **1.4.4** Zoom 200 % | ⚠ non testé | Toutes les tailles en `rem`, pas de `max-height` fixe |
| **2.1.1** Clavier | ⚠ partiel | Tout composant custom (accordéon, jauge, dropdown) au clavier ; `Escape` ferme les overlays |
| **2.4.3** Ordre de focus | ✅ globalement | Focus trap dans les modales ; focus déplacé sur le résultat après analyse (`tabIndex={-1}` + `.focus()`) |
| **2.4.7** Focus visible | ⚠ faible | `:focus-visible` 3px partout, jamais `outline: none` sans remplacement |
| **2.4.11** Focus non masqué *(nouveau 2.2)* | ❌ header `sticky` masque le focus au scroll | `scroll-margin-top: 5rem` sur toutes les cibles |
| **2.5.8** Taille de cible (24×24 min) *(nouveau 2.2)* | ❌ burger ~40px, liens de footer serrés | **44×44 minimum partout** (au-delà de l'exigence — cible senior) |
| **3.3.2** Labels | ⚠ `aria-label` sans `<label>` visible | `<label>` visible obligatoire |
| **3.3.7** Saisie redondante *(nouveau 2.2)* | ❌ signaler après analyse = tout re-saisir | Pré-remplissage du formulaire de signalement depuis l'analyse |
| **3.3.8** Authentification accessible *(nouveau 2.2)* | ✅ pas de compte utilisateur | — |
| **4.1.3** Messages de statut | ❌ aucun `aria-live` | `role="status"` sur la progression, `role="alert"` sur le verdict dangereux/critique |
| **1.1.1** Alt | ⚠ emojis non `aria-hidden` dans les libellés | Icônes SVG `aria-hidden` + texte |
| **1.4.1** Couleur seule | ❌ le risque est signalé par la couleur + un emoji | Couleur **+ icône SVG + libellé texte** systématiquement |

**Lecteurs d'écran.** Le résultat d'analyse doit être annoncé en entier : `<section role="region" aria-labelledby="verdict" tabIndex={-1}>`, focus programmatique à la fin de l'analyse, verdict en premier dans l'ordre du DOM.

---

# ÉTAPE 9 — Responsive

**Mobile-first strict.** 68 % des SMS d'arnaque sont lus sur mobile — l'analyse se fait sur le téléphone où le message est arrivé.

| Breakpoint | Largeur | Layout |
|---|---|---|
| **Mobile** | `< 640px` | 1 colonne. Hero : titre → champ → réassurance (l'aperçu du résultat passe **sous** le champ, ou disparaît). Champ d'analyse en 56px avec bouton « Coller » intégré. Nav burger plein écran. Résultat : bandeau → jauge → signaux empilés. Barre d'action collante en bas (`Analyser` / `Signaler`) — un seul bouton flottant, pas deux |
| **Tablette** | `640–1023px` | 2 colonnes sur les grilles. **Nav complète conservée** (aujourd'hui elle bascule en burger dès `lg`, c'est un gâchis d'espace). Hero encore en 1 colonne jusqu'à 900px |
| **Desktop** | `1024–1439px` | Hero 2 colonnes (`6/6`). Grilles à 3 colonnes. Résultat : 2 colonnes (jauge + confiance côte à côte) |
| **Ultra-wide** | `≥ 1440px` | **Conteneur plafonné à `max-w-7xl` (1280px), centré.** On n'étire pas. Les marges latérales généreuses sont un signal de sérieux (Stripe, Linear). Optionnel : `max-w-[1440px]` sur `/observatoire` uniquement, où les graphiques bénéficient de la largeur |

**Interdits mobile :** aucun scroll horizontal, aucun tableau non `overflow-x-auto`, aucun texte < 15px, aucune cible < 44px, aucun `hover:` comme seul moyen d'accéder à une information.

---

# ÉTAPE 10 — Performance

| Levier | Action | Gain attendu |
|---|---|---|
| **LCP** | Le LCP actuel est le logo 250×250 `priority`. En V2 le LCP devient le H1 (texte) → LCP quasi instantané. Précharger les 2 polices en `woff2` avec `font-display: swap` et `next/font` (déjà en place) | LCP < 1.2s |
| **CLS** | Réserver la hauteur du panneau de résultat via le skeleton (mêmes dimensions). Réserver la hauteur du bandeau cookie | CLS < 0.02 |
| **INP** | **Découper `AnalyzeClient.tsx` (3 059 lignes)** : `RISK_CONFIG`/`NAME_MATCH_CONFIG`/labels → module serveur ; le rendu du résultat → composants serveur ; seul le formulaire reste `'use client'` | −60 % de JS sur `/analyze` |
| **Bundle** | `framer-motion` : importer via `LazyMotion` + `domAnimation` (~5 kB au lieu de ~34 kB). `lucide-react` : imports nommés uniquement (tree-shaking). Vérifier que `@mistralai/mistralai` n'est **jamais** importé côté client | −40 kB gzip |
| **Code splitting** | `next/dynamic` pour : `HelpWidget` (déjà fait ✅), `CookieBanner`, `Confetti`, les graphiques de `/observatoire` | — |
| **Images** | Supprimer le logo du hero. Format AVIF + WebP via `next/image`, `sizes` explicite partout, `loading="lazy"` hors du viewport initial | — |
| **Fonts** | 2 familles, 3 graisses chacune max (400/600/700). Sous-ensemble `latin` uniquement. `preload` sur Lexend uniquement (le H1) | −30 kB |
| **Animations** | `transform` et `opacity` exclusivement (compositeur GPU). Aucune animation de `width`/`height`/`box-shadow` en boucle | pas de jank |
| **SEO technique** | ✅ JSON-LD Organization + FAQPage déjà en place. **Ajouter** : `sitemap.ts`, `robots.ts`, JSON-LD `WebApplication` sur `/analyze`, `BreadcrumbList`. **Corriger** : le keyword stuffing (« Escroquerie » capitalisé partout) nuit au SEO ET à la crédibilité — Google pénalise, l'humain aussi. `lang="fr"` (à vérifier). Balise `theme-color` |
| **Cible Lighthouse** | Perf 98+ · A11y 100 · Best Practices 100 · SEO 100. *(Le 100 en perf est atteignable ici : c'est un site majoritairement statique.)* |

---

# ÉTAPE 11 — Roadmap

| Priorité | Amélioration | Impact | Difficulté | Temps |
|---|---|---|---|---|
| **P0** | Corriger les 35 classes `rounded-*` cassées | 🔴 Critique | Triviale | 30 min |
| **P0** | Supprimer `tailwind.config.js` (mort + contradictoire) | 🔴 Critique (dette) | Triviale | 15 min |
| **P0** | Nouveaux tokens dans `@theme` (palette, radius, ombres, typo) | 🔴 Critique | Faible | 2 h |
| **P0** | Contrastes AA : boutons outline/ghost, anneau de focus, `slate-500` → `slate-600` | 🔴 Critique (a11y légale) | Faible | 2 h |
| **P0** | Cibles tactiles ≥ 44px (burger, footer, liens) | 🔴 Critique (a11y) | Faible | 1 h |
| **P1** | Remplacer tous les emojis par `lucide-react` | 🟠 Élevé | Moyenne (volume) | 1 j |
| **P1** | Primitives V2 : `Button`, `Input`, `Card`, `Badge`, `Alert` | 🟠 Élevé | Moyenne | 1 j |
| **P1** | Nouveau hero + trust bar | 🟠 Élevé (conversion) | Moyenne | 1 j |
| **P1** | Navigation à 4 entrées + breakpoint `md` | 🟠 Élevé | Faible | 4 h |
| **P1** | `VerdictBanner` + `RiskGauge` + badges de provenance Règle/IA | 🟠 Élevé (cœur produit) | Moyenne | 1,5 j |
| **P1** | Progression à étapes nommées + skeleton du résultat | 🟠 Élevé (perf perçue) | Moyenne | 1 j |
| **P1** | Détection automatique du type (supprimer le sélecteur) | 🟠 Élevé (friction) | Faible (`extract.ts` existe) | 4 h |
| **P2** | Découper `AnalyzeClient.tsx` (3 059 → ~6 fichiers) | 🟡 Moyen (INP + maintenance) | **Élevée** | 2 j |
| **P2** | Champs de contexte repliés derrière « Améliorer la précision » | 🟡 Moyen | Faible | 3 h |
| **P2** | Signalement pré-rempli depuis une analyse (WCAG 3.3.7) | 🟡 Moyen | Faible | 4 h |
| **P2** | Parcours « J'ai déjà cliqué, que faire ? » | 🟡 Moyen (**impact humain fort**) | Faible | 4 h |
| **P2** | Page `/transparence` | 🟡 Moyen (confiance) | Faible | 4 h |
| **P2** | Dark mode complet | 🟡 Moyen | Moyenne | 1 j |
| **P2** | Micro-interactions Framer Motion (`LazyMotion`) + `prefers-reduced-motion` | 🟡 Moyen | Faible | 1 j |
| **P2** | Nettoyer le keyword stuffing « Escroquerie » | 🟡 Moyen (SEO + crédibilité) | Triviale | 1 h |
| **P3** | Page `/observatoire` (dashboard public) | 🟢 Fort à terme | Élevée | 3 j |
| **P3** | Historique local des analyses | 🟢 Faible | Moyenne | 1 j |
| **P3** | Confettis sur signalement utile | 🟢 Faible | Triviale | 1 h |
| **P3** | `sitemap.ts` + `robots.ts` + JSON-LD `WebApplication` | 🟢 Faible | Triviale | 2 h |
| **P3** | Refonte visuelle de `/admin` | 🟢 Faible (interne) | Moyenne | 2 j |

**Chemin critique conseillé.** P0 en un jour (le site cesse d'avoir l'air cassé). Puis P1 en une semaine (le site devient un produit). P2 et P3 ensuite.

> Le P0 seul fait passer le score global de **45 à ~58** pour une journée de travail. C'est le meilleur rapport impact/effort du projet.
