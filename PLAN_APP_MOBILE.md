# Plan — Application mobile Anti-Pépins

Application mobile compagnon de la plateforme web Anti-Pépins : protéger les utilisateurs contre les appels indésirables, SMS frauduleux et arnaques, en s'appuyant sur le backend existant (Next.js + Supabase + analyseur `lib/analyzer/`).

---

## 1. Vision et objectifs

| Objectif | Mesure de succès |
| --- | --- |
| Identifier/bloquer les appels de numéros signalés | % d'appels spam identifiés à la sonnerie |
| Filtrer les SMS de phishing (smishing) | Taux de SMS frauduleux classés "indésirables" |
| Analyser un lien/message/numéro en 2 taps | Temps médian < 5 s (partage → verdict) |
| Alerter sur les vagues d'arnaques en cours | Taux d'ouverture des notifications |
| Alimenter la blacklist communautaire | Nombre de signalements mobiles / semaine |

**Non-objectifs** : prise en charge de cas individuels (comme le site, on redirige vers les associations spécialisées), messagerie interne, antivirus.

---

## 2. Choix de la stack

**Recommandation : React Native + Expo (custom dev client)**

- L'équipe maîtrise déjà React 19 / TypeScript — réutilisation directe des schémas Zod, de `libphonenumber-js`, des types Supabase (`types/supabase.ts`).
- `@supabase/supabase-js` fonctionne tel quel en React Native.
- Les fonctionnalités "blocage d'appels" et "filtre SMS" exigent du **code natif** (extensions iOS, services Android) → Expo config plugins + modules natifs Swift/Kotlin, impossible en Expo Go, d'où le custom dev client (`expo-dev-client`) + EAS Build.

