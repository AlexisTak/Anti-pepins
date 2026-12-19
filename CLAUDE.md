# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # start dev server (Next.js)
npm run build      # production build
npm run lint       # ESLint
npm test           # Jest
```

## Git Workflow

**Une branche par fonctionnalité** — Chaque nouvelle feature doit être développée dans sa propre branche :

```bash
git checkout main
git checkout -b feat/<nom-de-la-feature>
# ... développement, commits atomiques ...
git push -u origin feat/<nom-de-la-feature>
```

Conventions de nommage :
- `feat/<description>` — nouvelle fonctionnalité
- `fix/<description>` — correction de bug
- `docs/<description>` — documentation
- `refactor/<description>` — refactorisation sans changement fonctionnel

Toujours créer la branche depuis `main` (ou la branche de développement désignée).

Tests live in `lib/analyzer/__tests__/`, `lib/__tests__/` and `app/api/**/__tests__/`. `evaluation.test.ts` scores the analyzer against a labelled corpus (`fixtures/corpus.ts`) and fails if precision or recall regress — run it after any change to scoring, regexes or keywords.

## Architecture actuelle

Next.js App Router, React, TypeScript et Tailwind. Aucun espace admin ni client de base de données côté application.

- `/analyze` utilise le moteur `lib/analyzer/` ; aucun historique ou cache des soumissions.
- `/quiz` lit un catalogue versionné et corrige les réponses sans conservation.
- La page de signalement oriente vers les services compétents sans réception de formulaire.
- Préserver les contrôles Turnstile, les limites de corps et la CSP. Mistral et le SDK sont facultatifs ; les limites en mémoire ne remplacent pas un plafond global indépendant.
- Le répertoire `supabase/` est historique et n’est pas à rejouer. Voir `.env.example` et `docs/RECETTE_PUBLICATION.md`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
