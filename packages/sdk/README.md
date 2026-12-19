# @anti-pepins/sdk

SDK JavaScript open source pour intégrer la détection d'arnaques Anti-Pépins dans vos applications web.

## Installation

### Via npm

```bash
npm install @anti-pepins/sdk
```

### Via CDN

Utilisez une version épinglée avec son hash d'intégrité (SRI) — voir le tag `<script>`
exact et toujours à jour sur [la page de documentation](https://anti-pepins.vercel.app/docs/sdk#installation),
générée automatiquement à partir du bundle publié (`npm run build:cdn`).

```html
<script
  src="https://anti-pepins.vercel.app/sdk/v1.0.0.js"
  integrity="sha384-..."
  crossorigin="anonymous"></script>
```

## Utilisation

### Analyse locale (sans API)

L'analyseur fonctionne entièrement côté client avec des règles regex :

```ts
import { analyze, analyzeURL, analyzeEmail } from '@anti-pepins/sdk';

// Analyse automatique du type
const result = await analyze('https://site-suspect.com');

// Analyse explicite
const result = await analyzeURL('https://site-suspect.com');
const result = await analyzeEmail('contact@arnaque.top');
const result = await analyzePhone('+33 6 12 34 56 78');
const result = await analyzeMessage('Votre colis est bloqué...');
const result = await analyzeSMS('0612345678', 'Votre colis FR456789 est bloqué');
```

### Analyse via API (avec IA)

Sur un serveur, avec une instance distante activée par son exploitant :

```ts
import { analyze } from '@anti-pepins/sdk';

const result = await analyze('https://site-suspect.com', {
  apiKey: process.env.ANTIPEPINS_API_KEY, // Ne pas exposer côté client
  apiEndpoint: 'https://anti-pepins.vercel.app/api/sdk/v1/analyze',
  timeout: 10000,
});
```

### Configuration serveur sans base

L’analyse distante est **désactivée par défaut**. Elle nécessite des limites externes configurées et testées sur la passerelle, sans accès direct contournant ces limites, puis `SDK_GATEWAY_LIMITS_CONFIRMED=true` et `SDK_API_KEYS_JSON` côté serveur. Ne publiez pas ces variables et ne mettez jamais une clé privée dans du JavaScript navigateur ou un binaire mobile.

Chaque entrée de `SDK_API_KEYS_JSON` contient : `id` (identifiant opérateur unique), `keyHash` (SHA-256 hexadécimal minuscule d’une clé aléatoire `ap_sk_` de 48 caractères), `allowedDomains`, `allowedIps`, `quotaDaily`, `quotaMonthly`, `rateLimit` par heure et éventuellement `expiresAt` au format ISO 8601. Les listes sont explicites ; ne laissez une liste vide que si l’absence de cette restriction est intentionnelle. Les domaines déclarés sont vérifiés sur les métadonnées HTTP et ne remplacent ni le secret ni la restriction réseau. Une allowlist IP est refusée par défaut : activer `SDK_TRUST_CF_CONNECTING_IP=true` uniquement si Cloudflare écrase l’en-tête client et bloque l’accès direct à l’origine. Il n’existe aucun repli sur les en-têtes de transfert.

Les compteurs de quotas utilisent la mémoire de chaque instance et les périodes UTC. Ils ne contiennent ni contenu d’analyse ni IP, ne survivent pas au redémarrage et **ne sont pas globaux**. La passerelle doit imposer les plafonds globaux et bloquer l’accès direct. Aucun enregistrement en base n’est requis pour les clés ou l’usage. Retirez une entrée de la configuration opérateur pour révoquer sa clé. Plusieurs erreurs de configuration ou un SDK non activé ne doivent jamais rendre la route anonyme.

La demande publique de clés et les formulaires de contact ou de signalement sont fermés. Le SDK local reste disponible sans clé.

### Widget Web Component

```html
<!-- HTML -->
<anti-pepins-widget
  theme="light"
  language="fr"
  compact>
</anti-pepins-widget>

<script type="module">
  import { Widget } from '@anti-pepins/sdk';
  Widget.init();
</script>
```

### Widget avec options avancées

```html
<anti-pepins-widget
  theme="dark"
  primary-color="#FF6B35"
  border-radius="16px"
  hide-logo
  hide-footer>
</anti-pepins-widget>
```

## API Reference

### Fonctions d'analyse

| Fonction | Description |
|----------|-------------|
| `analyze(value, options)` | Analyse générique (auto-détecte le type) |
| `analyzeURL(url)` | Analyse une URL |
| `analyzeEmail(email)` | Analyse un email |
| `analyzePhone(phone)` | Analyse un numéro de téléphone |
| `analyzeSMS(phone, message)` | Analyse un SMS |
| `analyzeMessage(message)` | Analyse un message |

### Options d'analyse

```ts
interface AnalyzeOptions {
  type?: 'url' | 'email' | 'phone' | 'message' | 'text';
  context?: string;
  apiKey?: string;
  apiEndpoint?: string;
  timeout?: number; // ms, défaut: 10000
}
```

### Résultat d'analyse

```ts
interface AnalysisResult {
  analysisId: string;
  inputType: string;
  inputValue: string;
  score: number; // 0-100
  risk: 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';
  scamTypes: string[];
  recommendation: string;
  actions: string[];
  triggers: string[];
  timestamp: string;
}
```

### Widget Config

```ts
interface WidgetConfig {
  apiKey?: string;
  endpoint?: string;
  target?: string | HTMLElement;
  theme?: 'light' | 'dark' | 'auto';
  language?: 'fr' | 'en';
  primaryColor?: string;
  borderRadius?: string;
  hideLogo?: boolean;
  hideFooter?: boolean;
  compact?: boolean;
  onAnalyze?: (result: AnalysisResult) => void;
  onError?: (error: Error) => void;
}
```

## Exemples par framework

### React

```tsx
import { analyzeURL, Widget } from '@anti-pepins/sdk';
import { useEffect, useState } from 'react';

function MyComponent() {
  const [result, setResult] = useState(null);

  useEffect(() => {
    Widget.init({ theme: 'light', language: 'fr' });
  }, []);

  const handleAnalyze = async (url: string) => {
    const r = await analyzeURL(url);
    setResult(r);
  };

  return (
    <div>
      <anti-pepins-widget />
      {result && <ResultDisplay result={result} />}
    </div>
  );
}
```

### Vue

```vue
<template>
  <div>
    <anti-pepins-widget />
    <div v-if="result" class="result">
      <p>Score: {{ result.score }}/100</p>
      <p>Risque: {{ result.risk }}</p>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { Widget, analyze } from '@anti-pepins/sdk';

const result = ref(null);

onMounted(() => {
  Widget.init({ theme: 'light' });
});
</script>
```

### Vanilla JS

```html
<div id="app"></div>

<script type="module">
  import { analyze } from '@anti-pepins/sdk';

  const app = document.getElementById('app');
  app.innerHTML = `
    <input type="text" id="url" placeholder="URL à analyser">
    <button onclick="analyzeUrl()">Analyser</button>
    <div id="result"></div>
  `;

  window.analyzeUrl = async () => {
    const url = document.getElementById('url').value;
    const result = await analyze(url, { type: 'url' });

    document.getElementById('result').innerHTML = `
      <div class="result risk-${result.risk}">
        <h3>Score: ${result.score}/100</h3>
        <p>Risque: ${result.risk}</p>
        <ul>
          ${result.actions.map(a => `<li>${a}</li>`).join('')}
        </ul>
      </div>
    `;
  };
</script>
```

### WordPress

```php
<!-- Dans votre template -->
<script src="https://anti-pepins.vercel.app/sdk/v1.js"></script>
<anti-pepins-widget theme="light"></anti-pepins-widget>

<script>
  document.addEventListener('DOMContentLoaded', function() {
    AntiPepins.Widget.init();
  });
</script>
```

## Licence

MIT — Voir [LICENSE](LICENSE) pour plus de détails.

## Support

- Documentation complète : https://anti-pepins.vercel.app/docs/sdk
- Issues GitHub : https://github.com/AlexisTak/anti-pepins/issues
