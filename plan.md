# Plan — Protection appels avancée (app mobile Anti-Pépins, Android)

Suite de la Phase 2 du `PLAN_APP_MOBILE.md`. Objectif : moteur de détection des appels frauduleux côté serveur + UI temps réel Android + historique/dashboard/notifications.

**Périmètre : Android uniquement.** iOS est hors scope de ce chantier (Call Directory / Live Caller ID = chantier séparé, Mac requis).

---

## 0. Triage faisabilité (contraintes plateforme)

Une app Android ne voit **qu'une seule donnée** à la sonnerie : le numéro appelant. Toute métadonnée réseau (SIP, IP, routage) reste chez les opérateurs télécom.

### ✅ Faisable

| Critère demandé | Comment |
| --- | --- |
| Indicatifs internationaux | Déjà couvert par `lib/analyzer/phone.ts` : ~50 indicatifs à risque (`SUSPICIOUS_COUNTRY_CODES`), wangiri (`WANGIRI_COUNTRY_CODES`), surtaxés FR. **À réutiliser, pas à réécrire.** |
| Fournisseurs VoIP connus | Base ARCEP MAJNUM : plages 09 + opérateurs VoIP identifiés par attributaire |
| Plages de numéros | ARCEP MAJNUM (CSV public, plan de numérotation FR complet, métropole + outre-mer) |
| Opérateurs (attribution) | MAJNUM : chaque plage → opérateur attributaire (colonne Attributaire/Mnémo) |
| Faux mobiles / faux fixes | Numéro FR dans une plage **non attribuée** = spoofing quasi certain |
| Nombre de signalements | Table `scam_entity_reports` **existante** (`report_count` par entité, corroboration anti-doublon par `report_ids`) — le mécanisme est déjà en prod via `lib/analyzer/feedback.ts` |
| Blacklist communautaire | `analyzer_blacklist` + sync mobile ETag (`/api/mobile/v1/blacklist/phones`) — **déjà en place** |
| Historique utilisateur, fréquence, appels courts répétés | Journal local Android tenu par notre `CallScreeningService` (jamais `READ_CALL_LOG` — permission interdite par le Play Store hors app téléphone par défaut) |
| Numéros surtaxés abusifs | 08x déjà détecté (`FR_PREMIUM_PREFIXES`) ; affiner 118xx via MAJNUM |

### ❌ Impossible (app tierce — aucune API publique)

- ASN, réputation IP, opérateurs SIP, anomalies d'acheminement
- Appels simultanés, « même numéro mais opérateurs différents »
- « Numéro local utilisé depuis l'étranger »
- Détection centre d'appels (au mieux : heuristique fréquence/durée côté communauté)

Ces signaux vivent dans la signalisation télécom (SIP/SS7). C'est le rôle du MAN (STIR/SHAKEN français), opérateurs uniquement. On ne les promet pas.

### 🟡 Limites Android assumées

- Bouton « Répondre » dans l'overlay : **pas d'API** pour décrocher programmatiquement → l'overlay se ferme au décroché.
- Durée d'appel : non fournie au `CallScreeningService` → estimation via événements d'état d'appel, sinon champ vide.
- Permission overlay (`SYSTEM_ALERT_WINDOW`) refusable → mode dégradé notification post-appel obligatoire.

---

## 1. Existant réutilisé (état des lieux)

