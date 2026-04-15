# Audit de securite - API Chat

Date: 15 avril 2026

Portee:
- `app/api/chat/message/route.ts`
- `app/api/chat/session/[sessionId]/route.ts`
- dependance directe analysee pour le controle d'acces: `lib/chat-session.ts`

## Resume executif

Le perimetre audite contient une protection utile contre l'acces anonyme a l'historique, mais le mecanisme actuel de preuve de session peut etre obtenu par n'importe quel client qui connait un `sessionId` valide. En l'etat, cela ouvre un contournement d'autorisation sur l'historique du chat.

Verdict:
- Niveau de risque global: eleve
- Point le plus critique: la route d'ecriture emet un cookie de preuve pour tout `sessionId` fourni par le client, alors que la route de lecture fait confiance a cette preuve seule.

## Constats principaux

### 1. Critique - Contournement d'autorisation sur l'historique via emission libre de preuve

References:
- `app/api/chat/message/route.ts:52`
- `app/api/chat/message/route.ts:75`
- `app/api/chat/message/route.ts:76`
- `app/api/chat/message/route.ts:78`
- `app/api/chat/session/[sessionId]/route.ts:27`
- `app/api/chat/session/[sessionId]/route.ts:28`

Description:
- `POST /api/chat/message` verifie uniquement le format UUID du `sessionId` et accepte les messages `sender=user`.
- Apres insertion, la route genere une preuve (`createChatSessionProof(rawBody.sessionId)`) puis la place dans un cookie HttpOnly pour ce `sessionId`.
- `GET /api/chat/session/[sessionId]` autorise ensuite la lecture de l'historique si ce cookie contient une preuve valide pour le meme `sessionId`.

Impact:
- Si un attaquant apprend le `sessionId` d'une victime, il peut poster un message dans cette session, recevoir un cookie de preuve valide, puis lire tout l'historique de cette session.
- Cela touche a la fois la confidentialite et l'integrite des conversations.

Scenario d'abus:
1. L'attaquant obtient un `sessionId` valide.
2. Il appelle `POST /api/chat/message` avec ce `sessionId`.
3. Le serveur renvoie `201` et pose le cookie `chat_session_<sessionId>`.
4. L'attaquant appelle `GET /api/chat/session/<sessionId>` avec ce cookie.
5. Le serveur renvoie l'historique complet.

Pourquoi c'est la racine du probleme:
- La preuve de session n'est pas une preuve d'appartenance preexistante.
- Elle est mintable a la demande par n'importe quel client tant qu'il fournit un `sessionId` syntaxiquement valide.

Recommandation:
- Ne jamais emettre une preuve de lecture simplement parce qu'un client a poste un message avec un `sessionId` choisi cote client.
- Introduire un secret de session aleatoire, genere cote serveur, stocke en base et associe a la session.
- Exiger ce secret pour toute lecture et pour toute ecriture sur une session deja existante.
- Variante acceptable: creer la session cote serveur au premier message, retourner un identifiant opaque + secret de session, puis refuser toute reutilisation de session sans preuve preexistante correspondante.

### 2. Moyen - Preuve rejouable et sans expiration cote serveur

References:
- `lib/chat-session.ts:2`
- `lib/chat-session.ts:32`
- `lib/chat-session.ts:36`
- `lib/chat-session.ts:51`
- `lib/chat-session.ts:55`
- `lib/chat-session.ts:60`
- `app/api/chat/session/[sessionId]/route.ts:28`

Description:
- La preuve est un HMAC deterministe du seul `sessionId`.
- Elle ne contient ni horodatage, ni nonce, ni identifiant d'emission.
- La duree de vie de 30 jours est appliquee uniquement via le cookie (`maxAge`), pas dans la preuve elle-meme.
- Le serveur valide uniquement la signature recalculable; il ne peut donc pas invalider une preuve individuellement ni verifier son anciennete.

Impact:
- Si le cookie de preuve est copie ou exfiltre, il reste rejouable tant que le secret global ne change pas.
- Il n'existe pas de mecanisme de revocation par session.

Recommandation:
- Utiliser une preuve structuree avec expiration integree, par exemple un token signe contenant `sessionId`, `iat`, `exp` et un nonce.
- Ou mieux: stocker un secret de session aleatoire cote serveur et verifier ce secret en base.
- Reduire la duree de vie effective de la preuve et prevoir une rotation explicite.

### 3. Moyen - Reutilisation d'un secret tres sensible pour signer les preuves de chat

References:
- `lib/chat-session.ts:4`
- `lib/chat-session.ts:6`
- `lib/chat-session.ts:7`

Description:
- En l'absence de `CHAT_SESSION_SECRET`, le code reutilise `SUPABASE_SERVICE_ROLE_KEY` pour signer les preuves de session.

Impact:
- Cela augmente fortement le blast radius en cas d'exposition accidentelle du mecanisme de signature ou de mauvaise journalisation.
- Une cle de service Supabase doit rester isolee des usages applicatifs de moindre privilege.

Recommandation:
- Rendre `CHAT_SESSION_SECRET` obligatoire.
- Echouer au demarrage si cette variable n'est pas definie.
- Ne jamais reutiliser `SUPABASE_SERVICE_ROLE_KEY` hors de son usage strictement necessaire.

## Points positifs constates

- Limitation de debit en ecriture sur `POST /api/chat/message` via IP: `app/api/chat/message/route.ts:19`.
- Limitation de debit en lecture d'historique via IP: `app/api/chat/session/[sessionId]/route.ts:22`.
- Validation stricte du format UUID pour `id` et `sessionId`: `app/api/chat/message/route.ts:49` et `app/api/chat/message/route.ts:52`.
- Refus des messages non `user` sur la route publique: `app/api/chat/message/route.ts:44`.
- Cookie de preuve `HttpOnly`, `SameSite=Lax`, `Secure` en production: `lib/chat-session.ts:28`, `lib/chat-session.ts:29`, `lib/chat-session.ts:30`.
- Reponses JSON avec `Cache-Control: no-store` et `X-Content-Type-Options: nosniff` via `lib/api-helpers.ts`.
- Les methodes HTTP non autorisees retournent `405` sur les deux routes.

## Durcissement complementaire recommande

- Ajouter une limite de pagination ou un plafond de messages sur `GET /api/chat/session/[sessionId]` pour eviter le chargement integral d'historiques tres volumineux.
- Sanitiser ou normaliser le texte avant stockage si ce contenu peut un jour etre reutilise en HTML, email, export ou dashboard non React.
- Ajouter un journal d'audit minimal pour les refus d'acces a l'historique et les anomalies de session.

## Tests de securite a ajouter

1. Verifier qu'un client ne peut pas obtenir une preuve sur une session deja existante sans secret de session preexistant.
2. Verifier qu'une preuve expiree ou revoquee ne permet plus l'acces a l'historique.
3. Verifier qu'une session ne peut pas etre reprise avec le seul `sessionId`.
4. Verifier qu'un secret dedie au chat est obligatoire au demarrage.

## Notes de verification

- Les tests existants de `__tests__/chat-security.test.ts` passent sur les protections actuelles.
- La commande Jest lancee pendant l'audit retourne toutefois un code de sortie non nul a cause des seuils globaux de couverture, pas a cause d'un echec fonctionnel des tests du chat.
