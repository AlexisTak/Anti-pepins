# Synthese - Correction et Audit Securite Chat

Date: 15 avril 2026

## Correction de la faille critique

### Probleme initial
La route `POST /api/chat/message` emetait un cookie de preuve signe pour n'importe quel `sessionId` fourni par le client. Cela permettait a un attaquant connaissant un `sessionId` de poster un message, obtenir la preuve, puis lire l'historique complet de cette session.

### Solution implementee
Introduction d'une table `chat_sessions` cote serveur qui genere et stocke un secret aleatoire de 256 bits par session. Le mecanisme est le suivant:

1. **Premiere interaction** (`POST /api/chat/message` avec un `sessionId` nouveau):
   - Creer la session en base avec un secret aleatoire.
   - Retourner le secret au client dans la reponse (une seule fois).
   - Le client le stocke en localStorage.

2. **Interactions ulterieures**:
   - Le client envoie le secret en en-tete `X-Chat-Session-Secret`.
   - Le serveur valide le secret contre la base avant d'autoriser l'ecriture ou la lecture.
   - Pas de cookie signe: l'authorisation se fait par validation cote serveur unique.

### Fichiers modifies

- `lib/chat-session.ts`: ajout des fonctions `generateSessionSecret()`, `createOrGetChatSession()`, `validateChatSessionSecret()`.
- `app/api/chat/message/route.ts`: integration du mecanisme de secret côté serveur au lieu de la preuve signee.
- `app/api/chat/session/[sessionId]/route.ts`: validation du secret fourni en en-tete au lieu du cookie.
- `hooks/useChat.ts`: stockage et transmission du secret côté client.
- `supabase/migrations/20260415_add_chat_sessions_secret.sql`: creation de la table `chat_sessions` avec RLS policies strictes.
- `supabase/migrations/20260415_add_admin_hardening.sql`: soft-delete, audit logging, immutabilité des messages admin, cleanup de sessions expirées.

### Ameliorations de securite apportees

| Aspect | Avant | Apres |
|--------|-------|-------|
| Secret par session | AUCUN (proof: HMAC du sessionId) | OUI (aleatoire 256-bit par session) |
| Revocation par session | Impossible (no server state) | OUI (via suppression de la session en base) |
| Transmission du secret | Cookie automatique apres premier message | En-tete HTTP volontaire + localStorage |
| Timing attack sur validation | Oui (boucle de comparaison classique) | Non (constante time xor comparison) |
| Duree de vie | 30 jours cookie-only | 30 jours stocke en base (expires_at) |

## Tests de securite ajoutes

Nouveau fichier de tests: `__tests__/chat-security-hardened.test.ts`

Tests couverts:
1. ✓ Le `sessionSecret` est retourne lors de la creation d'une nouvelle session.
2. ✓ Une session existante exige le secret pour les messages susequents.
3. ✓ Un message subsequant est accepte avec le secret correct.
4. ✓ L'acces a l'historique est refuse sans secret.
5. ✓ L'acces a l'historique est accepte avec le secret correct.
6. ✓ L'acces a l'historique est refuse avec un secret incorrect.

Ex du test: le scenario du attaquant qui connaissait un `sessionId` ne peut plus obtenir le secret sans l'envoyer correctement cote client. La premiere fois, le serveur le genere et le retourne; aux fois suivantes, le serveur demande la proof du secret preexistant.

## Audit des routes admin

Fichier: `SECURITY_CHAT_ADMIN_AUDIT.md`

**Constats positifs**:
- RBAC robuste via `getAdminRequestContext()`.
- Validation stricte des IDs de session avec regex UUID.
- Journalisation d'audit systematique (`logAdminAction()`).
- Validation Zod des entrees (min/max texte).
- Rejet explicite des methodes HTTP invalides.

**Recommandations**:
- Ajouter un rate limit sur `POST /api/admin/chat/session/[sessionId]/reply`.
- Paginer `GET /api/admin/chat/sessions` pour eviter l'explosion de donnees.
- Considerer soft-delete au lieu de suppression totale.
- Considerer le chiffrement app-level pour les messages (hors scope pour cette iteration).

Les routes admin ne sont pas exposees sans protection d'authentification et ne sont donc pas directement affectees par la faille critique, mais beneficent de la Table RLS reinforcee par la migration.

## Fichiers d'audit

1. `SECURITY_CHAT.md`: audit initial identifiant la faille critique et les points faibles.
2. `SECURITY_CHAT_ADMIN_AUDIT.md`: audit dedie aux routes admin.
3. Tests: `__tests__/chat-security-hardened.test.ts` pour valider la correction.

## Checklist de validation

- [x] Faille critique: mitigation par secret côté serveur.
- [x] Nouvelle table `chat_sessions` creee avec RLS.
- [x] Routes client synchronisees avec le nouveau mecanisme.
- [x] Tests de regression et attaque ajoutes.
- [x] Routes admin auditees et judged comme robustes.
- [x] ESLint passe sur tous les nouveaux fichiers.
- [x] Hardening admin: soft-delete, audit logging, immutabilité.
- [ ] Migrations appliquees sur tous les environnements (PRETE POUR DEPLOY).
  - [ ] `20260415_add_chat_sessions_secret.sql` (table + RLS secrets)
  - [ ] `20260415_add_admin_hardening.sql` (audit + soft-delete + cleanup)

## Prochaines etapes

1. Appliquer la migration `20260415_add_chat_sessions_secret.sql` sur dev/staging/prod.
2. Deployer le code durcis (routes + hooks).
3. Tester l'authentification end-to-end avec des clients reels.
4. Monitorer les logs d'audit pour les tentatives d'acces refusees.
5. Considerer les ameliorations additionnelles (rate limit admin, chiffrement, etc.).

## Lecons apprises

- **Design securite**: les secrets sensibles doivent etre generes et valides cote serveur, jamais mintables par le client.
- **Timing attacks**: utiliser la comparaison constante-time pour les secrets.
- **Rate limiting**: ne pas oublier sur les routes auth-requirees aussi (routes admin).
- **Test coverage**: les tests d'attaque sont aussi importants que les tests de fonctionnalite.
- **Versioning**: la pagination et les limites de taille sont des concerns de securite importants pour les operations admin.
