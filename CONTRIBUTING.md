# Contribuer à Anti-Pépins

Merci de l'intérêt porté à ce projet. Ce document décrit comment proposer un changement.

## Prérequis

- Node.js 20+
- npm 10+
- Un compte [Supabase](https://supabase.com) pour le développement local (voir `README.md`)

## Mise en route

```bash
git clone https://github.com/Biscuits-Dev/Anti-pepins.git
cd Anti-pepins
npm install
cp .env.example .env.local   # renseigner les variables (voir README.md)
npm run dev
```

## Workflow Git

Une branche par fonctionnalité, créée depuis `main` :

```bash
git checkout main
git checkout -b feat/<nom-de-la-feature>
```

Conventions de nommage des branches :

- `feat/<description>` — nouvelle fonctionnalité
- `fix/<description>` — correction de bug
- `docs/<description>` — documentation
- `refactor/<description>` — refactorisation sans changement fonctionnel

## Avant d'ouvrir une pull request

```bash
npm run lint        # ESLint, doit passer sans erreur
npx tsc --noEmit     # TypeScript strict
npm test             # Jest — voir lib/analyzer/__tests__/ pour les tests de non-régression
npm run build        # build de production
```

Si le changement touche le scoring, les regex ou les mots-clés de l'analyseur, exécuter en particulier `lib/analyzer/__tests__/evaluation.test.ts`, qui échoue si la précision ou le rappel se dégradent par rapport au corpus étiqueté (`fixtures/corpus.ts`).

## Signaler une faille de sécurité

Ne pas ouvrir d'issue publique pour une vulnérabilité. Voir la procédure de divulgation responsable sur [`/securite`](https://anti-pepins.biscuits-ia.com/securite).

## Licence

Le site est publié sous licence [AGPL-3.0](LICENSE). Le SDK (`packages/sdk`) est publié séparément sous licence [MIT](packages/sdk/LICENSE).
