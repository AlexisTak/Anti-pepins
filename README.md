# Anti-Pépins — Collectif contre les escroqueries

Anti-Pépins aide à vérifier les liens et messages suspects et oriente vers les services compétents en cas d’arnaque. Aucun compte, panneau d’administration ni base applicative n’est nécessaire.

## Parcours

- `/analyze` : analyse de lien, e-mail, téléphone ou texte par règles locales. L’IA externe et l’analyse d’images sont désactivées par défaut.
- `/quiz` : exercices versionnés, corrigés sans stocker les réponses ou l’historique.
- `/report` : orientation vers les services de signalement ; le site ne reçoit plus le dossier.

## Démarrage local

Prérequis : Node.js 24 et npm. Exécuter `npm ci`, puis `npm run dev` et ouvrir `http://localhost:3000`. La CI exécute aussi `npm run lint`, `npx tsc --noEmit`, `npm test` et `npm run build`.

## Configuration

Voir `.env.example`. Renseigner l’URL canonique. L’IA distante en production requiert un vrai plafond de coût et un quota par client vérifié à la passerelle ; le limiteur local ne suffit pas. Ne jamais mettre une clé secrète dans une variable `NEXT_PUBLIC_*`.

- Ollama Cloud : définir `AI_PROVIDER=ollama`, `OLLAMA_API_KEY` côté serveur, `OLLAMA_TEXT_MODEL=gemma4:31b` et `OLLAMA_VISION_MODEL=gemma4:31b` (alternative vision : `qwen3-vl:235b`). En production, toute activation exige `AI_PROVIDER_LIMITS_CONFIRMED=true` et les deux limites locales `AI_DAILY_CALL_LIMIT` / `AI_MAX_CONCURRENT_CALLS`. Ne l’activer qu’après vérification d’une limite globale indépendante. Sans configuration valide, l’analyse de texte reste heuristique. Si activée, l’IA traite les captures qui lui sont envoyées : masquer les informations privées avant l’envoi. Pas de garantie concernant la conservation par le fournisseur. Voir la [documentation Ollama Cloud](https://docs.ollama.com/cloud) et la [politique de confidentialité Ollama](https://ollama.com/privacy).
- L’API SDK partenaire nécessite une configuration des clés côté serveur et une limite globale en amont : voir [la documentation d’intégration](packages/sdk/README.md). Les limites en mémoire ne sont pas globales.

## Ancienne infrastructure

Les SQL versionnés sous `supabase/` sont historiques. Ils ne sont ni appelés par l’application ni joués par la CI. Retirer le code n’efface ni les anciennes données ni les sauvegardes, et ne révoque pas les anciens secrets. Voir la [recette de publication](docs/RECETTE_PUBLICATION.md).

## Contribution

Voir [CONTRIBUTING.md](CONTRIBUTING.md) pour le guide complet : workflow Git, standards de code, conventions de nommage et architecture à respecter.

En résumé :

1. Forquer le repo et créer une branche depuis `main`
2. Écrire les tests en premier (`__tests__/`)
3. Vérifier avant de pousser : `npm run lint && npx tsc --noEmit && npm test`
4. Ouvrir une Pull Request vers `Dev`

Toutes les contributions sont les bienvenues : corrections de bugs, nouvelles fonctionnalités, documentation, traductions.

---

## Licence

Ce projet est sous licence **GNU Affero General Public License v3.0**. Voir [LICENSE](LICENSE).

---

## Support

- Ouvrir une [issue GitHub](https://github.com/Biscuits-Dev/Anti-pepins/issues)

---

*Anti-Pépins est une initiative de l'association **Biscuits IA**, dédiée à la protection des utilisateurs contre les escroqueries en ligne.*
