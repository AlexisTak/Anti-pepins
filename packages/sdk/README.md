# @anti-pepins/sdk

SDK JavaScript open source pour intégrer la détection d'arnaques Anti-Pépins dans vos applications web.

## Installation

### Via npm

```bash
npm install @anti-pepins/sdk
```

### Via CDN

Utilisez une version épinglée avec son hash d'intégrité (SRI) — voir le tag `<script>`
exact et toujours à jour sur [la page de documentation](https://anti-pepins.biscuits-ia.com/docs/sdk#installation),
générée automatiquement à partir du bundle publié (`npm run build:cdn`).

```html
<script
  src="https://anti-pepins.biscuits-ia.com/sdk/v1.0.0.js"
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

Pour une analyse complète avec IA et threat intelligence :

```ts
import { analyze } from '@anti-pepins/sdk';

const result = await analyze('https://site-suspect.com', {
  apiKey: 'ap_sk_...', // Votre clé API
  apiEndpoint: 'https://anti-pepins.biscuits-ia.com/api/sdk/v1/analyze',
  timeout: 10000,
});
```

### Widget Web Component

```html
<!-- HTML -->
<anti-pepins-widget
  api-key="ap_sk_..."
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
  api-key="ap_sk_..."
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
import { analyze, Widget } from '@anti-pepins/sdk';
import { useEffect, useState } from 'react';

function MyComponent() {
  const [result, setResult] = useState(null);

  useEffect(() => {
    Widget.init({ theme: 'light', language: 'fr' });
  }, []);

  const handleAnalyze = async (url: string) => {
    const r = await analyzeURL(url, { apiKey: 'ap_sk_...' });
    setResult(r);
  };

  return (
    <div>
      <anti-pepins-widget api-key="ap_sk_..." />
      {result && <ResultDisplay result={result} />}
    </div>
  );
}
```

### Vue

```vue
<template>
  <div>
    <anti-pepins-widget api-key="ap_sk_..." />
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
<script src="https://anti-pepins.biscuits-ia.com/sdk/v1.js"></script>
<anti-pepins-widget api-key="ap_sk_..." theme="light"></anti-pepins-widget>

<script>
  document.addEventListener('DOMContentLoaded', function() {
    AntiPepins.Widget.init();
  });
</script>
```

## Licence

MIT — Voir [LICENSE](LICENSE) pour plus de détails.

## Support

- Documentation complète : https://anti-pepins.biscuits-ia.com/docs/sdk
- Issues GitHub : https://github.com/AlexisTak/anti-pepins/issues
- Email : contact@anti-pepins.biscuits-ia.com
