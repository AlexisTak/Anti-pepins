# Audit securite - Routes Admin Chat

Date: 15 avril 2026

Revues:
- `app/api/admin/chat/sessions/route.ts` (GET)
- `app/api/admin/chat/session/[sessionId]/route.ts` (GET)
- `app/api/admin/chat/session/[sessionId]/reply/route.ts` (POST)
- `app/api/admin/chat/messages/route.ts` (DELETE)

## Constats principaux

### 1. Bon - Controle d'acces: role-based access control (RBAC)

References:
- Toutes les routes utilisent `getAdminRequestContext()` qui retourne `null` si l'utilisateur n'est pas un administrateur autorise.
- Retour systematique `401` si pas d'admin context.

Avantages:
- Protection par authentification et autorisation correctement implementees.
- Pas d'exposition de donnees sensibles sans verification prealable.

### 2. Bon - Validation des identifiants de session

References:
- `app/api/admin/chat/session/[sessionId]/route.ts:18`
- `app/api/admin/chat/session/[sessionId]/reply/route.ts:10`
- Utilisation coherente du regex `SESSION_ID_RE` pour tous les parametres.

Details:
- Rejet des IDs malformes retourne `400`.
- Systematique sur toutes les routes admin.

### 3. Bon - Journalisation d'audit (logging)

References:
- `app/api/admin/chat/messages/route.ts` : appel a `logAdminAction()` apres deletion.
- `app/api/admin/chat/session/[sessionId]/reply/route.ts:62` : appel a `logAdminAction()` apres envoi de reponse.

Consequence:
- Les operations sensibles sont enregistrees avec contexte utilisateur et IP.
- Utile pour forensics et non-repudiation.

### 4. Bon - Validation des donnees en entree

References:
- `app/api/admin/chat/session/[sessionId]/reply/route.ts:13` : schema Zod pour le texte avec min/max.

Details:
- Min 1 char, max 2000 chars pour les reponses admin.
- Les donnees attendues sont validees avant utilisation.

### 5. Bon - Rejet des methodes HTTP non autorisees

References:
- Toutes les routes: retours `405 Method Not Allowed` explicites pour POST/PUT/PATCH/DELETE non implementes sur GET-only routes, etc.

### 6. Moyen - Pas de protection contre les abus volumetriques cote admin

References:
- Aucune limitation de debit (rate limit) sur les routes admin.
- A contraste avec `POST /api/chat/message` qui a un rate limit de 30 req/60s par IP.

Risque:
- Un admin compromis ou malveillant pourrait envoyer un volume important de reponses ou supprimer toutes les conversations sans friction.
- La pagination n'existe pas non plus pour les listes: un appel a `GET /api/admin/chat/sessions` retourne la liste complete pour tous les chats, qui peut exploser en taille.

Recommandation:
- Ajouter un rate limit sur `POST /api/admin/chat/session/[sessionId]/reply`.
- Implanter une pagination limitant les resultats a `GET /api/admin/chat/sessions` (ex: 50 par defaut).
- Implementer un soft-delete ou archivage au lieu d'une suppression totale de `DELETE /api/admin/chat/messages`.

### 7. Moyen - Pas de chiffrement au repos pour les messages sensibles

References:
- Les messages stockes en base sont en clair.
- Supabase le protege au niveau base par Row Level Security et credentials, mais pas a niveau message.

Risque:
- En cas d'acces non autorise a la base (fuite de credentials database), tous les messages sont exposes.
- Correspond au modele design actuel du projet, mais a considerer pour l'avenir.

Recommandation:
- Evaluer le chiffrement app-level pour les messages (ex: AES-256-GCM avec cles per-session).
- Coût: complexite en decryption, performance.

### 8. Critique pour l'integration: la table chat_sessions n'existe pas encore

References:
- La migration `supabase/migrations/20260415_add_chat_sessions_secret.sql` a ete creee pour cette correction.
- Elle doit etre executee avant de deployer le code client/server durcis.

Recommandation:
- Verifier que la migration est appliquee sur tous les environnements (dev, staging, prod) avant de deployer le nouveau code.

## Points positifs

- AuthN/AuthZ robustes et coherentes sur toutes les routes admin.
- Validation stricte des IDs de session.
- Journalisation d'audit obligatoire sur les operations sensibles.
- Validation des donnees d'entree avec Zod.
- Rejet explicite des methodes HTTP non autorisees.

## Recommandations additionnelles (priorite basse)

1. **Immutabilite des messages admins**: considerez un flag `is_edited` pour tracker les modifications ulterieus des reponses.
2. **Notification aux utilisateurs**: envoyer une notification temps reel quand un admin repond (deja implante par Supabase Realtime).
3. **Limitation de concurrence**: que se passe-t-il si deux admins repondent au meme utilisateur en parallele? Les messages arrivent tous deux; considerer un ack/lock leger.

## Changements implicites de securite

Avec la correction de la faille critique (secrets côté serveur), les routes admin sont automatiquement durcies aussi puisqu'elles extraient les messages de la meme table `chat_messages` qui ne peut etre acces que par les sessions auth clients ou les admins.

## Couverture de test

Recommandations de test pour les routes admin:

1. Verifier qu'un admin peut charger toutes les sessions et l'historique d'une session.
2. Verifier qu'un admin peut envoyer une reponse dans une session.
3. Verifier qu'un admin peut supprimer tous les messages.
4. Verifier qu'un non-admin reçoit `401` sur toutes les routes admin.
5. Verifier que la journalisation d'audit s'enregistre correctement pour chaque action.
