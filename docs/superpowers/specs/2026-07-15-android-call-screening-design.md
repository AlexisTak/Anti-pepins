# Blocage d'appels Android (CallScreeningService) — Design

Date : 2026-07-15
Statut : validé (brainstorming)
Portée : app mobile Expo (`mobile/`), Android uniquement. iOS (Call Directory) viendra dans une itération ultérieure.

## Objectif

Bloquer sur Android les appels de démarchage commercial et d'arnaque avant qu'ils ne sonnent :

1. **Préfixes ARCEP** — plages françaises réservées au démarchage téléphonique :
   `0162`, `0163`, `0270`, `0271`, `0377`, `0378`, `0424`, `0425`, `0568`, `0569`, `0948`, `0949`
   (équivalents E.164 : `+33162…`, etc.).
2. **Blacklist Anti-Pépins** — numéros confirmés par les admins, synchronisés depuis
   `GET /api/mobile/v1/blacklist/phones` (E.164 triés + ETag, endpoint existant).

Comportement par défaut : **rejet silencieux** (pas de sonnerie, pas de notification) + entrée
dans un journal local consultable dans l'app. L'utilisateur peut débloquer un numéro
(liste blanche locale, prioritaire sur toute règle).

Hors scope (impossible techniquement) : les appels passés *dans* les apps VoIP
(WhatsApp, Messenger…). Seuls les appels arrivant sur la ligne téléphonique sont visibles
par `CallScreeningService`.

## Architecture

### Module natif — `mobile/modules/call-screening/`

Module Expo (Expo Modules API, Kotlin) + config plugin.

**`AntiPepinsCallScreeningService : CallScreeningService`**

Sur appel entrant (`onScreenCall`) :

1. Normaliser le numéro en E.164 (`android.telephony.PhoneNumberUtils` / `Call.Details`).
2. Décision, dans l'ordre :
   - numéro dans la **liste blanche** utilisateur → laisser passer ;
   - protection désactivée (toggle principal) → laisser passer ;
   - toggle « préfixes ARCEP » actif **et** numéro commence par un préfixe ARCEP → **bloquer** ;
   - toggle « blacklist » actif **et** numéro dans la blacklist locale → **bloquer** ;
   - sinon laisser passer.
3. Blocage = `CallResponse` avec `disallowCall(true)`, `rejectCall(true)`,
   `skipCallLog(false)`, `skipNotification(true)`.
4. Toute décision de blocage écrit une entrée journal : numéro E.164, horodatage,
   raison (`arcep_prefix` | `blacklist`).

**Contrainte : zéro appel réseau dans le service.** Lookup 100 % local.

**Stockage partagé natif/JS** : SharedPreferences (fichier dédié) —
- `enabled`, `blockArcep`, `blockBlacklist` (booléens),
- `whitelist` (ensemble E.164),
- `blacklist` (ensemble E.164, écrit par la sync JS),
- journal : liste bornée (500 dernières entrées, JSON), écrite par le service, lue par JS.

La blacklist actuelle est de petite taille (source : table Supabase modérée à la main) ;
un `Set` en SharedPreferences suffit. Si elle dépasse ~10 000 entrées, migrer vers SQLite
(hors scope ici).

**API JS exposée par le module :**

```ts
requestScreeningRole(): Promise<boolean>   // RoleManager.createRequestRoleIntent(ROLE_CALL_SCREENING)
hasScreeningRole(): Promise<boolean>
getSettings() / setSettings({ enabled, blockArcep, blockBlacklist })
getBlockedCallLog(): Promise<BlockedCall[]>
clearBlockedCallLog(): Promise<void>
addToWhitelist(e164: string) / removeFromWhitelist(e164) / getWhitelist()
setBlacklist(numbers: string[]): Promise<void>   // remplace la liste (sync complète)
```

**Config plugin** : déclare le service dans `AndroidManifest.xml` avec
`android.permission.BIND_SCREENING_SERVICE` et l'intent-filter `CallScreeningService`.
Pas de permission dangereuse à demander — le rôle `ROLE_CALL_SCREENING` suffit.

### Côté JS — écran « Protection appels »

Nouvel écran (navigation existante) :

- Toggle principal → demande le rôle si absent ; état reflète `hasScreeningRole() && enabled`.
- Toggles « Bloquer le démarchage (préfixes ARCEP) » et « Bloquer les numéros signalés ».
- Journal des appels bloqués (numéro, date, raison) avec action « Débloquer ce numéro »
  (ajout liste blanche).
- Texte explicatif court : ce qui est bloqué, limite VoIP in-app, mention CNIL/consentement.

### Sync blacklist

- `mobile/src/blacklist-sync.ts` : fetch `GET /api/mobile/v1/blacklist/phones` avec
  `If-None-Match` (ETag stocké AsyncStorage). `200` → `setBlacklist(numbers)` ; `304` → rien.
- Déclencheurs : lancement de l'app + `expo-background-task` (période ~24 h, best effort).
- Échec réseau silencieux : le service continue avec la dernière liste locale.

### Backend

Aucun changement — endpoint déjà en place.

## Gestion d'erreurs

- Rôle refusé par l'utilisateur → toggle reste off, message expliquant comment activer.
- Rôle retiré par le système (autre app screening choisie) → détecté à l'ouverture
  (`hasScreeningRole()`), bandeau d'avertissement.
- Numéro non normalisable (masqué/inconnu) → laisser passer (le blocage des numéros masqués
  n'est pas dans cette itération).
- Exception dans `onScreenCall` → catch global, laisser passer (jamais bloquer par accident).

## Tests

- **Kotlin (unités)** : matcher de décision — préfixes ARCEP (formats `01…` et `+331…`),
  blacklist, priorité whitelist, toggles, numéro null/masqué, exception → allow.
- **Jest** : `blacklist-sync.ts` (ETag 200/304, échec réseau).
- **Manuel device** : activation du rôle, appel réel depuis numéro test, vérif journal,
  déblocage.

## Risques

| Risque | Mitigation |
| --- | --- |
| Review Play stricte sur `ROLE_CALL_SCREENING` | Opt-in explicite, justification in-app, mode dégradé sans le rôle |
| Faux positifs (numéro légitime en plage ARCEP) | Journal + déblocage 1 tap ; plages ARCEP sont dédiées au démarchage par la réglementation |
| Constructeurs agressifs (Xiaomi, etc.) tuant le service | Service lié au système (bind), pas un foreground service — comportement standard ; documenter |
