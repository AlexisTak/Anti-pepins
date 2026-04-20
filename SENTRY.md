# Configuration de Sentry

Sentry est intégré dans ce projet pour le monitoring des erreurs et la performance.

## Setup initial

1. **Créer un compte Sentry** (si ce n'est pas déjà fait):
   - Allez sur https://sentry.io
   - Créez un compte et une organisation
   - Créez un nouveau projet pour Next.js

2. **Récupérer les credentials**:
   - DSN: Disponible dans `Settings > Projects > [Your Project] > Client Keys (DSN)`
   - Auth Token: Allez dans `Settings > Account > API > Personal Tokens`
     - Créez un token avec les scopes: `project:read`, `project:write`, `org:read`, `releases:write`
   - Organization: Visible dans l'URL ou les settings
   - Project: Le nom du projet Sentry

3. **Configurer les variables d'environnement** dans `.env.local`:
   ```bash
   NEXT_PUBLIC_SENTRY_DSN=https://xxx@xxx.ingest.sentry.io/123456
   SENTRY_ORG=your-org
   SENTRY_PROJECT=your-project
   SENTRY_AUTH_TOKEN=sntrys_xxxx
   ```

## Configuration

### Fichiers de configuration:

- **`sentry.client.config.ts`**: Configuration pour le navigateur (client-side)
  - Active les Session Replays (enregistrement des sessions utilisateur)
  - Masque le texte et les médias dans les replays pour la confidentialité
  
- **`sentry.server.config.ts`**: Configuration pour le serveur
  - Capture les erreurs serveur
  - Monitore les performances côté serveur

- **`sentry.edge.config.ts`**: Configuration pour les Edge Functions
  - Pour les middlewares et les routes Edge

- **`instrumentation.ts`**: Enregistrement et initialisation de Sentry
  - Initialise Sentry lors du démarrage de l'app

- **`next.config.ts`**: Intégration du plugin Sentry
  - Upload automatique des sourcemaps
  - Configuration webpack/turbopack

## Utilisation

### Capturer les erreurs (client-side):
```typescript
import * as Sentry from '@sentry/nextjs';

try {
  // ton code
} catch (error) {
  Sentry.captureException(error);
}
```

### Ajouter du contexte:
```typescript
import * as Sentry from '@sentry/nextjs';

Sentry.setUser({ id: userId, email: userEmail });
Sentry.captureMessage('Important action', 'info');
```

### Tracer les performances:
```typescript
import * as Sentry from '@sentry/nextjs';

const transaction = Sentry.startTransaction({ op: 'http.request' });
// ton code
transaction.finish();
```

## Monitoring de production

- **Errors**: Les erreurs non gérées sont automatiquement capturées
- **Performance**: Les traces de performance sont collectées (10% des sessions par défaut en prod)
- **Session Replays**: Les sessions avec erreurs sont enregistrées (100%), les sessions normales à 10%

## Debug et testing

Pour tester localement:
```typescript
import * as Sentry from '@sentry/nextjs';

// Génère une erreur de test (visible dans Sentry)
Sentry.captureException(new Error('Test error'));
```

## Ressources

- [Documentation Sentry Next.js](https://docs.sentry.io/platforms/javascript/guides/nextjs/)
- [Sentry Dashboard](https://sentry.io)
- [Configuration de base](https://docs.sentry.io/product/integrations/integration-platform/)
