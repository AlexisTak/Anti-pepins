# Stratégie Growth — Anti-Pépins

Plan d'acquisition pour faire d'Anti-Pépins **une référence française de prévention contre les arnaques numériques** en 12 mois, exécutable par une petite association à budget limité.

Documents de ce dossier :

- **README.md** (ce fichier) — audit growth, plan 90 jours, KPIs, 20 expériences
- [contenus-seo.md](./contenus-seo.md) — 100 idées de contenus SEO priorisées
- [templates-emails.md](./templates-emails.md) — emails de prospection partenaires + presse
- [calendrier-social.md](./calendrier-social.md) — stratégie réseaux sociaux + kit ambassadeur

> Ce qui est **déjà en production** dans le code (ne pas refaire) : SEO technique complet, blog (29 articles), pages `/comment-ca-marche`, `/apprendre`, `/partenaires`, `/devenir-partenaire`, `/poitiers`, `/widget`, boucle virale de partage (« prévenez un proche » + partage quiz), newsletter, quiz, Vercel Analytics. Voir la mémoire projet `seo-plan-integration`.

---

## Phase 1 — Audit Growth

### Positionnement (compris en 5 secondes ?)

| Critère | État | Note |
| --- | --- | --- |
| Valeur comprise en 5 s | ✅ Bon | Hero « Un message bizarre ? On regarde ensemble » + champ de collage immédiat |
| Envie d'essayer | ✅ Bon | CTA unique et clair, exemples d'arnaques décryptés sur la home |
| Réassurance | ✅ Fort | Gratuit, anonyme, sans inscription, asso loi 1901, RGPD, code source public |
| Preuve sociale | ⚠️ Moyen | Stats affichées mais « conseillé par 12 associations » à sourcer/documenter |

### Parcours utilisateur — points de friction

| Étape | Friction | Action |
| --- | --- | --- |
| Arrivée | Aucune (landing claire) | — |
| Compréhension | Faible | Garder le champ de collage au-dessus de la ligne de flottaison |
| Premier test | Le quota temporaire peut toucher un usage légitime | Vérifier la lisibilité du refus HTTP 429 et le retour à l’analyse après le délai |
| Habitude | Pas de raison de revenir | Newsletter « arnaques du moment » (Phase 6) |
| Partage | ✅ Résolu | Boucle virale « prévenez un proche » livrée |
| Retour | Faible | Emailing + réseaux sociaux |

### Conversion — recommandations

