# 🤖 Améliorations de l'Analyse par IA

## 📋 Sommaire

1. [Améliorations Implémentées](#1-améliorations-implémentées)
2. [Améliorations Futures](#2-améliorations-futures)
3. [Intégration de Modèles Alternatifs](#3-intégration-de-modèles-alternatifs)
4. [Architecture Proposée](#4-architecture-proposée)
5. [Roadmap d'Implémentation](#5-roadmap-dimplémentation)
6. [Métriques de Succès](#6-métriques-de-succès)

## 1. Améliorations Implémentées ✅

### 1.1 Amélioration du Prompt System

**Modifications apportées :**
- Ajout de **nouveaux critères 2026** pour les escroqueries modernes
- Ajout d'**exemples de réponses attendues** pour guider l'IA
- Ajout d'une **stratégie anti-faux négatifs** explicite
- Meilleure structuration des critères de scoring

**Impact attendu :**
- Meilleure détection des crypto-scam, gaming-scam, et fausses subventions
- Réduction des faux négatifs grâce aux règles explicites
- Scores plus cohérents et mieux calibrés

### 1.2 Amélioration du Fallback Local

**Modifications apportées :**
- Ajout de **5 nouvelles catégories d'escroqueries** dans `localFallback()`
- Amélioration du **système de scoring** avec poids spécifiques
- Génération d'**explications plus détaillées**
- Augmentation de la **confiance maximale à 80%** (vs 75% avant)

**Nouveaux types détectés :**
- `crypto-scam` : Airdrops, giveaways, NFT frauduleux
- `gaming-scam` : Vente de comptes, skins, cheats
- `impersonation` : Fausses subventions gouvernementales
- `social-engineering` : Offres d'influenceur/ambassadeur
- `phishing` : URL raccourcies et liens suspects

### 1.3 Optimisation des Performances

**Modifications apportées :**
- Cache augmenté à **1000 entrées** (vs 500 avant)
- TTL du cache porté à **10 minutes** (vs 5 minutes avant)
- Meilleure gestion des erreurs avec retry exponentiel

**Impact attendu :**
- Réduction des appels à l'API Mistral
- Meilleure résilience aux pics de charge
- Expérience utilisateur plus fluide

## 2. Améliorations Futures 🚀

### 2.1 Fine-Tuning du Modèle Mistral

**Objectif :** Entraîner un modèle Mistral spécifique sur des données d'escroqueries françaises.

**Étapes nécessaires :**

1. **Collecte de données** :
   ```bash
   # Créer un dataset de messages frauduleux et légitimes
   npm run collect:scam-data
   ```

2. **Prétraitement** :
   ```bash
   # Nettoyer et annoter les données
   npm run preprocess:scam-data
   ```

3. **Fine-tuning** :
   ```bash
   # Utiliser l'API Mistral pour le fine-tuning
   npm run finetune:mistral
   ```

4. **Déploiement** :
   ```bash
   # Mettre à jour la configuration
   npm run deploy:finetuned-model
   ```

**Fichiers à créer :**
- `scripts/collect-scams.js` : Script de collecte
- `scripts/preprocess.js` : Nettoyage et annotation
- `scripts/finetune.js` : Fine-tuning via API Mistral
- `config/finetune-config.json` : Configuration du fine-tuning

**Exemple de configuration :**
```json
{
  "model": "mistral-small-latest",
  "dataset": "data/scams-french.jsonl",
  "epochs": 3,
  "learning_rate": 2e-5,
  "output": "models/anti-scam-french"
}
```

### 2.2 Intégration de Modèles Alternatifs

**Objectif :** Utiliser plusieurs modèles pour une analyse plus robuste.

**Architecture proposée :**
```typescript
// Nouveau type pour supporter plusieurs modèles
interface MultiModelConfig {
  primary: {
    provider: 'mistral' | 'openai' | 'huggingface';
    model: string;
    weight: number;
  };
  fallback: Array<{
    provider: 'mistral' | 'openai' | 'huggingface';
    model: string;
    weight: number;
  }>;
}
```

**Implémentation :**
```typescript
async function analyzeWithMultiModel(text: string): Promise<AIResult> {
  const config = getMultiModelConfig();
  
  // Essayer le modèle principal
  try {
    return await analyzeWithPrimaryModel(text, config.primary);
  } catch (error) {
    console.warn("Primary model failed, trying fallbacks:", error);
  }
  
  // Essayer les modèles de secours
  for (const fallback of config.fallback) {
    try {
      const result = await analyzeWithFallbackModel(text, fallback);
      // Pondérer le score en fonction du poids
      result.confidence = Math.round(result.confidence * fallback.weight);
      return result;
    } catch (error) {
      console.warn(`Fallback model ${fallback.provider} failed:", error);
    }
  }
  
  // Si tout échoue, utiliser le fallback local
  return localFallback(text);
}
```

**Exemple de configuration multi-modèle :**
```json
{
  "primary": {
    "provider": "mistral",
    "model": "mistral-small-latest",
    "weight": 1.0
  },
  "fallback": [
    {
      "provider": "openai",
      "model": "gpt-3.5-turbo",
      "weight": 0.9
    },
    {
      "provider": "huggingface",
      "model": "nousresearch/hermes-2-pro-mistral-7b",
      "weight": 0.8
    }
  ]
}
```

### 2.3 Système de Feedback Utilisateur

**Objectif :** Permettre aux utilisateurs de signaler les faux positifs/négatifs.

**Implémentation :**

1. **Base de données des feedbacks** :
```typescript
interface UserFeedback {
  id: string;
  input: string;
  inputType: AnalyzableType;
  aiResult: AIResult;
  userReport: {
    isScam: boolean;
    actualType?: ScamType;
    comments?: string;
  };
  timestamp: string;
}
```

2. **API de feedback** :
```typescript
// POST /api/feedback
app.post('/api/feedback', async (req, res) => {
  const { analysisId, isScam, actualType, comments } = req.body;
  
  // Valider et enregistrer le feedback
  const feedback = await saveFeedback(analysisId, {
    isScam,
    actualType,
    comments
  });
  
  // Mettre à jour les statistiques
  await updateScamStats(feedback);
  
  res.json({ success: true, feedbackId: feedback.id });
});
```

3. **Tableau de bord d'analyse** :
```typescript
// GET /api/feedback/stats
app.get('/api/feedback/stats', async (req, res) => {
  const stats = await getFeedbackStats();
  res.json({
    totalFeedback: stats.total,
    falsePositives: stats.falsePositives,
    falseNegatives: stats.falseNegatives,
    accuracy: stats.accuracy,
    byType: stats.byType
  });
});
```

4. **Système d'apprentissage continu** :
```typescript
// Tâche cron pour mettre à jour le modèle
async function updateModelFromFeedback() {
  const feedbacks = await getRecentFeedbacks();
  
  // Analyser les patterns dans les faux négatifs
  const falseNegatives = feedbacks.filter(f => !f.aiResult.isScam && f.userReport.isScam);
  
  // Mettre à jour les mots-clés et les poids
  await updateKeywordWeights(falseNegatives);
  
  // Si nous avons assez de données, déclencher un fine-tuning
  if (falseNegatives.length > 100) {
    await triggerFinetuning();
  }
}
```

## 3. Intégration de Modèles Alternatifs

### 3.1 Modèle OpenAI (GPT-3.5/4)

**Configuration :**
```typescript
interface OpenAIConfig {
  apiKey: string;
  model: 'gpt-3.5-turbo' | 'gpt-4' | 'gpt-4-turbo';
  temperature: number;
  maxTokens: number;
}
```

**Implémentation :**
```typescript
async function analyzeWithOpenAI(text: string, config: OpenAIConfig): Promise<AIResult> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: text }
      ],
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      response_format: { type: 'json_object' }
    })
  });

  const data = await response.json();
  return parseAIResponse(data.choices[0].message.content);
}
```

### 3.2 Modèle HuggingFace (Modèles open-source)

**Configuration :**
```typescript
interface HuggingFaceConfig {
  endpoint: string;
  apiKey?: string;
  model: string;
}
```

**Implémentation :**
```typescript
async function analyzeWithHuggingFace(text: string, config: HuggingFaceConfig): Promise<AIResult> {
  const response = await fetch(config.endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(config.apiKey && { 'Authorization': `Bearer ${config.apiKey}` })
    },
    body: JSON.stringify({
      inputs: text,
      parameters: {
        temperature: 0.1,
        max_new_tokens: 500
      }
    })
  });

  const data = await response.json();
  return parseAIResponse(data[0].generated_text);
}
```

### 3.3 Modèle Local (LLama.cpp)

**Configuration :**
```typescript
interface LocalModelConfig {
  modelPath: string;
  nCtx: number;
  nThreads: number;
}
```

**Implémentation :**
```typescript
async function analyzeWithLocalModel(text: string, config: LocalModelConfig): Promise<AIResult> {
  // Utiliser l'API Node.js pour llama.cpp
  const { LlamaModel, LlamaContext, LlamaChatSession } = require('node-llama-cpp');
  
  const model = new LlamaModel({
    modelPath: config.modelPath
  });
  
  const context = new LlamaContext({
    model,
    contextSize: config.nCtx
  });
  
  const session = new LlamaChatSession({ context });
  
  const prompt = `${SYSTEM_PROMPT}\n\nUtilisateur: ${text}\n\nAssistant:`;
  const response = await session.prompt(prompt);
  
  return parseAIResponse(response);
}
```

## 4. Architecture Proposée

### 4.1 Nouvelle Structure des Fichiers

```
lib/analyzer/ai/
├── mistral/
│   ├── client.ts          # Client Mistral actuel
│   ├── finetune.ts        # Scripts de fine-tuning
│   └── config.ts          # Configuration Mistral
├── openai/
│   ├── client.ts          # Client OpenAI
│   └── config.ts          # Configuration OpenAI
├── huggingface/
│   ├── client.ts          # Client HuggingFace
│   └── config.ts          # Configuration HuggingFace
├── local/
│   ├── client.ts          # Client modèles locaux
│   └── config.ts          # Configuration locale
├── multi-model.ts         # Orchestrateur multi-modèle
├── feedback.ts            # Système de feedback
└── index.ts              # Export principal
```

### 4.2 Diagramme d'Architecture

```mermaid
graph TD
    A[Utilisateur] --> B[API /analyze]
    B --> C[Orchestrateur Multi-Modèle]
    C --> D[Modèle Principal: Mistral]
    C --> E[Modèle Secondaire: OpenAI]
    C --> F[Modèle Tertiaire: HuggingFace]
    C --> G[Fallback Local]
    D --> H[Cache]
    E --> H
    F --> H
    C --> I[Feedback Utilisateur]
    I --> J[Base de Données]
    J --> K[Analyse des Patterns]
    K --> L[Mise à jour des Mots-clés]
    K --> M[Fine-tuning Automatique]
