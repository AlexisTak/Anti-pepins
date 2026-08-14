# Plan de création — Application mobile Anti-Pépins

> Document de cadrage pour un **projet séparé** (`anti-pepins-mobile`), distinct du repo web `Anti-pepins`.
> Rédigé le 2026-08-14. Statut : **rien n'est encore développé.** Tout ce qui suit est à faire, sauf ce qui est explicitement listé en section 1 comme existant côté serveur.

---

## 0. Avertissement sur les plans précédents

Le repo web contient deux documents supprimés du working tree, `plan.md` et `plan-mobile.md`, récupérables via `git show HEAD:plan.md`. Ils décrivent au présent, avec des coches « ✅ en prod » :

- un dossier `mobile/` avec `src/screens/AnalyzeScreen.tsx` et `ResultCard.tsx`
- des endpoints `/api/mobile/v1/analyze`, `/api/mobile/v1/report`, `/api/mobile/v1/config`, `/api/mobile/v1/push-token`, `/api/mobile/v1/blacklist/phones`
- une table `push_tokens`
- un fichier `PLAN_APP_MOBILE.md`

**Aucun de ces éléments n'existe.** Vérifié le 2026-08-14 : pas de dossier `mobile/`, et `app/api/` ne contient que `admin`, `analyze`, `contact`, `og`, `quiz`, `report`, `sdk`. Ces deux plans sont à traiter comme des intentions, jamais comme un état des lieux. Le présent document part de zéro et ne coche que ce qui a été vérifié dans le code.

---   

## 1. Point de départ réel

### Ce qui existe côté serveur et sera réutilisé

| Brique | Emplacement | Ce que ça donne à l'app |
| --- | --- | --- |
| Moteur d'analyse | `lib/analyzer/` (`index.ts`, `url.ts`, `email.ts`, `phone.ts`, `message.ts`, `scoring.ts`) | Le verdict complet. Aucune logique de détection à réécrire en mobile. |
| Extraction d'entités | `lib/analyzer/extract.ts` | Un SMS collé contient un lien → le pipeline URL s'applique automatiquement. |
| Threat intel | `lib/analyzer/threat-intel.ts` | Safe Browsing, âge du domaine via RDAP, résolution des raccourcisseurs. |
| Listes noire/blanche | `lib/analyzer/database.ts` (Supabase, cache par cold start) | Verdict enrichi par la base communautaire. |
| Boucle de feedback | `lib/analyzer/feedback.ts` | Une URL corroborée par 3 signalements indépendants est blacklistée. Jamais les e-mails ni les téléphones. |
| **API publique authentifiée** | `POST /api/sdk/v1/analyze` | **Le point clé** : endpoint déjà en place, auth `Bearer ap_sk_...`, quota cumulé par clé (`incrementUsageAndCheckQuota`). |
| Types partagés | `lib/analyzer/types.ts` | `RiskLevel = safe \| low \| suspicious \| dangerous \| critical`, `ScamType`, `AnalysisResult`. |

Contrat de `POST /api/sdk/v1/analyze`, tel qu'écrit dans l'en-tête du fichier :

```jsonc
// Requête
{ "type": "url|email|phone|message|text", "value": "…", "context": "…" }

// Réponse
{ "success": true, "data": {
    "analysisId": "…", "inputType": "…", "inputValue": "…",
    "score": 0,                // 0–100
    "risk": "safe|low|suspicious|dangerous|critical",
    "scamTypes": [], "recommendation": "…", "actions": [], "triggers": []
} }
```

**Conséquence de cadrage majeure : la V1 n'a besoin d'aucun nouvel endpoint d'analyse.** L'app consomme le SDK existant. Le travail serveur se réduit à trois ajouts ciblés (section 5).

### Ce qui n'existe pas et n'est pas dans le périmètre V1

Pas de compte utilisateur côté web, pas de notifications push, pas de rate limiting global (retiré volontairement du projet — voir `CLAUDE.md`, seul `/api/sdk/request` garde un limiteur en mémoire).

---

## 2. Décisions actées

