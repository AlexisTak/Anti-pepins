# Documentation SDK Anti-Pépins

Intégrez la détection d'arnaques Anti-Pépins dans vos applications web, mobile et desktop.

## Table des matières

- [Vue d'ensemble](#vue-densemble)
- [Démarrage rapide](#démarrage-rapide)
- [Installation](#installation)
- [Analyseur open source](#analyseur-open-source)
- [API Backend](#api-backend)
- [Widget](#widget)
- [Exemples par framework](#exemples-par-framework)
- [Gestion des erreurs](#gestion-des-erreurs)
- [Sécurité](#sécurité)
- [Limites et quotas](#limites-et-quotas)

---

## Vue d'ensemble

Le SDK Anti-Pépins propose deux modes d'analyse :

### 1. Analyseur local (open source)
- ✅ **Fonctionne entièrement côté client**
- ✅ **Aucun appel API requis**
- ✅ **Gratuit et illimité**
- ✅ **Open source (MIT)**
- ⚠️ Règles regex uniquement (pas d'IA)

### 2. API Backend (complète)
- ✅ **Analyse IA avec Mistral**
- ✅ **Threat intelligence (Safe Browsing, domaine age)**
- ✅ **Listes noire/blanche partagées**
- ✅ **Historique et statistiques**
- 🔑 Nécessite une API key

---

## Démarrage rapide

### Option 1 : CDN (5 lignes)

```html
<script src="https://anti-pepins.biscuits-ia.com/sdk/v1.js"></script>
<anti-pepins-widget api-key="ap_sk_..."></anti-pepins-widget>
<script>
  AntiPepins.Widget.init();
</script>
```

### Option 2 : npm

```bash
npm install @anti-pepins/sdk
```

```ts
import { analyzeURL } from '@anti-pepins/sdk';

const result = await analyzeURL('https://site-suspect.com');
console.log(`Risque: ${result.risk} (${result.score}/100)`);
```

---

## Installation

### npm / yarn / pnpm

```bash
npm install @anti-pepins/sdk
yarn add @anti-pepins/sdk
pnpm add @anti-pepins/sdk
```

### CDN

```html
<!-- ES Module -->
<script type="module">
  import { analyze } from 'https://anti-pepins.biscuits-ia.com/sdk/v1.js';
</script>

<!-- UMD (ancien navigateurs) -->
<script src="https://anti-pepins.biscuits-ia.com/sdk/v1.umd.js"></script>
<script>
  const { analyze } = window.AntiPepins;
</script>
```

### Download direct

Téléchargez les fichiers depuis :
- [`v1.js`](https://anti-pepins.biscuits-ia.com/sdk/v1.js) — ES Module
- [`v1.umd.js`](https://anti-pepins.biscuits-ia.com/sdk/v1.umd.js) — UMD
- [`v1.d.ts`](https://anti-pepins.biscuits-ia.com/sdk/v1.d.ts) — Types TypeScript

---

## Analyseur open source

L'analyseur local fonctionne sans backend. Idéal pour :
- Pré-analyse avant envoi API
- Applications offline
- Respect de la vie privée (aucune donnée envoyée)

### Utilisation de base

```ts
import { analyze } from '@anti-pepins/sdk';

// Détection automatique du type
const result = await analyze('https://site-suspect.com');

// Type explicite
const result = await analyze('contact@arnaque.top', { type: 'email' });
```

### Fonctions spécialisées

```ts
import {
  analyzeURL,
  analyzeEmail,
  analyzePhone,
  analyzeSMS,
  analyzeMessage,
} from '@anti-pepins/sdk';

// URL
const urlResult = await analyzeURL('https://paypal-secure.verify.com');
// → score: 75, risk: 'dangerous', triggers: ['typosquatting', 'suspicious-tld']

// Email
const emailResult = await analyzeEmail('support@amazon-verify.tk');
// → score: 85, risk: 'critical', triggers: ['disposable-email', 'brand-impersonation']

// Téléphone
const phoneResult = await analyzePhone('+33 8 91 23 45 67');
// → score: 50, risk: 'suspicious', triggers: ['premium-rate']

// SMS
const smsResult = await analyzeSMS('0612345678', 'Votre colis FR456 est bloqué');
// → score: 65, risk: 'dangerous', triggers: ['urgency', 'embedded-link']

// Message
const messageResult = await analyzeMessage('Cher client, votre compte va être suspendu...');
// → score: 45, risk: 'suspicious', triggers: ['threat', 'urgency']
```

### Résultat d'analyse

```ts
interface AnalysisResult {
  analysisId: string;      // "local_abc123"
  inputType: string;       // "url", "email", "phone", "message"
  inputValue: string;      // Valeur analysée (tronquée)
  score: number;           // 0-100
  risk: RiskLevel;         // "safe" | "low" | "suspicious" | "dangerous" | "critical"
  scamTypes: string[];     // ["phishing", "impersonation"]
  recommendation: string;  // "🚨 DANGER — Ce contenu..."
  actions: string[];       // ["SUPPRIMEZ ce message", "BLOQUEZ l'expéditeur"]
  triggers: string[];      // Liste des signaux détectés
  timestamp: string;       // ISO 8601
  cached: boolean;         // false pour analyse locale
}
```

### Interprétation du score

| Score | Risque | Action |
|-------|--------|--------|
| 0-20 | ✅ safe | Contenu légitime |
| 21-30 | ℹ️ low | Prudence recommandée |
| 31-50 | ⚠️ suspicious | Signaux d'alerte détectés |
| 51-70 | 🚨 dangerous | Forte probabilité d'arnaque |
| 71-100 | 🚨 critical | Arnaque avérée |

---

## API Backend

Pour une analyse complète avec IA, utilisez l'API backend.

### Obtenir une API key

1. Connectez-vous à l'admin : https://anti-pepins.biscuits-ia.com/admin
2. Allez dans "Clés API"
3. Créez une nouvelle clé
4. Copiez-la (affichée une seule fois)

### Utilisation

```ts
import { analyze } from '@anti-pepins/sdk';

const result = await analyze('https://site-suspect.com', {
  apiKey: 'ap_sk_abc123...',
  apiEndpoint: 'https://anti-pepins.biscuits-ia.com/api/sdk/v1/analyze',
  type: 'url',
  timeout: 10000,
});

console.log(result);
// {
//   score: 85,
//   risk: 'critical',
//   scamTypes: ['phishing', 'fake-website'],
//   ai: {
//     explanation: "Ce site imite le design de PayPal...",
//     indicators: ["Logo contrefait", "Formulaire de connexion suspect"],
//     confidence: 92
//   }
// }
```

### Endpoints API

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/sdk/v1/analyze` | Analyser un contenu |
| GET | `/api/sdk/v1/config` | Configuration du widget |

### Corps de requête (POST /analyze)

```json
{
  "type": "url",
  "value": "https://site-suspect.com",
  "context": "Email reçu ce matin prétendant venir de PayPal"
}
```

### Réponse

```json
{
  "success": true,
  "data": {
    "analysisId": "api_xyz789",
    "inputType": "url",
    "inputValue": "https://site-suspect.com",
    "score": 85,
    "risk": "critical",
    "scamTypes": ["phishing", "fake-website"],
    "recommendation": "🚨 DANGER — Ce site présente...",
    "actions": ["NE CLIQUEZ PAS", "SIGNALEZ sur Pharos.gouv.fr"],
    "triggers": ["typosquatting", "suspicious-tld", "brand-impersonation"],
    "regex": { "score": 65, "triggers": [...] },
    "ai": {
      "explanation": "Ce site imite le design officiel de PayPal...",
      "indicators": ["Formulaire de connexion", "Logo similaire"],
      "confidence": 92
    },
    "timestamp": "2026-07-16T10:30:00.000Z",
    "cached": false
  }
}
```

---

## Widget

Le widget Web Component s'intègre en une ligne HTML.

### HTML

```html
<anti-pepins-widget
  api-key="ap_sk_..."
  theme="light"
  language="fr">
</anti-pepins-widget>
```

### Attributs

| Attribut | Valeurs | Défaut | Description |
|----------|---------|--------|-------------|
| `api-key` | `ap_sk_...` | — | Clé API (optionnel pour analyse locale) |
| `theme` | `light`, `dark`, `auto` | `light` | Thème visuel |
| `language` | `fr`, `en` | `fr` | Langue de l'interface |
| `endpoint` | URL | API officielle | Endpoint API personnalisé |
| `compact` | — | `false` | Mode compact |
| `hide-logo` | — | `false` | Masquer le logo |
| `hide-footer` | — | `false` | Masquer le footer |
| `primary-color` | CSS color | `#FF6B35` | Couleur primaire |
| `border-radius` | CSS | `12px` | Rayon des bordures |

### JavaScript

```ts
import { Widget } from '@anti-pepins/sdk';

// Initialisation
Widget.init({
  apiKey: 'ap_sk_...',
  theme: 'dark',
  language: 'fr',
  onAnalyze: (result) => {
    console.log('Analyse terminée:', result);
  },
  onError: (error) => {
    console.error('Erreur:', error);
  },
});

// Destruction
Widget.destroy();
```

---

## Exemples par framework

### React

```tsx
'use client';

import { useEffect } from 'react';
import { Widget, analyzeURL } from '@anti-pepins/sdk';

export default function Analyzer() {
  useEffect(() => {
    Widget.init({ theme: 'light', language: 'fr' });
    return () => Widget.destroy();
  }, []);

  const handleCustomAnalyze = async (url: string) => {
    try {
      const result = await analyzeURL(url, {
        apiKey: process.env.NEXT_PUBLIC_ANTI_PEPINS_KEY,
      });
      console.log(result);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div>
      <anti-pepins-widget
        api-key={process.env.NEXT_PUBLIC_ANTI_PEPINS_KEY}
        theme="light"
      />
      <button onClick={() => handleCustomAnalyze('https://example.com')}>
        Analyser example.com
      </button>
    </div>
  );
}
```

### Vue 3

```vue
<template>
  <div class="analyzer">
    <anti-pepins-widget
      :api-key="apiKey"
      theme="light"
      language="fr"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { Widget } from '@anti-pepins/sdk';

const apiKey = import.meta.env.VITE_ANTI_PEPINS_KEY;

onMounted(() => {
  Widget.init({ apiKey, theme: 'light' });
});

onUnmounted(() => {
  Widget.destroy();
});
</script>
```

### Next.js

```tsx
// components/AntiPepinsWidget.tsx
'use client';

import { useEffect } from 'react';
import { Widget } from '@anti-pepins/sdk';

export default function AntiPepinsWidget() {
  useEffect(() => {
    Widget.init({
      apiKey: process.env.NEXT_PUBLIC_ANTI_PEPINS_KEY,
      theme: 'auto',
    });
  }, []);

  return <anti-pepins-widget />;
}
```

### Angular

```ts
// anti-pepins-widget.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Widget } from '@anti-pepins/sdk';

@Component({
  selector: 'app-anti-pepins-widget',
  template: '<anti-pepins-widget [attr.api-key]="apiKey"></anti-pepins-widget>',
})
export class AntiPepinsWidgetComponent implements OnInit, OnDestroy {
  apiKey = environment.antiPepinsKey;

  ngOnInit() {
    Widget.init({ apiKey: this.apiKey });
  }

  ngOnDestroy() {
    Widget.destroy();
  }
}
```

### WordPress

```php
// functions.php
function add_anti_pepins_widget() {
  ?>
  <script src="https://anti-pepins.biscuits-ia.com/sdk/v1.js" defer></script>
  <script>
    document.addEventListener('DOMContentLoaded', function() {
      if (window.AntiPepins) {
        AntiPepins.Widget.init({
          apiKey: '<?php echo esc_js(get_option('anti_pepins_api_key')); ?>',
          theme: 'light'
        });
      }
    });
  </script>
  <?php
}
add_action('wp_footer', 'add_anti_pepins_widget');

// Dans votre template
echo '<anti-pepins-widget></anti-pepins-widget>';
```

### Laravel Blade

```blade
{{-- resources/views/components/anti-pepins-widget.blade.php --}}
@push('scripts')
<script src="https://anti-pepins.biscuits-ia.com/sdk/v1.js" defer></script>
<script>
  document.addEventListener('DOMContentLoaded', () => {
    AntiPepins.Widget.init({
      apiKey: '{{ config('services.anti-pepins.key') }}',
      theme: '{{ config('services.anti-pepins.theme', 'light') }}'
    });
  });
</script>
@endpush

<anti-pepins-widget></anti-pepins-widget>
```

---

## Gestion des erreurs

### Erreurs courantes

```ts
import { analyze } from '@anti-pepins/sdk';

try {
  const result = await analyze('invalid-url');
} catch (error) {
  if (error instanceof Error) {
    switch (error.message) {
      case 'Trop de requêtes':
        // Rate limit dépassé
        break;
      case 'Clé API invalide':
        // Clé expirée ou révoquée
        break;
      case 'Timeout':
        // Analyse trop longue
        break;
      default:
        console.error('Erreur inconnue:', error);
    }
  }
}
```

### Callback d'erreur (widget)

```ts
Widget.init({
  apiKey: 'ap_sk_...',
  onError: (error: Error) => {
    console.error('Widget error:', error.message);
    // Afficher un message utilisateur
    alert("L'analyse n'a pas pu être effectuée. Veuillez réessayer.");
  },
});
```

---

## Sécurité

### Stockage de l'API key

**❌ Jamais côté client (code public)**

```ts
// MAUVAIS - exposé dans le bundle
const apiKey = 'ap_sk_secret123';
```

**✅ Via variable d'environnement**

```ts
// NEXT_PUBLIC_ANTI_PEPINS_KEY dans .env.local
const apiKey = process.env.NEXT_PUBLIC_ANTI_PEPINS_KEY;
```

**✅ Via proxy backend**

```ts
// app/api/analyze/route.ts
export async function POST(req: Request) {
  const { value } = await req.json();

  const result = await fetch('https://anti-pepins.biscuits-ia.com/api/sdk/v1/analyze', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.ANTI_PEPINS_KEY}`,
    },
    body: JSON.stringify({ value }),
  });

  return result;
}
```

### CORS

Configurez les domaines autorisés dans l'admin :
- https://votre-site.com
- https://*.votre-site.com (wildcard)

### Rate limiting

| Plan | Rate limit | Quota journalier | Quota mensuel |
|------|------------|------------------|---------------|
| Gratuit | 100 req/h | 1 000 | 10 000 |
| Pro | 1 000 req/h | 10 000 | 100 000 |
| Enterprise | Personnalisé | Personnalisé | Personnalisé |

---

## Support

- **Documentation complète** : https://anti-pepins.biscuits-ia.com/docs/sdk
- **GitHub** : https://github.com/AlexisTak/anti-pepins
- **Email** : contact@anti-pepins.biscuits-ia.com

---

## Licence

Le SDK est open source sous licence [MIT](packages/sdk/LICENSE).

L'API backend est un service propriétaire — l'accès nécessite une clé API valide.