1. **Un seul CTA principal** par écran (« Analyser un message ») — déjà appliqué.
2. **Preuve sociale sourçable** : remplacer les chiffres invérifiables par des chiffres réels (nb d'analyses, nb de signalements) ou les retirer.
3. **Compteur d'analyses en direct** sur la home (expérience #3) → effet de preuve et de traction.

---

## Phase 10 — Plan 90 jours

### Jours 1–30 — Fondations (conversion + contenu)

- [ ] Publier 8 articles SEO prioritaires (voir [contenus-seo.md](./contenus-seo.md), colonne P1)
- [ ] Sourcer/corriger les chiffres de preuve sociale sur la home
- [ ] Soumettre le sitemap à Google Search Console + demander l'indexation des pages prioritaires
- [ ] Créer les comptes LinkedIn + Facebook de l'association (si absents)
- [ ] Contacter les 10 premières mairies/CCAS locaux (Poitiers, Vienne) — [template T1](./templates-emails.md#t1)

### Jours 30–60 — Acquisition (presse + social + ambassadeurs)

- [ ] Envoyer le communiqué de presse à la presse locale (Nouvelle-Aquitaine) — [template T4](./templates-emails.md#t4)
- [ ] Lancer le rythme social : 3 posts/semaine (voir [calendrier-social.md](./calendrier-social.md))
- [ ] Recruter 5 ambassadeurs (étudiants, bénévoles) avec le [kit ambassadeur](./calendrier-social.md#kit-ambassadeur)
- [ ] Publier 8 articles SEO supplémentaires (P2)

### Jours 60–90 — Croissance (institutionnel + communauté)

- [ ] Décliner la prospection aux France Services + médiathèques du département
- [ ] Diffuser le badge `/widget` auprès des partenaires signés
- [ ] Lancer la page/newsletter « Les arnaques du moment »
- [ ] Bilan KPIs + double-down sur le canal le plus performant

---

## Phase 8 — KPIs à suivre

| Étage | Indicateur | Outil | Cible 90 j |
| --- | --- | --- | --- |
| Acquisition | Visiteurs uniques / mois | Vercel Analytics | +100 % |
| Acquisition | Sources de trafic (organique, social, direct) | Vercel + GSC | Organique > 50 % |
| Acquisition | Pages indexées / positions | Google Search Console | 100 % pages prioritaires indexées |
| Activation | Nombre d'analyses lancées | Événement `analyze_submit` | Suivi hebdo |
| Activation | Taux de complétion analyse | Événements | > 80 % |
| Rétention | Abonnés newsletter | Table `newsletter` | +50 / mois |
| Viralité | Clics sur « prévenez un proche » / partage | Événement `share_click` | Suivi hebdo |
| Partenariats | Partenaires signés | CRM/tableur | 10 en 90 j |

> **Instrumentation minimale** : ajouter `track('analyze_submit')`, `track('share_click')`, `track('report_submit')` via `@vercel/analytics` sur les CTA clés. Aucune donnée personnelle, conforme à l'approche sans cookie de Vercel Analytics.

---

## Phase 9 — 20 expériences growth (hypothèse · coût · difficulté · impact)

| # | Expérience | Hypothèse | Coût | Difficulté | Impact |
| --- | --- | --- | --- | --- | --- |
| 1 | Reformuler le hero | Un verbe d'action augmente le taux de test | 0 € | Faible | Moyen |
| 2 | Démo pré-remplie (exemple cliquable) | Réduit la friction du 1er test | 0 € | Faible | Élevé |
| 3 | Compteur d'analyses en direct | Preuve sociale → confiance | 0 € | Moyenne | Élevé |
| 4 | Page seniors dédiée | Capte une audience vulnérable + SEO | 0 € | Faible | Élevé |
| 5 | Page collectivités dédiée | Argumentaire B2G ciblé | 0 € | Faible | Moyen |
| 6 | Page entreprises/TPE | Sensibilisation salariés | 0 € | Faible | Moyen |
| 7 | Newsletter « arnaques du moment » | Rétention + récurrence | 0 € | Moyenne | Élevé |
| 8 | Badge `/widget` chez partenaires | Backlinks + portée | 0 € | Faible | Élevé |
| 9 | Partage du score de quiz | Viralité ludique | 0 € | Faible | Moyen |
| 10 | « Prévenez un proche » sur résultat | Boucle virale mission | 0 € | Faible | Élevé |
| 11 | Bandeau « alerte arnaque en cours » | Actualité → trafic de pic | 0 € | Moyenne | Moyen |
| 12 | Carte OG dynamique par type d'arnaque | CTR social | Faible | Moyenne | Moyen |
| 13 | FAQ enrichie schema | Rich results Google | 0 € | Faible | Moyen |
| 14 | Vidéos courtes TikTok/Shorts | Portée grand public | Temps | Moyenne | Élevé |
| 15 | Posts LinkedIn « étude de cas » | Crédibilité B2G/B2B | Temps | Faible | Moyen |
| 16 | Partenariat médiathèques (ateliers) | Ancrage local + presse | Temps | Moyenne | Élevé |
| 17 | Kit ambassadeur téléchargeable | Démultiplication bénévole | Faible | Faible | Moyen |
| 18 | Communiqué de presse local | Notoriété + backlinks presse | 0 € | Moyenne | Élevé |
| 19 | A/B test couleur/texte du CTA | Optimisation conversion | 0 € | Faible | Faible |
| 20 | Popup exit-intent newsletter | Capture avant départ | 0 € | Faible | Faible |

**Priorité immédiate (impact élevé / coût nul)** : #2, #3, #4, #7, #8, #10, #18.
