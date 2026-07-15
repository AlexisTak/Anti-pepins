# Plan — Lutte anti-smishing (arnaques par SMS, app mobile Anti-Pépins, Android)

Complément de `plan.md` (protection appels). Objectif : détecter, analyser, signaler et anticiper les SMS frauduleux (smishing) depuis l'app mobile.

**Périmètre : Android uniquement.** (Le filtre SMS natif iOS — `ILMessageFilterExtension` — reste dans `PLAN_APP_MOBILE.md` Phase 3, hors scope ici.)

---

## 0. Triage faisabilité (contraintes Android)

Android ne fournit **aucune API de filtrage SMS passif** à une app tierce, sauf à devenir l'application SMS par défaut (hors scope : remplacer Google Messages = friction rédhibitoire + responsabilité énorme).

### ✅ Faisable sans friction

| Besoin | Comment |
| --- | --- |
| Analyser un SMS suspect | Partage Android (« Partager → Anti-Pépins ») + copier-coller → `POST /api/mobile/v1/analyze` (pipeline `lib/analyzer/message.ts` existant : regex + extraction d'entités + IA optionnelle) |
| Analyser le lien contenu | `lib/analyzer/extract.ts` extrait déjà URLs/emails/téléphones du message → pipeline URL complet (Safe Browsing, âge domaine, raccourcisseurs via `threat-intel.ts`) |
| Signaler l'expéditeur | `POST /api/mobile/v1/report` + compteur `scam_entity_reports` existant |
| Transfert officiel 33700 | Intent SMS pré-rempli vers le 33700 (plateforme nationale de signalement SMS) — zéro permission requise |
| Alertes vagues de smishing | Push existant (`push_tokens`) + détection de campagne côté serveur |
| Prévention / éducation | Fiches par type d'arnaque liées aux verdicts (contenu déjà éditorialisé côté web) |

### 🟡 Faisable avec permission sensible (opt-in, risque review)

| Besoin | Comment | Risque |
| --- | --- | --- |
| Détection quasi temps réel des SMS entrants | `NotificationListenerService` : lit les **notifications** de l'app SMS (expéditeur + aperçu du texte), analyse locale + serveur, alerte si dangereux | Politique Play Store stricte sur ce service : déclaration d'usage, opt-in explicite, justification vidéo. Prévoir refus possible → la feature doit rester optionnelle, jamais un prérequis |

### ❌ Écarté

- App SMS par défaut (`READ_SMS`/`RECEIVE_SMS`) : permissions bannies du Play Store hors app SMS par défaut ou cas d'usage approuvés — disproportionné pour nous.
- Blocage/suppression automatique d'un SMS entrant : impossible sans être l'app par défaut. On **alerte**, on ne supprime pas.
- Lecture rétroactive de la boîte SMS complète : même contrainte `READ_SMS` + RGPD (boîte = données perso massives). Jamais.

---

## 1. Existant réutilisé

| Brique | Fichier(s) | État |
| --- | --- | --- |
| Pipeline analyse message (regex, mots-clés, scoring) | `lib/analyzer/message.ts`, `scoring.ts`, `ai.ts` (Mistral optionnel) | ✅ en prod, testé contre corpus (`evaluation.test.ts`) |
| Extraction URL/email/téléphone d'un texte | `lib/analyzer/extract.ts` | ✅ |
| Threat intel URL (Safe Browsing, RDAP, raccourcisseurs) | `lib/analyzer/threat-intel.ts` | ✅ |
| Endpoint analyse mobile | `POST /api/mobile/v1/analyze` (auth device, double rate limit) | ✅ |
| Endpoint signalement + corroboration | `POST /api/mobile/v1/report` + `scam_entity_reports` + auto-blacklist URLs (3 signalements) | ✅ |
| Écran Analyser + résultat | `mobile/src/screens/AnalyzeScreen.tsx`, `ResultCard.tsx` | ✅ |
| Push | `push_tokens` + `/api/mobile/v1/push-token` | ✅ |
| Feature flags | `/api/mobile/v1/config` | ✅ — ajouter flags `smsShare`, `smsListener`, `smsWaves` |

**Ce qui manque** : l'entrée « partage depuis l'app SMS », la détection de campagne (messages similaires en rafale), l'intel expéditeur (short codes / expéditeurs alphanumériques), le listener opt-in, le transfert 33700.

---

## 2. Architecture

```
SMS suspect
   │
   ├─ Chemin 1 (MVP) : Partager → Anti-Pépins  (share intent Android)
   ├─ Chemin 2 : copier-coller / détection presse-papiers à l'ouverture (opt-in)
   └─ Chemin 3 (opt-in avancé) : NotificationListenerService → analyse auto
   ▼
POST /api/mobile/v1/analyze  (pipeline message existant)
   + enrichissement expéditeur (nouveau : sender-intel)
   ▼
Verdict + actions : Signaler (report) · Transférer au 33700 · Bloquer le numéro
   ▼                                    (lien avec plan.md : blacklist appels)
Serveur : empreinte de campagne → seuils → push « vague de smishing »
```

---

## 3. Lot A — Serveur : sender-intel + détection de campagne

### 3.1 Intel expéditeur SMS

Un SMS frauduleux arrive de trois types d'expéditeurs, à traiter différemment :

| Type expéditeur | Exemple | Signal |
| --- | --- | --- |
| Numéro mobile classique | `+33 6/7…` | Réutiliser **phone-intel** (`plan.md` Lot A) : plages, signalements, blacklist — banques/administrations n'envoient jamais depuis un 06 → `+30` si le message imite une institution |
| Short code | `38xxx`, `36xxx` | Plages courtes attribuées (base ARCEP) ; short code inconnu + lien = suspect |
| Expéditeur alphanumérique | `AMELI`, `LaPoste`, `Colissimo` | **Spoofing d'enseigne** : croiser l'expéditeur affiché avec les marques usurpées connues (`constants.ts` du moteur) ; alphanumérique + URL hors domaine officiel de la marque = `+40` |

- Extension du schéma `mobileAnalyzeBodySchema` : champ optionnel `sender` (numéro, short code ou alphanumérique) transmis avec le message.
- Nouveau module `lib/analyzer/sms-sender.ts` : classification expéditeur + croisement marque/domaine, fusionné dans le score message existant (même patron de delta que `phone.ts`).
- Signalements expéditeur : `scam_entity_reports` accepte déjà `type: 'phone'` ; ajouter `type: 'sms-sender'` pour les alphanumériques (migration : élargir le `check`).

### 3.2 Détection de campagne (vague de smishing)

Une campagne = même gabarit de message envoyé en masse avec variations (URL unique par victime, prénom, montant).

- **Empreinte de gabarit** : normalisation (minuscules, URLs → `<url>`, chiffres → `<n>`, espaces compactés) puis hash. Stockage `sms_campaign_fingerprints` : `fingerprint`, `first_seen`, `last_seen`, `count`, `sample` (masqué).
- Alimentée par les analyses mobiles ET les signalements web (`/report`) — le même gabarit vu ≥ N fois en 24 h = campagne active.
- Actions déclenchées : push « vague de smishing en cours » (opt-in), boost du score (+20) pour tout message matchant une campagne active, page/bannière d'alerte.
- Confidentialité : seule l'empreinte + un échantillon **masqué** (via `maskValue`) sont stockés ; jamais le texte brut ni l'expéditeur du destinataire.

### 3.3 Contrat API

- `POST /api/mobile/v1/analyze` : accepte `sender` (rétro-compatible, champ optionnel — pas de bump v2).
- Réponse enrichie : `senderIntel` (classification expéditeur) + `campaignMatch: boolean`.
- Flags `smsShare` / `smsListener` / `smsWaves` dans `/api/mobile/v1/config` (kill-switch par canal).

### 3.4 Tests

- `lib/analyzer/__tests__/sms-sender.test.ts` : classification 3 types, spoofing d'enseigne, alphanumérique + URL étrangère.
- Empreinte de campagne : stabilité de la normalisation (même gabarit, URLs différentes → même hash ; messages distincts → hashs distincts).
- Corpus : ajouter des smishing réels à `fixtures/corpus.ts` et vérifier `evaluation.test.ts` (précision/rappel ne régressent pas).

---

## 4. Lot B — Android : entrées du flux SMS

1. **Share intent** (`intent-filter` texte) — le geste clé, déjà prévu Phase 1 du `PLAN_APP_MOBILE.md` : depuis Google Messages, « Partager → Anti-Pépins » → `AnalyzeScreen` pré-rempli → verdict < 5 s. Expo config plugin (pas d'Expo Go, custom dev client déjà en place).
2. **Presse-papiers assisté** (opt-in) : à l'ouverture de l'app, si le presse-papiers contient un texte ressemblant à un SMS (heuristique locale : longueur + URL/numéro), proposer « Analyser ce texte ? ». Jamais de lecture silencieuse — Android 12+ notifie tout accès presse-papiers.
3. **NotificationListenerService** (opt-in avancé, flag `smsListener`) :
   - Écoute les notifications de l'app SMS (paquet configurable, Google Messages par défaut), extrait expéditeur + aperçu.
   - Pré-filtre **local** (regex embarquées, pas d'appel réseau systématique — RGPD et volume) ; seuls les messages pré-suspects partent en analyse serveur.
   - Si dangereux : notification Anti-Pépins par-dessus (« ⚠️ SMS probablement frauduleux — ne cliquez pas ») + actions Signaler / 33700.
   - Feature *best effort* : jamais bloquante, désactivable, review Play risquée → livrée derrière flag, activable à distance.
4. **Actions post-verdict** :
   - **Signaler** → `POST /api/mobile/v1/report` (compteur corroboration).
   - **Transférer au 33700** → intent SMS pré-rempli (numéro + corps). Zéro permission.
   - **Bloquer l'appelant** → pont avec la blacklist locale appels (`plan.md` Lot B) si l'expéditeur est un numéro.

## 5. Lot C — UX : alertes, historique, éducation

1. **Historique SMS analysés** : section dédiée dans l'historique local (verdict, expéditeur, campagne matchée, décision), filtres dangereux/campagnes/signalés.
2. **Alertes vagues** : écran « Menaces en cours » (campagnes actives des 7 derniers jours, anonymisées) + push opt-in.
3. **Éducation contextuelle** : après un verdict dangereux, fiche courte « comment reconnaître ce type d'arnaque » (colis, CPF, Ameli, faux conseiller bancaire…) — contenu aligné sur les catégories `ScamType` du moteur.
4. **Onboarding dédié** : expliquer les 3 chemins (partage / presse-papiers / listener) et leurs permissions, avec le partage comme défaut recommandé.

---

## 6. Ordre et estimation

| Lot | Contenu | Durée |
| --- | --- | --- |
| A | sender-intel + empreinte campagne + contrat API + tests | ~1 sem. |
| B | Share intent + presse-papiers + 33700 + listener (flag) | ~1,5–2 sem. |
| C | Historique + alertes vagues + fiches éducation | ~1 sem. |

Dépendances : B1 (share intent) ne dépend pas du Lot A — livrable en premier avec le pipeline analyze existant. Le listener (B3) dépend de A (pré-filtre + flag). Synergie `plan.md` : sender-intel réutilise phone-intel pour les expéditeurs numériques.

## 7. Risques

| Risque | Mitigation |
| --- | --- |
| Refus Play Store du NotificationListener | Feature isolée derrière flag `smsListener`, app pleinement fonctionnelle sans ; déclaration d'usage + vidéo pour la review ; fallback = partage |
| RGPD : contenu SMS = données perso | Analyse à la demande par défaut ; listener opt-in avec pré-filtre local ; serveur ne stocke que empreintes + échantillons masqués ; pas d'identifiant utilisateur attaché au texte |
| Faux positifs spoofing d'enseigne (SMS légitimes des marques) | Croisement domaine officiel (whitelist existante) avant pénalité ; seuil prudent ; verdict = alerte, jamais suppression |
| Empreintes de campagne trop larges/étroites | Calibrer la normalisation sur corpus réel ; seuil N paramétrable côté serveur (pas de release store) |
| Coût IA (Mistral) si listener génère du volume | Pré-filtre local + regex-first (logique moteur existante) + cache verdicts par empreinte |
| 33700 change de format | Simple intent SMS — aucun couplage technique |
