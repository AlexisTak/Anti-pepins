# Anti-Pépins : droits et rétention (procédure interne)

> **Archive.** Ce document décrit l’ancienne architecture avec base et Redis. Ne pas appliquer ses étapes au nouveau déploiement. Voir [la recette actuelle](./RECETTE_PUBLICATION.md).

**Statut :** inventaire du code local, à confirmer avec les responsables et les opérateurs. Il ne valide ni une configuration de production ni une durée juridique ou contractuelle. Aucune purge ni extraction n’est déclenchée par ce document.

## Inventaire de travail

| Périmètre | Données et finalité observées | Preuve locale | À confirmer |
| --- | --- | --- | --- |
| Analyse ordinaire | Entrée et contexte pendant le traitement ; identifiant, type, verdict, score et date dans l’historique. Messages, texte libre et OCR remplacés dans les nouvelles entrées ordinaires. | `app/api/analyze/route.ts`, `app/api/sdk/v1/analyze/route.ts`, `lib/analyzer/database.ts`, `lib/analyzer/history-privacy.ts` | Déploiement, autres types d’entrées, anciennes lignes, échéance et recherche par référence. |
| Prestataires d’analyse | Texte ou image vers l’IA selon le chemin ; vérification d’URL, domaine ou registre public selon le type. | `lib/analyzer/ai.ts`, `threat-intel.ts`, `siret.ts`, `rna.ts` (même dossier) | Destinataires actifs, conditions contractuelles, région, rétention, journaux, sous-traitants, accès du support. |
| Cache IA | Pas de cache vision ; le cache texte exige une autorisation explicite dans le code. Clé dérivée du contenu, pas un identifiant anonyme. TTL de 24 h Redis si activé ; 5 min de validité locale côté mémoire. | `lib/analyzer/ai.ts`, `lib/analyzer/ai-cache.ts` | Préfixes historiques, TTL effectif et copies. Aucun nettoyage historique vérifié. |
| Signalements volontaires | Description, catégorie, date d’incident, montant et coordonnées si fournis ; informations techniques ; circulation éventuelle vers la modération ou la publication. | `app/api/report/route.ts`, `reports` ; signalement d’une analyse dans `reported_scams` | Champs et canaux publics, sources liées, données de tiers, pièces jointes si utilisées, délais décidés et réidentification éventuelle. |
| Contacts et courriels | Nom, adresse, objet, message, trace technique ; éventuelles réponses hors base. | `app/api/contact/route.ts`, `contacts`, `lib/admin-reply-email.ts` | Boîtes et prestataire SMTP réellement employés, archives, règles de classement et suppression. |
| Administration et sécurité | Accès, opérations administratives et événements anti-abus ; suivi éventuel des signalements SIRET. | `lib/admin-audit.ts`, migrations `20260415160000_restore_admin_audit_log.sql` et `20260715180000_create_siret_misuse_alerts.sql` | Durées des logs et sauvegardes, habilitations, alertes et export de diagnostics. |
| Traceurs | Préférences locales ; l’activation de la catégorie analytique charge les outils Vercel correspondants. | `components/CookieBanner.tsx`, `components/ConsentAwareVercelScripts.tsx` | Durées chez chaque fournisseur et effet du refus ou retrait en recette. |

Pour chaque ligne, faire approuver : finalité, base retenue, données nécessaires, personnes concernées, destinataires et transferts, propriétaire fonctionnel, durée active ou événement déclencheur, durée de sauvegarde, exceptions, preuve de purge et date de revue. Les fonctions `clean_expired_contacts`, `clean_expired_abuse_logs` et `clean_expired_audit_logs` attestent d’un mécanisme SQL prévu pour certaines tables, pas qu’un planificateur l’exécute en production.

## Demande d’exercice d’un droit

1. **Réception.** Enregistrer dans un registre à accès restreint la date, une référence interne, le droit invoqué, le canal, la personne responsable, l’échéance et l’état. Accuser réception par un canal validé. Noter le délai initial d’un mois ; si une prolongation est nécessaire, en notifier les motifs dans ce délai et consigner la nouvelle échéance.
2. **Identité et périmètre.** Demander une référence, une date ou le service concerné avant toute pièce d’identité. En cas de doute raisonnable, choisir le moyen de vérification le moins intrusif et un canal sûr. Ne pas demander de recopier le message, la capture ou les codes privés analysés. Ne pas reconstituer des données que l’outil ne conserve pas.
3. **Recherche.** Partir d’identifiants que la personne a fournis et limiter les droits, la zone temporelle et les champs. Vérifier les systèmes concernés, y compris les files d’attente, journaux et prestataires pertinents. Distinguer vérifié, non retrouvé et non vérifié.
4. **Décision.** Pour un accès, préparer une copie contrôlée et protéger les données de tiers. Pour rectification, limitation, opposition et effacement, faire valider le périmètre et les exceptions. Ne pas promettre un effacement d’une sauvegarde hors cycle : noter l’échéance réelle et la réapplication de la décision lors d’une restauration.
5. **Exécution et réponse.** Exiger une revue par une deuxième personne avant action destructive ou envoi du dossier. À défaut d’approbation, n’exécuter ni suppression ni export. Transmettre par un canal validé ; conserver dans le registre la décision, les dates, les contrôles et les preuves minimales, pas les copies complètes ni les pièces d’identité.

## Rétention : vérification sans suppression

- **Préflight isolé :** sur une base de recette contenant exclusivement des enregistrements synthétiques, vérifier les types et valeurs par défaut de `expires_at`, les déclencheurs, les rôles habilités et les tâches planifiées. Les logs des opérations ne doivent contenir ni lignes, ni corps de requête, ni adresse.
- **Échantillon et exceptions :** préparer un jeu synthétique avec ligne expirée, ligne à échéance future, échéance manquante, signalement en recours et données liées. Produire seulement des comptages par classe : admissibles, exclues, erreurs. Établir le comportement souhaité des échéances absentes et des relations entre tables.
- **Mise en œuvre future :** définir propriétaire, fréquence, approbation, surveillance et procédure de suspension. Valider le jeu synthétique avant toute activation et vérifier le comportement après restauration sans exporter de données réelles. Toute correction d’anciennes lignes ou tâche destructive requiert un plan et une autorisation séparés.
- **Critère de clôture :** preuves datées du déploiement, test de restauration et test de droits, inventaire de la rétention chez les prestataires et traitement validé des données historiques. Sans ces preuves, conserver le statut « non confirmé » dans le suivi interne et ne pas annoncer une purge effective.

Références : [RGPD, notamment articles 5, 12 à 22 et 28](https://eur-lex.europa.eu/eli/reg/2016/679/oj/fra) · [Droit d’accès, CNIL](https://www.cnil.fr/fr/repondre-une-demande-de-droit-dacces) · [Guide des durées de conservation, CNIL](https://www.cnil.fr/sites/default/files/atoms/files/guide_durees_de_conservation.pdf).
