# Recette de mise en production Anti-Pépins

## Profil recommandé : `rules`

Démarrer sans Ollama ni SDK distant. Le site et les quiz ne nécessitent ni Supabase, ni Redis, ni SMTP. L’analyse web reste locale aux règles du serveur : texte, SMS, e-mails, liens. Les captures restent masquées tant que la vision n’est pas approuvée. Le client mobile qui dépend du SDK distant oriente vers le site si le SDK est indisponible.

1. Faire valider le périmètre du commit sur une branche de recette. Ne pas mettre `.env.local`, ni les autres changements de travail non liés, dans le commit. Ne pas fusionner sur `main` pour faire un simple aperçu : la branche de production peut se déployer automatiquement.
2. Domaine canonique retenu : `https://anti-pepins.vercel.app`. Renseigner cette origine exacte dans `NEXT_PUBLIC_SITE_URL` du déploiement. L’ancienne production a chargé dans Chrome sur cet hôte ; cela ne valide pas le nouveau candidat ni les contrôles de trafic. Le domaine personnalisé suspendu est hors périmètre de ce lancement : ne pas rediriger vers lui. Vérifier également l’adresse de contact légale hors du domaine suspendu avant publication.
3. Vérifier le refus HTTP 429 au-delà du plafond local sans identifiant ni historique persistant. Avant toute activation de l’IA distante en production, vérifier sur la passerelle le quota effectif par client (y compris depuis le domaine canonique et sans accès direct contournant la règle), puis seulement définir `AI_PUBLIC_RATE_LIMIT_CONFIRMED=true`. Vérifier que les préférences analytiques ne déclenchent rien avant consentement.
4. Ne pas renseigner `AI_PROVIDER`. Laisser `SDK_GATEWAY_LIMITS_CONFIRMED` et `OLLAMA_VISION_ENABLED` désactivés. Dans un environnement autorisé où les variables cibles sont chargées, exécuter `node scripts/check-release-env.mjs rules`. Le script n’affiche aucune valeur et ne lit aucun fournisseur ; il ne valide ni le DNS, ni les clés, ni les quotas réels.
5. Le candidat doit passer web/SDK/mobile, tests et build. En recette Vercel protégée, vérifier accueil, analyse, quiz, aide officielle et les absences : `/admin`, `/admin/login`, `/contact` et `/api/contact` à 404 ; les API de signalement et de demande de clé retirées à 410 ; SDK distant à 503. Quizz statiques sans historique. Vérifier accessibilité de base et CSP. Les tests locaux ne remplacent ni les essais en recette réelle ni l’audit d’accessibilité.
6. Après autorisation, publier depuis le commit vérifié, contrôler à nouveau les parcours et noter le déploiement précédent. En cas de défaut, désactiver la fonction concernée par configuration et redéploiement, ou utiliser le rollback Vercel vers le déploiement précédent approuvé. Attention : remettre l’ancienne version pourrait réintroduire l’administration ou les écritures ; suspendre la publication si aucun retour acceptable n’est disponible.

Sur Vercel, le code limite une IP à 10 analyses par minute et le serveur reçoit au plus 120 analyses par minute et par instance ; seules des empreintes temporaires sont comptées dans l’application. Ce quota applicatif n’est pas synchronisé entre instances et ne remplace ni le quota de la passerelle ni un plafond de dépense.

## Ouverture Ollama séparée

- Vérifier sur le compte effectif qu’un plafond réellement bloquant coupe les requêtes à épuisement, sans recharge ni dépassement facturé. Un e-mail d’alerte, un limiteur HTTP ou les compteurs par processus ne sont pas un plafond financier global. Sans preuve, ne pas positionner `AI_PROVIDER_LIMITS_CONFIRMED=true`.
- En recette privée, utiliser une clé dédiée et sensible côté serveur, uniquement avec données fictives. Configurer `AI_PROVIDER=ollama`, `OLLAMA_API_KEY`, `AI_DAILY_CALL_LIMIT` et `AI_MAX_CONCURRENT_CALLS`, après validation du plafond financier et du quota indépendant par client à la passerelle. Exécuter `node scripts/check-release-env.mjs ollama`. Le test local de Gemma et Clef 2 prouve l’intégration, pas les paramètres de Vercel.
- Garder `OLLAMA_VISION_ENABLED` désactivé pour le pilote texte. Valider séparément les captures et ne l’activer que lorsque le traitement du fournisseur, la localisation, la rétention et les conditions applicables ont été vérifiés. Ne pas réutiliser la clé de développement en production. Voir [Recette Ollama](./OLLAMA_CLOUD.md).

## Ancienne infrastructure : intervention séparée

Le retrait de Mistral, Supabase et SMTP du code ne révoque pas les clés et n’efface ni comptes, ni données, ni sauvegardes. Avant toute intervention : identifier les fournisseurs, les usages encore actifs, le périmètre et la rotation ; ne jamais rejouer les migrations historiques pour retirer des données. Les noms de variables historiques sont encore présents dans Vercel et doivent être traités après validation indépendante ; ne pas effacer pendant la préparation.

Références : [Vercel : promotion et rollback](https://vercel.com/docs/deployments/promoting-a-deployment), [Ollama : tarifs et facturation](https://ollama.com/pricing), [Ollama : confidentialité](https://ollama.com/privacy).