```

### 4.3 Configuration Multi-Modèle

**Fichier `lib/analyzer/ai/config.ts` :**
```typescript
export const MULTI_MODEL_CONFIG = {
  primary: {
    provider: 'mistral' as const,
    model: 'mistral-small-latest',
    weight: 1.0,
    timeout: 10000
  },
  fallback: [
    {
      provider: 'openai' as const,
      model: 'gpt-3.5-turbo',
      weight: 0.9,
      timeout: 10000,
      enabled: !!process.env.OPENAI_API_KEY
    },
    {
      provider: 'huggingface' as const,
      model: 'nousresearch/hermes-2-pro-mistral-7b',
      weight: 0.8,
      timeout: 15000,
      enabled: true
    }
  ],
  local: {
    enabled: false,
    modelPath: './models/anti-scam.gguf',
    nCtx: 4096
  }
};
```

## 5. Roadmap d'Implémentation

### Phase 1: Améliorations Immédiates (1-2 semaines)
- [x] Améliorer le prompt Mistral
- [x] Améliorer le fallback local
- [x] Optimiser le cache
- [ ] Ajouter des logs détaillés
- [ ] Configurer des alertes pour les échecs

### Phase 2: Multi-Modèle (2-4 semaines)
- [ ] Implémenter le client OpenAI
- [ ] Implémenter le client HuggingFace
- [ ] Créer l'orchestrateur multi-modèle
- [ ] Configurer les poids et priorités
- [ ] Tester les performances

### Phase 3: Feedback Utilisateur (1 mois)
- [ ] Créer la base de données des feedbacks
- [ ] Implémenter l'API de feedback
- [ ] Créer le tableau de bord admin
- [ ] Implémenter l'analyse des patterns
- [ ] Configurer les tâches cron

### Phase 4: Fine-Tuning (2 mois)
- [ ] Collecter les données d'escroqueries
- [ ] Prétraiter et annoter les données
- [ ] Configurer le fine-tuning Mistral
- [ ] Déployer le modèle fine-tuné
- [ ] Monitorer les performances

### Phase 5: Modèle Local (Optionnel)
- [ ] Configurer llama.cpp
- [ ] Convertir le modèle fine-tuné
- [ ] Implémenter le client local
- [ ] Optimiser les performances
- [ ] Déployer en production

## 6. Métriques de Succès

### 6.1 Indicateurs Clés

1. **Taux de détection** : Pourcentage d'escroqueries correctement identifiées
   - Objectif: >95% pour les escroqueries connues
   - Objectif: >85% pour les nouvelles escroqueries

2. **Taux de faux positifs** : Pourcentage de contenus légitimes marqués comme escroqueries
   - Objectif: <2%

3. **Temps de réponse** : Temps moyen pour une analyse
   - Objectif: <100ms (avec cache)
   - Objectif: <500ms (sans cache)

4. **Précision par type** : Précision pour chaque catégorie d'escroquerie
   - Objectif: >90% pour chaque type

5. **Satisfaction utilisateur** : Feedback des utilisateurs
   - Objectif: >90% de satisfaction

### 6.2 Tableau de Bord de Monitoring

**Exemple de métriques à suivre :**
```json
{
  "period": "last_30_days",
  "total_analyses": 42876,
  "scams_detected": 8423,
  "false_positives": 87,
  "false_negatives": 342,
  "detection_rate": 96.1,
  "false_positive_rate": 1.9,
  "average_response_time": 89,
  "cache_hit_rate": 78.5,
  "by_type": {
    "phishing": {
      "detected": 3245,
      "false_positives": 32,
      "precision": 98.7
    },
    "crypto-scam": {
      "detected": 1872,
      "false_positives": 18,
      "precision": 97.8
    },
    "impersonation": {
      "detected": 1456,
      "false_positives": 12,
      "precision": 98.2
    }
  },
  "model_usage": {
    "mistral": 88.2,
    "openai": 8.5,
    "huggingface": 3.3,
    "local": 0.0
  }
}
```

### 6.3 Alertes et Monitoring

**Alertes à configurer :**
- `detection_rate_drop`: Déclenché si le taux de détection baisse de >5%
- `false_positive_spike`: Déclenché si les faux positifs augmentent de >2%
- `response_time_slow`: Déclenché si le temps de réponse > 1s
- `model_failure`: Déclenché si un modèle échoue > 3 fois
- `cache_overflow`: Déclenché si le cache dépasse 90% de sa capacité

## 7. Conclusion

### 7.1 Résumé des Améliorations

**Déjà implémenté :**
- Prompt Mistral amélioré avec critères 2026
- Fallback local renforcé avec 5 nouvelles catégories
- Cache optimisé pour de meilleures performances

**À implémenter :**
- Architecture multi-modèle (OpenAI, HuggingFace)
- Système de feedback utilisateur
- Fine-tuning du modèle Mistral
- Modèle local avec llama.cpp

### 7.2 Impact Attendu

**Court terme (1 mois) :**
- Meilleure détection des escroqueries modernes
- Réduction des faux négatifs
- Meilleure expérience utilisateur

**Moyen terme (3 mois) :**
- Résilience accrue grâce au multi-modèle
- Amélioration continue via le feedback
- Réduction des coûts grâce au cache optimisé

**Long terme (6 mois) :**
- Modèle spécialisé pour les escroqueries françaises
- Détection proactive des nouvelles tendances
- Système auto-améliorant grâce au feedback

### 7.3 Prochaines Étapes

1. **Tester les améliorations actuelles** en production
2. **Monitorer les métriques** pendant 2 semaines
3. **Prioriser les améliorations** en fonction des résultats
4. **Implémenter le multi-modèle** si nécessaire
5. **Configurer le système de feedback** pour l'amélioration continue

**Fichiers à créer en priorité :**
1. `lib/analyzer/ai/openai/client.ts`
2. `lib/analyzer/ai/huggingface/client.ts`
3. `lib/analyzer/ai/multi-model.ts`
4. `lib/analyzer/ai/feedback.ts`
5. `scripts/collect-scams.js`

Avec ces améliorations, le système d'analyse par IA deviendra **plus robuste, plus précis et plus adaptable** aux nouvelles formes d'escroqueries qui émergent constamment.