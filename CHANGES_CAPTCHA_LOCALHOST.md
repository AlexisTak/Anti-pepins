# Modifications pour désactiver Cloudflare Turnstile en localhost

## Date : 2026-07-05

## Objectif
Désactiver le CAPTCHA Cloudflare Turnstile uniquement en environnement de développement local (localhost) tout en le laissant actif en production.

## Fichiers modifiés

### 1. `components/CloudflareTurnstile.tsx`
- Ajout d'une détection automatique de l'environnement localhost
- Lorsque l'application s'exécute sur localhost, le composant affiche un message informatif au lieu du CAPTCHA
- Le composant appelle automatiquement `onSuccess` avec un token fictif `'localhost-development-token'` pour permettre aux formulaires de fonctionner

### 2. `lib/turnstile.ts`
- Ajout de la fonction `isLocalhostRequest()` pour détecter si une requête provient de localhost
- Modification de `verifyTurnstileToken()` pour accepter le token fictif `'localhost-development-token'` uniquement en environnement localhost
- Ajout d'un paramètre optionnel `request` pour passer le contexte de la requête

### 3. Routes API modifiées
Toutes les routes API qui utilisent la vérification Turnstile ont été mises à jour pour passer la requête à `verifyTurnstileToken()` :

- `app/api/contact/route.ts`
- `app/api/analyze/route.ts`
- `app/api/volunteer/route.ts`
- `app/api/temoignages/route.ts`
- `app/api/report/route.ts`
- `app/api/newsletter/route.ts`

## Comportement

### En localhost (localhost:3000, localhost:port, etc.)
- Le CAPTCHA n'est pas affiché côté client
- Un message informatif indique que le CAPTCHA est désactivé pour le développement
- Un token fictif est automatiquement généré et validé côté serveur
- Les formulaires fonctionnent normalement sans interaction utilisateur

### En production (anti-pepins.fr, etc.)
- Le CAPTCHA Cloudflare Turnstile fonctionne normalement
- La validation côté serveur nécessite un token valide de Cloudflare
- Aucun changement de comportement pour les utilisateurs finaux

## Avantages

1. **Développement facilité** : Plus besoin de compléter le CAPTCHA à chaque test en local
2. **Sécurité maintenue** : Le CAPTCHA reste actif en production
3. **Aucun impact utilisateur** : Les utilisateurs finaux ne voient aucune différence
4. **Détection automatique** : Pas besoin de configuration manuelle ou de variables d'environnement

## Test

Un test unitaire a été créé et exécuté avec succès pour vérifier :
- La détection correcte de localhost via différents en-têtes HTTP
- L'acceptation du token fictif uniquement en localhost
- Le rejet du token fictif en production

## Notes techniques

- La détection de localhost vérifie plusieurs en-têtes : `host`, `referer`, et `origin`
- Le token fictif `'localhost-development-token'` est validé uniquement si la requête provient de localhost
- Aucune modification des variables d'environnement n'est nécessaire
- Compatible avec les environnements de développement standard (Next.js dev server, Docker localhost, etc.)
