# Axes d'optimisation — Système d'analyse d'arnaques

Analyse du code de `lib/analyzer/` (~5 400 lignes). Axes classés par impact décroissant.

---

## ✅ État : les 10 axes sont implémentés

| Métrique (corpus de 46 exemples, couche déterministe, sans IA) | Avant | Après |
| --- | --- | --- |
| Rappel (arnaques détectées) | 40,7 % | **100 %** |
| Précision (alertes justifiées) | 100 % | **100 %** |
| F1 | 57,9 % | **100 %** |

56 tests, build de production vert.

### Deux bugs bloquants trouvés par le corpus

1. **Les analyseurs spécialisés étaient débranchés.** `index.ts` appelait `analyzeURL`, `analyzeMessage`, `analyzePhone`… puis **jetait leur score** pour ne garder que le résultat regex générique. Tout le travail structurel (adresse IP, punycode, identifiants dans l'URL, les 15 groupes de mots-clés de `analyzeMessage`) était calculé puis abandonné. À lui seul, ce branchement explique le rappel de 41 %.

2. **La liste noire ratait toute URL portant un chemin.** `normalizeKey("https://amaz0n.com/gagnant")` produisait `amaz0n.com/gagnant`, qui ne correspondait ni par égalité ni par suffixe à l'entrée `amaz0n.com`. Un domaine explicitement blacklisté passait à travers dès qu'on lui ajoutait un `/`.

### Reste à faire côté infrastructure

- Appliquer `supabase/migrations/20260714_scam_entity_reports.sql` dans l'éditeur SQL Supabase, puis `npm run types:supabase`.
- Renseigner `GOOGLE_SAFE_BROWSING_API_KEY` (optionnel — sans clé, la vérification est simplement ignorée).
- **Élargir le corpus.** Saturé à 100 %, il ne discrimine plus rien : il vaut désormais comme filet de non-régression, pas comme preuve de qualité. Il faut l'alimenter avec de vrais signalements pour qu'il redevienne informatif.

---

## 1. 🔴 Persistance — l'état en mémoire disparaît à chaque cold start

**Constat** (`database.ts`, `ai.ts`) : blacklist, whitelist, historique, signalements et cache IA vivent dans des `Map` en mémoire. En serverless (Vercel), chaque cold start repart de zéro : une entrée ajoutée à la blacklist via l'admin disparaît quelques minutes plus tard.

**Actions :**
- Migrer blacklist/whitelist/historique vers Supabase (tables `blacklist`, `whitelist`, `analysis_history`) avec un cache lecture court (60 s) en mémoire pour la latence. `loadListsFromSupabase` existe déjà — en faire la source de vérité, pas un import ponctuel.
- Déplacer le cache IA (`aiCache`) vers Upstash Redis (déjà dans la stack pour le rate limiting). TTL 24 h au lieu de 5 min : un même contenu d'arnaque circule pendant des semaines, le re-analyser toutes les 5 minutes gaspille des appels Mistral.
- Corriger `hashText()` : le hash ne porte que sur les **500 premiers caractères** — deux messages longs identiques au début mais différents ensuite partagent la même entrée de cache (faux résultat servi). Hasher le texte complet (SHA-256 via `crypto.subtle`, djb2 32 bits collisionne trop).

**Impact :** fiabilité des listes, économie d'appels IA, cohérence entre instances.

---

## 2. 🔴 Boucle de rétroaction — les signalements n'alimentent pas la détection

**Constat** : la table `reports` (page `/report`) et les analyses à score élevé ne nourrissent jamais la blacklist. Le système ne s'améliore pas avec l'usage.

**Actions :**
- Pipeline : signalement confirmé (modération admin) → insertion automatique en blacklist Supabase → bénéfice immédiat pour tous les utilisateurs.
- Compteur d'occurrences par valeur signalée : une URL signalée 5 fois passe automatiquement en blacklist provisoire en attendant modération.
- Extraire les URLs/téléphones/emails contenus dans les messages signalés (pas seulement la valeur brute soumise).

**Impact :** effet réseau — chaque victime protège les suivantes. C'est la promesse centrale du produit.

---

## 3. 🔴 Sources externes de threat intelligence

**Constat** : la détection repose uniquement sur regex + mots-clés + une blacklist de 3 domaines par défaut. Aucune vérification contre le monde réel.

**Actions (par ordre coût/bénéfice) :**
- **Google Safe Browsing API** (gratuit) : lookup des URLs — couvre des millions de domaines de phishing connus.
- **Âge du domaine** via lookup DNS/RDAP (gratuit) : un domaine enregistré il y a < 30 jours est un signal très fort (+25/30 pts). La majorité des domaines de phishing vivent moins d'une semaine.
- **PhishTank / URLhaus / OpenPhish** : flux gratuits de phishing, importables quotidiennement dans la blacklist Supabase via un cron (Vercel Cron existe déjà dans la stack).
- **Résolution des URLs raccourcies** : `bit.ly/xyz` ne vaut que +10 pts actuellement alors qu'on ignore la destination. Suivre les redirections (HEAD request, max 3 sauts, timeout court) et analyser l'URL finale.
- Annuaire inversé / base de numéros signalés (33700.fr n'a pas d'API publique, mais les signalements internes peuvent constituer la base).

**Impact :** passe d'une détection heuristique à une détection factuelle. C'est le plus gros gain de précision possible.

---

## 4. 🟠 Analyse d'URL — angles morts structurels

**Constat** (`url.ts`) :

| Problème | Détail |
|---|---|
| Extraction d'apex naïve | `parts.at(-2) + tld` casse sur les TLD composés : pour `impots.gouv.fr`, l'apex calculé est `gouv.fr` — la comparaison whitelist/blacklist est faussée. |
| `hasSuspiciousTLD` trop large | `!TRUSTED_TLDS.has(tld)` pénalise **tout** TLD hors liste (+15) : `.dev`, `.io`, `.eu`… beaucoup de faux positifs. |
| Punycode détecté mais pas décodé | `xn--` donne +30, mais on ne compare jamais le domaine décodé aux marques (ex. `xn--pypal-4ve.com` → `pаypal.com`). |
| Pas de distance d'édition | `amaz0n.com` n'est détecté que parce qu'il est dans la blacklist par défaut. `amazon-fr.shop`, `arnazon.com`, `paypa1.net` passent. |

**Actions :**
- Utiliser la **Public Suffix List** (librairie `tldts`, légère, zéro dépendance réseau) pour extraire apex/sous-domaine correctement.
- Remplacer le malus TLD générique par une liste de TLD à taux d'abus documenté (les `LOOKALIKE_TLDS` existants sont un bon début) ; TLD inconnu = signal neutre.
- Décoder le punycode (`punycode.toUnicode`), normaliser les homoglyphes (skeleton Unicode UTS #39), puis comparer aux marques protégées.
- Distance de Levenshtein ≤ 2 entre l'apex et chaque `TRUSTED_DOMAINS` / `BRAND_SUBDOMAIN_KEYWORDS` → +30 pts `domain-spoofing`. Peu coûteux, attrape la majorité du typosquatting.

---

## 5. 🟠 Scoring — poids arbitraires, jamais calibrés

**Constat** (`scoring.ts`) : les poids (0.75/0.15/0.10…), bonus (+15, +25…) et seuils (60, 70) sont posés à la main, sans corpus de référence pour mesurer leur justesse. Incohérence visible : les commentaires disent « zone 30–69 % » mais `AI_LOW_CONFIDENCE_THRESHOLD = 60`.

**Actions :**
- Construire un **corpus étiqueté** : 200–500 exemples réels (arnaques signalées + contenus légitimes), stocké dans le repo (`fixtures/`). C'est le prérequis de tout le reste.
- Script d'évaluation (`npm test`) : passer le corpus dans `analyze()`, sortir précision/rappel/matrice de confusion par type. Jest est déjà configuré et la suite est vide — c'est le premier test à écrire.
- Ensuite seulement, ajuster les poids (manuellement d'abord, régression logistique si le corpus grossit).
- Corriger le mélange fallback/IA : `localFallback()` retourne une confiance jusqu'à **80**, au-dessus du seuil de 60 — le scoring traite donc de simples matchs de mots-clés comme un verdict IA fiable (double comptage avec les regex qui cherchent les mêmes mots). Plafonner la confiance du fallback à 50, ou ajouter un flag `source: "fallback"` exclu du mode « IA confiante ».

`★ Insight ─────────────────────────────────────`
Sans corpus étiqueté, chaque ajustement de poids est un pari : on corrige un faux négatif visible et on crée trois faux positifs invisibles. Le corpus transforme le tuning en mesure. C'est aussi le seul moyen de savoir si l'IA apporte réellement quelque chose par rapport aux regex seules (et donc si le coût Mistral est justifié).
`─────────────────────────────────────────────────`

---

## 6. 🟠 Couche IA — robustesse et injection

**Constat** (`ai.ts`) :
- Le system prompt déclare les domaines officiels « toujours SAFE ». Un escroc qui écrit *« vérifié par biscuits-ia.com »* dans son message pousse l'IA à baisser le score. La règle de confiance doit rester dans le code (whitelist à match strict de domaine), jamais dans le prompt.
- Le prompt impose un barème chiffré rigide (« +30 », « minimum 70 ») — les LLM appliquent mal l'arithmétique imposée ; mieux vaut demander une évaluation qualitative et garder la conversion en score côté code.
- La défense anti-injection (`replace(/<<<|>>>/g)`) est fragile.
- 3 retries × 10 s de timeout + attentes 429 : jusqu'à ~45 s au pire, au-delà du confort utilisateur même si la limite Vercel (300 s) est loin. L'utilisateur attend pendant ce temps.

**Actions :**
- Retirer la clause « domaines officiels » du prompt (le court-circuit whitelist en amont dans `index.ts` fait déjà le travail, correctement).
- Réduire à 2 tentatives, timeout 6 s ; si échec → fallback local immédiat avec mention visible « analyse heuristique seulement ».
- Demander au modèle des **faits observés** (indicateurs booléens : urgence, demande d'argent, usurpation…) plutôt qu'un score — le code combine ensuite. Plus stable entre versions de modèle.
- Tester périodiquement des prompts d'injection connus dans le corpus d'évaluation (axe 5).

---

## 7. 🟡 Honnêteté des messages de résultat

**Constat** (`index.ts`) : les textes affichés surpromettent —
- Blacklist : *« Des centaines de victimes ont déjà signalé cette arnaque »* (inventé), *« escroquerie confirmée à 100% »*.
- Whitelist : *« Impossible de se faire avoir avec nos systèmes de détection! »* (dangereux : un compte légitime peut être compromis, un domaine whitelisté peut héberger une page piégée).

**Actions :**
- Reformuler avec les faits réels : « figure dans notre liste d'escroqueries confirmées », « domaine vérifié — restez vigilant sur le contenu ».
- Afficher le **nombre réel** de signalements quand la boucle de rétroaction (axe 2) existera.

**Impact :** crédibilité. Sur une plateforme anti-arnaque, une exagération découverte détruit la confiance.

---

## 8. 🟡 Détection de type d'entrée

**Constat** (`index.ts:detectType`) : regex fragiles — `PHONE_DETECT_RE` accepte des suites de chiffres quelconques ; un texte ≤ 3 mots devient `text` même s'il contient une URL ; une URL au milieu d'un message n'est pas extraite.

**Actions :**
- Pour le type `message` : **extraire et analyser aussi** les URLs/emails/téléphones contenus (réutiliser `extractDomain`, `extractSiret` — le pattern existe déjà pour le SIRET), puis fusionner les scores. Un SMS de phishing est un message + une URL ; aujourd'hui seule la partie mots-clés joue pleinement.
- `libphonenumber-js` pour la validation/normalisation des numéros (format E.164, détection surtaxés 089x fiable).

---

## 9. 🟡 Tests et observabilité

**Constat** : zéro test (Jest configuré, suite vide) sur 5 400 lignes de logique de scoring pur — le code le plus testable du projet (fonctions pures, pas d'I/O hors IA).

**Actions :**
- Tests unitaires : `detectType`, `normalizeKey`/`isDomainSuffixMatch` (déjà victime d'un bug `includes()` documenté en commentaire), `parseURL`, masquages, Luhn SIRET.
- Tests de non-régression sur le corpus (axe 5) : tout changement de poids montre son effet en CI.
- Journaliser chaque analyse (type, score, déclencheurs, verdict IA, durée) dans Supabase → dashboard admin des tendances, taux de recours au fallback, distribution des scores. Sans ça, impossible de savoir si le système dérive.

---

## 10. 🟢 Divers rapides

- **Multilingue** : mots-clés quasi exclusivement FR/EN ; `detectLanguageSimple` compte des articles. Suffisant pour cibler la France, mais les arnaques en anglais mal traduit passent entre les mailles — ajouter les variantes sans accents (« felicitations », « virement recu ») car les escrocs les omettent souvent.
- **`isOfficialDomain` utilise `includes()`** (`index.ts:76`) : inoffensif aujourd'hui (appelé après le match whitelist strict), mais fragile si réutilisé ailleurs — aligner sur `isDomainSuffixMatch`.
- **Normalisation avant regex** : décoder les entités HTML, supprimer les zero-width chars, normaliser NFKC avant analyse — technique d'évasion classique (`ur​gent` avec caractère invisible ne matche plus « urgent »). À faire dans `sanitize.ts`.
- **QR codes** : l'analyse d'image existe (vision Mistral) — décoder les QR codes côté serveur (`jsqr`) et passer l'URL extraite dans le pipeline URL complet, le « quishing » est en forte croissance.

---

## Ordre de mise en œuvre suggéré

| Étape | Axes | Effort | Gain |
|---|---|---|---|
| 1 | Corpus + tests (5, 9) | 2-3 j | Mesure — prérequis de tout le reste |
| 2 | Persistance Supabase/Redis (1) | 2 j | Fiabilité production |
| 3 | Safe Browsing + âge domaine + PSL (3, 4) | 2-3 j | Bond de précision |
| 4 | Boucle signalements → blacklist (2) | 2 j | Effet réseau |
| 5 | Prompt IA + honnêteté des messages (6, 7) | 1 j | Robustesse + crédibilité |
| 6 | Extraction d'entités dans messages (8) | 1-2 j | Couverture SMS/emails |