| Brique | Fichier(s) | État |
| --- | --- | --- |
| Service de filtrage Kotlin | `mobile/modules/call-screening/android/.../AntiPepinsCallScreeningService.kt`, `CallScreeningModule.kt`, `CallScreeningPreferences.kt` + config plugin | ✅ en place (blocage par blacklist locale) |
| Hook RN + écran protection | `mobile/src/hooks/useCallScreening.ts`, `mobile/src/screens/CallProtectionScreen.tsx` | ✅ en place |
| Sync blacklist (ETag, E.164 trié) | `mobile/src/blacklist-sync.ts`, `mobile/src/tasks/call-blacklist-sync.ts`, route `blacklist/phones` | ✅ en place |
| Analyse numéro (indicatifs, wangiri, surtaxé) | `lib/analyzer/phone.ts` (`analyzePhone`, `identifyCountry`) | ✅ en place |
| Compteur signalements par entité | `scam_entity_reports` + RPC `increment_scam_entity_report` + `lib/analyzer/feedback.ts` | ✅ en place |
| Auth mobile + double rate limit | `lib/mobile/device.ts` (`x-app-key`, `x-device-id`) + patron device/IP des routes v1 | ✅ en place |
| Push | `/api/mobile/v1/push-token` + table `push_tokens` | ✅ en place |
| Kill-switch / feature flags | `/api/mobile/v1/config` (`minAppVersion`, features) | ✅ en place — ajouter flag `callIntel` |

**Ce qui manque réellement** : la connaissance des plages FR (MAJNUM), la fusion en un score unique exposé par un endpoint lookup, l'overlay, le journal, le dashboard.

---

## 2. Architecture

```
Sonnerie (Android)
   │ numéro E.164
   ▼
AntiPepinsCallScreeningService (Kotlin, existant — étendu)
   │ 1. blacklist locale synchronisée (existant) → blocage immédiat
   │ 2. cache verdicts SQLite (TTL) → verdict instantané
   │ 3. sinon GET /api/mobile/v1/lookup?number=… (timeout ~1,5 s, fallback étape 1-2)
   ▼
Overlay flottant : pays · opérateur · VoIP? · score · signalements · type d'arnaque
   Boutons : Bloquer · Signaler
   ▼
Journal local SQLite : numéro, horodatage, score, raisons, décision, durée estimée, commentaire
```

Côté serveur : nouveau module `lib/analyzer/phone-intel.ts` qui **compose** l'existant (`analyzePhone` + blacklist/whitelist + `scam_entity_reports`) avec la nouveauté (plages MAJNUM). `lib/analyzer/` reste la source de vérité ; le mobile n'embarque aucune logique de scoring serveur.

---

## 3. Lot A — Moteur phone-intel serveur

### 3.1 Données : ingest ARCEP MAJNUM

- **Migration Supabase** : table `phone_ranges`
  - `prefix` (pk, ex : `3377`, `09701` — format E.164 sans `+`), `prefix_len`, `operator`, `line_type` (`mobile | fixe | voip | surtaxe | special`), `territory` (métropole/DOM), `updated_at`.
  - Index sur `prefix_len`. RLS activé **sans policy** (table backend pure, même verrouillage que `scam_entity_reports`).
- **Script d'ingest** `scripts/ingest-majnum.ts` : télécharge le CSV MAJNUM (open data ARCEP — URL à vérifier au moment de l'implémentation, la faire passer par une variable d'env avec défaut), parse (séparateur `;`, encodage Latin-1), normalise EZABPQM → préfixe, upsert par lots. Rejouable — MAJNUM bouge ~mensuellement ; cron Vercel ensuite.
- Classification `line_type` : 06/07 mobile, 01–05 fixe géo, 09 non géo/VoIP, 08/118 surtaxé ; préfixe absent de la table = **plage non attribuée**.
- ⚠️ Taille : MAJNUM ≈ dizaines de milliers de lignes → chargement mémoire par cold start OK (même stratégie que `loadListsFromSupabase()`), structure de lookup = match du plus long préfixe.

### 3.2 Module `lib/analyzer/phone-intel.ts`

Compose, sans dupliquer :

