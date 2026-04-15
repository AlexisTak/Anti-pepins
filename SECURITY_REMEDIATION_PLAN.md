# Plan De Remediation Securite

## Objectif

Ce document priorise les actions restantes apres les premiers correctifs de securite appliques dans le code. Il sert de feuille de route pour reduire les risques les plus importants sans perdre de vue les sujets structurels.

## Correctifs deja appliques

- Le webhook newsletter est maintenant en mode fail-closed : si `NEWSLETTER_WEBHOOK_SECRET` est absent, l'envoi est refuse.
- La comparaison du secret du webhook newsletter est effectuee en temps constant.
- L'endpoint public newsletter ne revele plus si une adresse est deja abonnee.
- Un rate limiting supplementaire par email a ete ajoute sur l'inscription newsletter.
- Les reponses email admin verifient strictement l'adresse destinataire avant envoi.

## Priorite 1

### 1. Refondre l'architecture du chat admin pour supprimer les acces directs a la base depuis le navigateur

Probleme :

- Le dashboard admin lit, ecrit et supprime `chat_messages` directement depuis le client web.
- Cette architecture depend trop fortement d'une configuration RLS Supabase parfaite et stable.

Remediation :

- Deplacer toutes les operations sur `chat_messages` vers des routes serveur admin dediees.
- Limiter le navigateur a des endpoints Next.js authentifies cote serveur.
- Conserver Supabase Realtime pour le transport live si necessaire, mais supprimer les `select/insert/delete` directs cote client.

Livrables attendus :

- Route `GET /api/admin/chat/sessions`
- Route `GET /api/admin/chat/session/[id]`
- Route `POST /api/admin/chat/session/[id]/reply`
- Route `DELETE /api/admin/chat/messages` ou equivalent en archivage logique

### 2. Verifier et figer la configuration RLS live sur Supabase

Probleme :

- Le depot contient des migrations RLS, mais l'etat reel de la base de production doit etre verifie explicitement.

Remediation :

- Verifier en production que `chat_messages`, `contacts`, `reports`, `newsletter_subscriptions`, `admin_audit_log`, `analysis_history` et `temoignages` ont bien `rowsecurity = true`.
- Verifier qu'aucune policy permissive inattendue n'existe sur les tables backend-only.
- Exporter l'etat des policies et le versionner dans le depot ou dans la documentation d'exploitation.

Livrables attendus :

- Export SQL des policies en production
- Verification manuelle tracee dans une PR, un runbook ou une documentation ops

### 3. Renforcer l'authentification du webhook newsletter au-dela du secret partage

Probleme :

- Le secret statique partage reste rejouable en cas de fuite ou d'interception.

Remediation :

- Ajouter une signature HMAC via headers, par exemple `X-Webhook-Timestamp` et `X-Webhook-Signature`.
- Rejeter les requetes trop anciennes.
- Ajouter une protection anti-rejeu avec idempotency key ou nonce temporairement stocke.

Livrables attendus :

- Nouveau contrat webhook documente
- Validation HMAC cote serveur
- Protection anti-rejeu effective

## Priorite 2

### 4. Ajouter une Content Security Policy

Probleme :

- Il n'existe pas de CSP globale actuellement.

Remediation :

- Definir une CSP compatible avec Next.js et les scripts JSON-LD.
- Limiter `script-src`, `connect-src`, `img-src`, `frame-src` et `style-src` aux besoins reels.
- Preferer des nonces ou des hashes pour les scripts inline lorsque c'est possible.

Livrables attendus :

- Policy documentee dans `next.config.ts` ou via middleware
- Verification manuelle sur les pages publiques et admin

### 5. Durcir le chat public contre l'enumeration de session

Probleme :

- Les IDs de session sont generes cote client avec un format previsible base sur un timestamp.

Remediation :

- Utiliser `crypto.randomUUID()` cote client et/ou un ID de session genere cote serveur.
- Associer l'acces a l'historique a un secret de session opaque, et non au seul `sessionId`.

Livrables attendus :

- Nouveau format d'identifiant
- Validation serveur adaptee
- Rotation ou migration des anciennes sessions si necessaire

### 6. Uniformiser les secrets critiques en mode fail-closed

Probleme :

- Certains flux sensibles reposent encore sur la simple presence de variables d'environnement, sans controle centralise.

Remediation :

- Centraliser la validation des secrets critiques au demarrage.
- Refuser explicitement le boot ou la fonctionnalite lorsqu'un secret requis est absent.

Secrets a couvrir :

- `SUPABASE_SERVICE_ROLE_KEY`
- `TURNSTILE_SECRET_KEY`
- `NEWSLETTER_WEBHOOK_SECRET`
- `EMAIL_HOST`
- `EMAIL_PORT`
- `EMAIL_USER`
- `EMAIL_PASS`
- `EMAIL_FROM`

## Priorite 3

### 7. Ajouter un audit trail sur les actions admin sensibles

Probleme :

- Les reponses et suppressions admin sur `contacts` et `reports` devraient etre journalisees systematiquement.

Remediation :

- Enregistrer dans `admin_audit_log` les suppressions, reponses et consultations sensibles.
- Ajouter l'identifiant admin, la cible, l'IP et un resume de l'action effectuee.

### 8. Completer les tests de securite automatises

Ajouts recommandes :

- Tests d'auth admin sur toutes les routes `/api/admin/*`
- Tests de non-enumeration newsletter
- Tests de mode fail-closed lorsqu'un secret critique manque
- Tests de refus sur emails invalides dans les reponses admin
- Tests d'integration sur les politiques RLS si un pipeline Supabase dedie existe

## Verifications operationnelles hors code

- Verifier que les cookies Supabase sont bien `HttpOnly`, `Secure` et `SameSite` adaptes en production.
- Verifier que l'hebergement refuse HTTP et force HTTPS partout.
- Verifier que le provider SMTP impose TLS.
- Mettre en place une rotation periodique des secrets critiques.
- Restreindre l'acces au declenchement du webhook newsletter au niveau reseau si possible.

## Ordre d'execution recommande

1. Refondre le chat admin en full server-side.
2. Verifier et figer la RLS live Supabase.
3. Ajouter HMAC et anti-rejeu au webhook newsletter.
4. Ajouter une CSP.
5. Durcir les IDs et secrets de session du chat.
6. Completer l'audit trail et les tests de securite.
