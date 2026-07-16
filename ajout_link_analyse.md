# Objectif

Je souhaite transformer mon outil d'analyse d'arnaques disponible sur **https://anti-pepins.biscuits-ia.com/analyze** en un service facilement intégrable sur n'importe quel site web.

L'objectif est de permettre à un développeur d'ajouter un simple script ou une balise HTML afin d'intégrer mon outil sur son propre site, un peu comme un widget reCAPTCHA, Crisp ou Tawk.to.

---

# Ce que je veux développer

Créer un **SDK JavaScript + API publique** permettant d'intégrer l'analyse Anti Pépins.

Exemple d'intégration :

```html
<script src="https://anti-pepins.biscuits-ia.com/sdk/v1.js"></script>

<div id="anti-pepins"></div>

<script>
AntiPepins.init({
    apiKey: "API_KEY",
    target: "#anti-pepins",
    theme: "light",
    language: "fr"
});
</script>
```

Ou encore :

```html
<anti-pepins
    api-key="API_KEY"
    theme="dark"
    language="fr">
</anti-pepins>
```

via un Web Component.

---

# Fonctionnalités

Le widget doit permettre :

* analyser une URL
* analyser une adresse mail
* analyser un numéro de téléphone
* analyser un SMS
* analyser un message
* afficher un score de confiance
* afficher les raisons de la détection
* afficher les recommandations
* afficher le niveau de risque
* afficher les détails techniques
* afficher un rapport clair

Le rendu doit être responsive et personnalisable.

---

# Personnalisation

Prévoir de nombreuses options :

```js
AntiPepins.init({

 apiKey,

 language,

 theme,

 primaryColor,

 borderRadius,

 hideLogo,

 hideFooter,

 compact,

 autoHeight,

 darkMode,

 width,

 height,

 endpoint,

 locale

});
```

Possibilité de surcharger le CSS.

---

# API

Créer une API REST documentée.

Exemples :

```
POST /api/v1/analyze
```

Body :

```json
{
  "type": "url",
  "value": "https://..."
}
```

Réponse :

```json
{
  "success": true,
  "risk": "medium",
  "score": 68,
  "confidence": 92,
  "reasons": [],
  "recommendations": [],
  "details": {}
}
```

Prévoir également :

* analyse asynchrone
* limite de débit (rate limiting)
* gestion des erreurs
* validation stricte
* OpenAPI / Swagger
* versionnement de l'API

---

# Gestion des API Keys

Créer un système complet.

Chaque utilisateur peut :

* créer une ou plusieurs API Keys
* renommer une clé
* révoquer une clé
* limiter par domaine
* limiter par IP
* limiter par nombre de requêtes
* voir les statistiques d'utilisation
* voir les erreurs
* voir les journaux (logs)

Les clés doivent être stockées de façon sécurisée (hachées).

Prévoir :

* expiration
* rotation
* permissions
* quotas

---

# Dashboard développeur

Créer une interface permettant de :

* créer une API Key
* copier le code d'intégration
* consulter les statistiques
* voir les appels API
* voir la consommation
* voir les quotas
* consulter la documentation
* tester les endpoints

---

# Sécurité

Mettre en place :

* authentification par Bearer Token
* CORS configurable
* protection contre les abus
* rate limiting
* validation stricte des données
* journalisation
* protection contre les injections
* gestion des domaines autorisés
* possibilité de désactiver une clé instantanément

---

# SDK JavaScript

Créer un SDK moderne compatible :

* ES Modules
* UMD
* CDN
* npm

Exemple :

```js
import AntiPepins from "@anti-pepins/sdk";
```

Le SDK doit proposer :

```js
await AntiPepins.analyzeURL()

await AntiPepins.analyzeEmail()

await AntiPepins.analyzePhone()

await AntiPepins.analyzeSMS()

await AntiPepins.analyzeMessage()
```

---

# Widget

Créer un widget élégant avec :

* chargement asynchrone
* animation
* mode clair/sombre
* responsive
* accessibilité
* personnalisation CSS
* i18n (FR/EN dans un premier temps)

---

# Documentation

Générer automatiquement une documentation complète contenant :

* installation
* CDN
* npm
* exemples HTML
* React
* Vue
* Angular
* Astro
* Next.js
* Nuxt
* Laravel
* WordPress
* API REST
* SDK JavaScript
* exemples de réponses
* gestion des erreurs
* FAQ

---

# Architecture

Je souhaite une architecture propre, maintenable et évolutive.

Le code doit respecter les bonnes pratiques de mon projet :

* TypeScript strict
* composants réutilisables
* séparation claire frontend/backend
* sécurité renforcée
* documentation complète
* tests unitaires
* tests d'intégration
* optimisation des performances

Avant de commencer le développement, analyse l'architecture actuelle du projet Anti Pépins afin de réutiliser au maximum les composants, les services et la logique métier existants. Propose ensuite l'architecture cible, les fichiers à créer ou modifier, ainsi qu'un plan de développement par étapes. Une fois le plan validé, implémente la solution en veillant à ne pas casser les fonctionnalités existantes.