1. `analyzePhone()` (existant) → pays, indicatif à risque, wangiri, surtaxé, validité format.
2. `phone_ranges` (nouveau) → opérateur, `line_type`, VoIP probable, plage non attribuée.
3. `isInBlacklist` / `isInWhitelist` (existant) — normaliser le numéro en E.164 **et** en format national avant confrontation (les entrées blacklist sont stockées telles que saisies).
4. `scam_entity_reports.report_count` (existant) — lecture directe par `(value, type='phone')` ; normalisation E.164 côté requête. ⚠️ les valeurs historiques de cette table ne sont pas toutes E.164 → prévoir requête sur les deux formes.

Sortie :

```ts
interface PhoneIntel {
  e164: string;
  country: string;
  countryCallingCode: string;
  lineType: 'mobile' | 'fixe' | 'voip' | 'surtaxe' | 'special' | 'inconnu';
  operator: string | null;      // attributaire MAJNUM
  voipProbable: boolean;
  unallocated: boolean;         // plage FR non attribuée → spoofing suspecté
  premiumRate: boolean;
  wangiri: boolean;
  blacklisted: boolean;
  reportsCount: number;         // report_count de scam_entity_reports
  riskScore: number;            // 0–100
  riskLevel: 'safe' | 'low' | 'medium' | 'high';
  reasons: string[];            // explications lisibles, affichées telles quelles dans l'overlay
}
```

(`scamType` dominant retiré du v1 : `scam_entity_reports` ne porte pas de catégorie ; le déduire exigerait une jointure sur `reports` via `report_ids` — v2 si besoin.)

**Scoring (pondérations à calibrer, plafonné 0–100)** :

| Signal | Poids indicatif |
| --- | --- |
| Whitelist | 0 forcé (court-circuit) |
| Blacklist confirmée | 100 (court-circuit) |
| Plage FR non attribuée (spoofing) | +60 |
| ≥ 3 signalements corroborés | +50 |
| 1–2 signalements | +25 |
| Wangiri | +35 (aligné sur `analyzePhone`) |
| Surtaxé | +20–30 |
| Indicatif étranger risque high | +30 |
| Indicatif étranger risque medium | +15 |
| VoIP (09) seul | +10–15 (signal faible seul, fort combiné) |

Cohérence : reprendre les deltas d'`analyzePhone` comme base pour ne pas avoir deux barèmes divergents pour le même signal.

### 3.3 Endpoint `GET /api/mobile/v1/lookup`

Même squelette que `analyze/route.ts` :

- Auth `authenticateMobileRequest` (`x-app-key`, `x-device-id` UUID v4).
- Double rate limit `checkRateLimit` device + IP (clé `mobile:lookup:*`) — quota plus généreux qu'`analyze` (appels entrants fréquents), ex. 30/min device.
- Query `number` (E.164 ou national FR), validation Zod (`mobileLookupQuerySchema` dans `packages/shared/src/schemas.ts`).
- Réponse enveloppe `{ success: true, data: PhoneIntel }` (même contrat que les autres routes v1).
- `Cache-Control: private, max-age=…` différencié : 24 h si `riskLevel: safe`, 1 h sinon (fraîcheur des verdicts dangereux).
- Feature flag `callIntel` dans `/api/mobile/v1/config` → kill-switch sans release store.
- Plus tard : `POST /lookup` batch (pré-chauffage cache après sync blacklist).

### 3.4 Tests

- `lib/analyzer/__tests__/phone-intel.test.ts` : classification plages, plus long préfixe, non attribué, scoring, court-circuits white/blacklist, normalisation E.164/national.
- `app/api/mobile/v1/lookup/__tests__/route.test.ts` : auth, rate limit, validation (même patron que `analyze`).
- `npm test` complet — `evaluation.test.ts` ne doit pas bouger (module séparé du scoring message/URL).

---

## 4. Lot B — Android : overlay sonnerie + journal