| Décision | Choix | Raison |
| --- | --- | --- |
| Périmètre V1 | Compagnon d'analyse + blocage d'appels par préfixe, architecture prête pour la V2 temps réel | Livrable en semaines ; une permission sensible acceptée (`CallScreeningService`) pour le blocage, review store à anticiper en conséquence |
| Plateformes | **Android d'abord**, iOS ensuite | La V2 (filtrage appels, lecture de notifications) n'existe qu'en Android ; build sans Mac via EAS |
| Comptes | **Anonyme, local-first** | Cohérent avec la promesse RGPD du site (zéro tracking) ; une victime stressée ne s'inscrit pas |
| Emplacement du code | **Repo séparé** | Cycles de release indépendants |
| Runtime | Expo **dev build** dès le jour 1 (pas Expo Go) | Expo Go ne charge pas de module natif ; commencer en dev build évite la migration au moment de la V2 |

---

## 3. Stack

| Couche | Choix | Justification |
| --- | --- | --- |
| Framework | React Native via **Expo SDK (dev build)** | EAS Build compile en cloud : pas de Mac requis pour Android, et iOS possible plus tard sans changer de chaîne |
| Langage | TypeScript strict | Aligné sur le web |
| Navigation | Expo Router | Routage par fichiers, même modèle mental que l'App Router Next.js du site |
| État serveur | TanStack Query | Cache, retry, invalidation et état hors-ligne pour un coût de code faible |
| État local | Zustand | Un seul store : réglages, consentement, identifiant d'appareil |
| Stockage | `expo-sqlite` pour l'historique, `expo-secure-store` pour le secret d'appareil | L'historique est structuré et interrogeable ; le secret doit être dans le Keystore Android, pas dans un fichier JSON |
| Partage entrant | `expo-share-intent` | Le cœur de la valeur mobile : « Partager → Anti-Pépins » depuis l'app SMS |
| Tests | Jest + `@testing-library/react-native`, Maestro pour l'E2E | Même runner que le web ; Maestro pilote un vrai APK |
| CI/CD | EAS Build + EAS Submit, GitHub Actions | Build et dépôt Play Store automatisés |

**À ne pas ajouter en V1** : Redux, i18n, thème sombre configurable, Sentry, analytics. Chacun est reportable sans coût de réécriture.

---

## 4. Architecture

### 4.1 Flux principal

```
SMS / e-mail / lien suspect
   │
   ├─ Chemin 1 : Partager → Anti-Pépins        (share intent, la voie rapide)
   ├─ Chemin 2 : coller dans l'app             (saisie manuelle)
   └─ Chemin 3 : scanner un QR code            (quishing, caméra, V1.1)
   ▼
Client mobile : détection de type locale + sanitisation
   ▼
POST /api/sdk/v1/analyze     (Bearer, quota par clé)
   ▼
Verdict { score, risk, scamTypes, recommendation, actions, triggers }
   ▼
Écran résultat  ──► Signaler        (POST /api/mobile/v1/report)
                ──► Transférer au 33700   (intent SMS pré-rempli, zéro permission)
                ──► Fiche pédagogique     (contenu du cocon web, en WebView)
   ▼
Historique local SQLite (jamais envoyé au serveur)
```

### 4.2 Découpage du code

```
src/
  api/          client HTTP, schémas de réponse, mapping erreurs
  domain/       détection de type, sanitisation, règles de présentation du verdict
  db/           schéma SQLite, migrations, requêtes d'historique
  device/       identité d'appareil, secure store, consentement
  ui/           design system : couleurs de risque, typographie, composants
  features/
    analyze/    écran de saisie, écran résultat
    history/    liste, détail, purge
    report/     formulaire de signalement
    learn/      fiches et quiz
  app/          routes Expo Router
```

Règle de dépendance : `features/` peut importer `domain/`, `api/`, `db/`, `ui/` ; l'inverse est interdit. `domain/` ne dépend de rien d'Expo, donc il est testable en Node pur.

### 4.3 Le point de sécurité à trancher avant de coder

`/api/sdk/v1/analyze` s'authentifie par clé `Bearer`. **Une clé embarquée dans un APK est extractable** — `apktool` suffit. Il faut le décider en connaissance de cause :