Alternatives écartées : Flutter (perte de la réutilisation TS/Zod), natif pur ×2 (coût double), PWA (aucun accès aux API d'appels/SMS — disqualifiante pour le cœur du produit).

---

## 3. Fonctionnalités clés et contraintes plateforme

### 3.1 Identification / blocage d'appels

C'est la fonctionnalité la plus contrainte techniquement :

**iOS — Call Directory Extension (CallKit)**
- L'extension charge une liste de numéros **pré-synchronisée et triée** ; iOS n'autorise AUCUN appel réseau au moment de l'appel entrant.
- Conséquence : il faut synchroniser périodiquement la blacklist de numéros (delta) sur l'appareil (background fetch + `reloadExtension`).
- Deux modes : identification ("Spam probable — Anti-Pépins") et blocage strict (opt-in utilisateur).

**Android — CallScreeningService**
- Demander le rôle `ROLE_CALL_SCREENING` ; permet de rejeter/étiqueter un appel en temps réel.
- Ici un lookup réseau est possible, mais prévoir un cache local (même mécanique de sync que iOS) pour le hors-ligne et la latence.

### 3.2 Filtre SMS / smishing

**iOS — SMS Filter Extension (`ILMessageFilterExtension`)**
- Ne filtre que les expéditeurs hors contacts ; peut interroger un serveur dédié (endpoint HTTPS déclaré, contraintes Apple : pas d'identifiant utilisateur dans la requête).
- Réutilise le pipeline `lib/analyzer/message.ts` côté serveur.

**Android**
- Pas d'API de filtrage passif équivalente sans devenir l'app SMS par défaut (hors scope MVP).
- Alternative v1 : bouton "Vérifier un SMS" via partage/copier-coller + analyse `POST /api/analyze`.

### 3.3 Analyse à la demande (cœur MVP)

- Écran "Analyser" identique au web : URL, e-mail, téléphone, message → `POST /api/analyze`.
- **Share extension / intent de partage** : depuis n'importe quelle app (navigateur, WhatsApp, mail), "Partager → Anti-Pépins" pour analyser un lien ou un texte suspect. C'est le geste clé de l'app.
- Scan de QR code (caméra) → analyse de l'URL décodée (vecteur d'arnaque en croissance).

### 3.4 Signalement et boucle communautaire

- Formulaire de signalement (aligné sur `/report`, table `reports`).
- Le feedback loop existant (`lib/analyzer/feedback.ts`) s'applique : 3 signalements indépendants corroborés → blacklist auto des URLs ; **jamais** les e-mails/téléphones automatiquement (les coordonnées de la victime apparaissent dans son propre récit).
- Signalement d'un appel reçu en 1 tap depuis le journal d'appels (Android) / après appel (iOS, via l'app).

### 3.5 Alertes et prévention

- Notifications push (Expo Push / FCM + APNs) : vagues d'arnaques en cours, alertes régionales.
- Fil d'actualité : articles du blog Sanity existant (lecture seule via l'API Sanity).
- Quiz de prévention : réutilise `GET /api/quiz` et `/api/quiz/categories`.
- Widget "Numéro vert / associations" : reprend la logique de `components/help-widget.tsx`.

---

## 4. Évolutions backend nécessaires

Le backend actuel est pensé pour un client web anonyme. À prévoir :

1. **Endpoint de sync blacklist téléphone** — `GET /api/mobile/blacklist/phones?since=<cursor>` : delta paginé, numéros au format E.164 triés (exigence Call Directory iOS). Signé/versionné pour éviter de re-télécharger la liste complète.
2. **Auth appareil** — comptes Supabase optionnels (anonymous sign-in Supabase) pour lier signalements, préférences et tokens push sans friction d'inscription.
3. **Rate limiting par appareil** — étendre `checkRateLimit` (Upstash) avec une clé `device_id` au lieu de l'IP seule (IP mobiles partagées en CGNAT → faux positifs sinon).
4. **Endpoint filtre SMS iOS** — service minimal dédié (contraintes Apple : réponse rapide, pas de données personnelles), qui appelle l'analyseur de messages.
5. **Push** — table `push_tokens` + envoi via Expo Push API ; déclencheurs : nouvelle alerte admin, confirmation d'un signalement de l'utilisateur.
6. **Versionnage API** — préfixe `/api/mobile/v1/` pour découpler le rythme de release mobile (review stores = délais) du site web.

Aucun changement du moteur d'analyse lui-même : `lib/analyzer/` reste la source de vérité côté serveur.

---

## 5. Architecture cible

```
┌─────────────────────────────┐
│  App mobile (Expo RN)       │
│  ┌───────────┐ ┌──────────┐ │
│  │ UI (RN)   │ │ Store    │ │
│  │           │ │ (zustand)│ │
│  └───────────┘ └──────────┘ │
│  ┌─────────────────────────┐│
│  │ Modules natifs           ││
│  │ · iOS CallDirectory ext  ││
│  │ · iOS SMS Filter ext     ││
│  │ · iOS Share ext          ││
│  │ · Android CallScreening  ││
│  │ · Android Share intent   ││
│  └─────────────────────────┘│
│  ┌─────────────────────────┐│
│  │ SQLite local             ││
│  │ (blacklist sync, cache)  ││
│  └─────────────────────────┘│
└──────────┬──────────────────┘
           │ HTTPS
┌──────────▼──────────────────┐
│ Backend Next.js (existant)  │
│ /api/analyze /api/report    │
│ /api/mobile/v1/* (nouveau)  │
│ lib/analyzer/ (inchangé)    │
└──────────┬──────────────────┘
           │
   Supabase · Upstash · Mistral · Sanity
```

---

## 6. Phasage

### Phase 0 — Fondations (2–3 semaines) — ✅ démarrée (juillet 2026)

Réalisé : scaffold Expo SDK 57 dans `mobile/` (écrans Analyser/Historique/Réglages fonctionnels), endpoints `/api/mobile/v1/` (analyze, report, blacklist/phones avec ETag, config), auth légère `x-app-key` + `x-device-id` (`lib/mobile/device.ts`), rate limiting par appareil. Voir `mobile/README.md`.
- Monorepo ou repo séparé (recommandation : dossier `mobile/` dans ce repo, partage d'un package `shared/` pour types + schémas Zod).
- Setup Expo + EAS Build + custom dev client, CI (lint, tests, builds internes).
- Endpoints `/api/mobile/v1/` : auth anonyme, rate limit par appareil.

### Phase 1 — MVP "Analyser & Signaler" (4–6 semaines)
- Écrans : Accueil, Analyser (4 types), Résultat détaillé, Signaler, Historique local, Paramètres.
- Share extension iOS + intent Android (partage de texte/lien vers analyse).
- Scan QR code.
- Push notifications (alertes admin).
- Publication TestFlight + Play Internal Testing.

**Critère de sortie** : un utilisateur partage un SMS douteux depuis son app de messagerie et obtient un verdict en < 5 s.

### Phase 2 — Protection appels (5–8 semaines)
- Endpoint de sync blacklist (delta E.164).
- iOS : Call Directory Extension + background refresh.
- Android : CallScreeningService (identification puis blocage opt-in).
- Signalement post-appel en 1 tap.
- ⚠️ Review Apple/Google plus stricte sur ces permissions : prévoir 2–3 allers-retours.

### Phase 3 — Filtre SMS + engagement (4–6 semaines)
- iOS SMS Filter Extension + service serveur dédié.
- Quiz, fil blog, statistiques personnelles ("X menaces évitées ce mois").
- Éducation contextuelle (fiches "comment reconnaître" liées aux verdicts).

### Phase 4 — Consolidation
- Widgets écran d'accueil, App Intents/raccourcis Siri, Wear/watch éventuel.
- Internationalisation (l'app est FR-first).
- Modèle de soutien éventuel (dons), l'app reste gratuite — cohérent avec la mission associative.

---

## 7. Risques principaux

| Risque | Impact | Mitigation |
| --- | --- | --- |
| Refus store sur permissions appels/SMS | Bloque Phase 2/3 | Justification claire in-app, opt-in explicite, mode dégradé sans permissions |
| Limite Call Directory iOS (liste statique) | Faux négatifs récents | Sync fréquente en tâche de fond + analyse à la demande en complément |
| Volume blacklist téléphone trop faible au départ | Peu de valeur au lancement | Amorcer avec des sources ouvertes légales (listes de numéros surtaxés abusifs, etc.) + croissance communautaire |
| CGNAT / rate limiting IP | Faux positifs de blocage API | Clé de rate limit par appareil (déjà prévu §4.3) |
| RGPD (numéros = données perso) | Juridique | Blacklist locale = numéros signalés publiquement ; pas d'upload du journal d'appels ni des contacts ; DPIA avant Phase 2 |
| Coût Mistral si trafic mobile explose | Budget | Quotas par appareil, cache des verdicts, analyse regex-first (déjà la logique du moteur) |

---

## 8. Conformité stores (checklist)

- **Apple** : justifier CallKit et Message Filter dans les notes de review ; politique de confidentialité dédiée ; pas de collecte d'identifiants dans l'extension SMS ; App Privacy labels.
- **Google** : déclaration des permissions sensibles (`ROLE_CALL_SCREENING`) dans la Play Console ; formulaire "Permissions d'appel" ; Data Safety form.
- **RGPD** : consentement explicite pour push et sync blacklist ; droit à l'effacement des signalements ; mention CNIL sur le traitement des numéros signalés.

---

## 9. Estimation globale

| Phase | Durée | Livrable |
| --- | --- | --- |
| 0 | 2–3 sem. | Socle technique + API mobile |
| 1 | 4–6 sem. | MVP en beta (TestFlight / Play interne) |
| 2 | 5–8 sem. | Protection appels publiée |
| 3 | 4–6 sem. | Filtre SMS iOS + engagement |

Total : **~4 à 6 mois** jusqu'à la Phase 3 pour une équipe de 1–2 devs (dont montée en compétence sur les modules natifs Swift/Kotlin, incompressible pour les extensions).

---

## 10. Prochaines étapes immédiates

1. Valider le choix Expo RN + structure `mobile/` dans ce repo.
2. Prototyper la Call Directory Extension iOS sur un projet blanc (dérisquer le point le plus dur AVANT le MVP).
3. Spécifier `/api/mobile/v1/` (OpenAPI) et le format de sync blacklist.
4. Maquettes Figma des 6 écrans MVP.