1. **Étendre le service Kotlin existant** (`AntiPepinsCallScreeningService`) :
   - Ordre de décision : blacklist locale (existant, instantané) → cache verdicts → appel `/lookup` (timeout 1,5 s) → défaut neutre.
   - Cache verdicts SQLite : TTL aligné sur le `Cache-Control` serveur (24 h safe / 1 h risque).
   - Overlay `SYSTEM_ALERT_WINDOW` (opt-in avec écran d'explication dans `CallProtectionScreen`) : pays, opérateur, score, VoIP probable, nb signalements, raisons.
   - Boutons : **Bloquer** (rejette + ajoute à la liste locale + préférence persistée via `CallScreeningPreferences`), **Signaler** (deep link vers l'app, formulaire pré-rempli → `POST /api/mobile/v1/report`).
2. **Journal local** (SQLite, `expo-sqlite`) : chaque appel screené → numéro, horodatage, score, raisons, décision (laissé passer / bloqué / signalé), durée estimée, commentaire utilisateur. Écrit côté Kotlin, lu côté RN (module bridge existant à étendre).
3. **Heuristiques locales** (fusionnées au score serveur pour l'affichage, jamais uploadées — RGPD) :
   - fréquence d'appels du même numéro sur 24 h / 7 j ;
   - appels très courts répétés (< 5 s, ≥ 3 fois) → pattern « ping call » / wangiri local ;
   - premier appel d'un numéro inconnu = signal neutre affiché (« jamais vu »).

## 5. Lot C — Écrans RN : historique, dashboard, notifications

1. **Historique** (étend `HistoryScreen` ou nouvel onglet « Appels ») : liste du journal, filtres **dangereux · inconnus · VoIP · spoofing · bloqués**, détail par appel (score, raisons, décision, durée, commentaire éditable).
2. **Dashboard** : appels analysés, bloqués, arnaques évitées (score high bloqués), VoIP détectées, spoofing détecté, temps économisé (durée moyenne d'un appel spam × bloqués). Graphiques 30 j en `react-native-svg` simple — pas de lib de charts lourde.
3. **Notifications** :
   - locale : « numéro dangereux vous a appelé » post-appel si overlay indisponible ou app en arrière-plan ;
   - push serveur (infra `push_tokens` existante) : vague de spam détectée — job cron qui surveille les pics de `report_count` dans `scam_entity_reports` (delta sur 24 h au-dessus d'un seuil) ; nouveau numéro fortement signalé.

---

## 6. Ordre et estimation

| Lot | Contenu | Durée |
| --- | --- | --- |
| A | MAJNUM + `phone-intel` + `/lookup` + flag config + tests | ~1 sem. |
| B | Overlay + cache verdicts + journal + heuristiques locales (Kotlin + bridge) | ~2 sem. |
| C | Historique filtré + dashboard + notifs (locale + job vague de spam) | ~1–1,5 sem. |

Dépendances : B et C consomment A. C partiellement parallélisable avec B (journal mocké).

## 7. Risques

| Risque | Mitigation |
| --- | --- |
| Latence lookup à la sonnerie | Décision en 3 niveaux (blacklist locale → cache → réseau), timeout 1,5 s, verdict réseau jamais bloquant pour la sonnerie |
| Permission overlay refusée | Mode dégradé : notification post-appel |
| Review Play Store (`ROLE_CALL_SCREENING` + `SYSTEM_ALERT_WINDOW`) | Justification in-app, opt-in explicite, formulaire permissions Play Console, vidéo de démo pour la review |
| RGPD : journal d'appels = données perso | Journal 100 % local, jamais uploadé ; seul le numéro consulté part au serveur (pas d'identité, device id ≠ identité) ; DPIA avant release |
| MAJNUM périmée / URL open data qui change | Ingest rejouable, URL en variable d'env, cron mensuel avec alerte en cas d'échec |
| Fraîcheur verdicts vs cache | TTL différencié (24 h safe / 1 h risque) + kill-switch `callIntel` dans config |
| Faux positifs spoofing (portabilité, nouvelles attributions) | « Spoofing suspecté » jamais bloquant seul — étiquette + score, blocage auto réservé à la blacklist |