- **Option A — clé applicative dédiée, quota généreux, révocable.** On accepte l'extraction : le pire cas est un tiers qui consomme notre quota d'analyse, pas une fuite de données (l'endpoint ne lit rien de personnel). Rotation possible via un flag de version minimale d'app. **Recommandé pour la V1.**
- **Option B — endpoint `/api/mobile/v1/analyze` avec attestation d'appareil** (Play Integrity API). Rend l'extraction inutile, mais ajoute une dépendance Google Cloud, une vérification serveur, et casse les émulateurs de test.

Option A en V1, option B seulement si l'abus est constaté. Ne pas prendre l'option B « au cas où » : c'est plusieurs jours de travail contre une menace non observée.

---

## 5. Travail côté serveur (repo web `Anti-pepins`)

Trois ajouts, à faire dans le repo web sur une branche dédiée. C'est la seule dépendance croisée entre les deux projets.

1. **`POST /api/mobile/v1/report`** — signalement depuis l'app. Réutilise la logique de `app/api/report/`, mais sans Turnstile (pas de captcha jouable en natif) : auth par la même clé Bearer, plus une limite par appareil.
2. **`GET /api/mobile/v1/config`** — feature flags et version minimale supportée. Permet de couper une fonctionnalité à distance et de forcer une mise à jour sans passer par un déploiement store. C'est ce qui rend l'option A de la section 4.3 acceptable.
3. **Clé API applicative** — une entrée `api_keys` dédiée à l'app, avec son propre quota, révocable indépendamment du SDK partenaire.

Rien d'autre. Notamment **pas** de table `push_tokens` ni d'endpoint push en V1.

---

## 6. Écrans V1

| Écran | Contenu | Notes |
| --- | --- | --- |
| Accueil | Champ de saisie unique + bouton Analyser + 3 derniers résultats | Le champ doit être au-dessus de la ligne de flottaison, clavier ouvrable en un tap |
| Résultat | Bandeau de risque coloré, score, types d'arnaque, recommandation, actions | Les 5 niveaux `RiskLevel` ont chacun leur couleur et leur icône ; jamais la couleur seule (accessibilité) |
| Historique | Liste locale, recherche, suppression unitaire et purge totale | Le bouton « tout effacer » est une exigence RGPD, pas un confort |
| Signaler | Formulaire court pré-rempli depuis le résultat | Consentement explicite avant envoi |
| Apprendre | Fiches par type d'arnaque + quiz | WebView vers le site en V1, contenu natif en V2 |
| Réglages | Consentement, purge, version, mentions légales, aide | Lien vers les associations spécialisées, comme le widget d'aide du site |

Cible d'accessibilité : contraste AA, cibles tactiles ≥ 44 dp, libellés `accessibilityLabel` sur toute action. Le site est à 100 Lighthouse en accessibilité — l'app ne doit pas être en dessous.

### 6.1 Fonctionnalité à ajouter — Blocage par préfixe régional

Bouton (écran Réglages ou nouvel écran « Blocage ») permettant de bloquer tout appel entrant dont le numéro commence par un des préfixes ci-dessous, utilisés par les campagnes de spoofing/démarchage :

| Zone | Préfixes |
| --- | --- |
| Île-de-France | 01 62, 01 63 |
| Nord-Ouest | 02 70, 02 71 |
| Nord-Est | 03 77, 03 78 |
| Sud-Est | 04 24, 04 25 |
| Sud-Ouest | 05 68, 05 69 |
| Numéros non géographiques | 09 48, 09 49 |

**Contrainte technique** : nécessite `CallScreeningService` (Android 10+) pour intercepter et bloquer un appel entrant par préfixe. C'est une permission sensible, avec déclaration Play Store et justification d'usage à fournir (risque de refus/retard de review). **Acceptée pour cette fonctionnalité** — voir décision mise à jour section 2 et section 7.

**Placement recommandé** : lot V1.1/V2, activable derrière `/api/mobile/v1/config` comme prévu section 10.

---

## 7. Confidentialité et conformité store

- **Aucune donnée d'analyse stockée côté serveur** au-delà de ce que fait déjà le web ; l'historique reste sur l'appareil.
- **Identifiant d'appareil** : UUID aléatoire généré à la première ouverture, stocké dans le Keystore. Ce n'est pas un identifiant publicitaire, il n'est jamais corrélé à autre chose.
- **Une permission sensible acceptée : `CallScreeningService`**, pour le blocage d'appels par préfixe (section 6.1). Toute autre permission sensible reste exclue : ni `READ_SMS`, ni `RECEIVE_SMS`, ni contacts, ni localisation. Le partage natif et le presse-papiers suffisent pour le reste.
- **Data safety Play Store** : à remplir en cohérence stricte avec ce qui précède. Une déclaration fausse est un motif de retrait.
- **Presse-papiers** : Android 12+ affiche une notification système à chaque lecture. Ne jamais lire le presse-papiers automatiquement au démarrage — uniquement sur action explicite, sinon l'app passe pour un mouchard.

---

## 8. Lots de travail

| Lot | Contenu | Livrable vérifiable |
| --- | --- | --- |
| **A — Socle** | Repo, Expo dev build, TypeScript strict, Expo Router, CI GitHub Actions, premier APK interne | Un APK s'installe et affiche un écran |
| **B — Analyse** | Client API, écran saisie, écran résultat, gestion des 5 niveaux de risque, erreurs réseau | Un SMS collé rend un verdict correct |
| **C — Partage natif** | `expo-share-intent`, l'app apparaît dans le menu Partager d'Android | Partage depuis Google Messages → verdict |
| **D — Historique** | SQLite, liste, détail, purge | Fermer et rouvrir l'app conserve l'historique |
| **E — Signalement** | Endpoint serveur `/api/mobile/v1/report` + formulaire mobile | Un signalement arrive dans le panel admin |
| **F — Pédagogie** | Fiches en WebView, quiz, écran d'aide | Navigation depuis un verdict vers la fiche correspondante |
| **G — Sortie** | Icône, splash, fiche Play Store, data safety, politique de confidentialité, test interne puis fermé | Application en test fermé sur le Play Store |

Ordre imposé : A → B → C. Les lots D, E, F sont parallélisables une fois B livré. G est le dernier et demande de prévoir le délai de review Google, qui est irrégulier.

---

## 9. Tests

- **`domain/` en Jest pur** : détection de type, sanitisation, mapping score → présentation. C'est la seule logique métier côté client, elle doit être couverte sérieusement.
- **Composants** avec `@testing-library/react-native` : l'écran résultat rend-il correctement les 5 niveaux de risque, y compris `safe` et `critical`.
- **Contrat d'API** : un test qui appelle le vrai `/api/sdk/v1/analyze` en préproduction et valide la forme de la réponse. C'est ce qui rattrape une dérive du serveur, puisque les repos sont séparés.
- **E2E Maestro** : parcours partage → verdict → signalement sur un APK réel.
- **Ne pas** viser un pourcentage de couverture. Viser : aucun verdict ne peut être affiché à l'envers.

---

## 10. Préparation de la V2 (à ne pas implémenter maintenant)

Trois décisions de la V1 existent uniquement pour que la V2 ne coûte pas une réécriture :

1. **Dev build dès le départ** — ajouter un module natif Kotlin devient un ajout, pas une migration.
2. **`/api/mobile/v1/config`** — les fonctions temps réel arriveront derrière un flag, activables progressivement.
3. **`domain/` sans dépendance Expo** — la logique de verdict sera réutilisable par un service natif de fond.

Rappel des contraintes Android relevées dans les plans précédents, et qui restent valides : il n'existe **aucune API de filtrage SMS passif** pour une app tierce hors app SMS par défaut. La V2 devra passer par `NotificationListenerService`, soumis à une déclaration d'usage Play Store avec justification vidéo et refus possible. Cette fonctionnalité doit donc rester **optionnelle par construction** — jamais un prérequis au fonctionnement de l'app.

---

## 11. Risques

| Risque | Portée | Réponse |
| --- | --- | --- |
| Refus Play Store sur la catégorie sécurité | Bloque la sortie | Fiche store factuelle : « analyse de messages », jamais « antivirus » ni « bloque les arnaques » |
| Clé API extraite de l'APK | Consommation de quota | Clé dédiée révocable + quota + coupure via `/api/mobile/v1/config` |
| Dérive du contrat serveur | L'app casse en production sans que le web s'en aperçoive | Test de contrat en CI + versionnement `/v1` |
| Faux négatif affiché comme sûr | Confiance de l'utilisateur, et c'est le risque le plus grave | Ne jamais afficher « c'est sûr » : afficher « aucun signal détecté » avec les réflexes de vérification |
| Portée du projet qui glisse vers la V2 | Sortie repoussée indéfiniment | La section 10 est une préparation, pas un lot |

---

## 12. Hors périmètre, explicitement

Comptes utilisateurs · synchronisation multi-appareils · notifications push · lecture de la boîte SMS · remplacement de l'app SMS par défaut · iOS en V1 · mode hors-ligne complet (le verdict exige le serveur) · analyse d'images ou de captures d'écran.

Le blocage automatique d'appels par préfixe n'est plus hors périmètre : voir section 6.1.

Chacun de ces points est ajoutable après la V1 sans rien casser de ce qui est décrit ici. Aucun n'est nécessaire pour qu'une victime vérifie un SMS en dix secondes, ce qui est le seul objectif de la V1.
