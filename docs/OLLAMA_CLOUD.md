# Recette Ollama Cloud

En développement, sans limites renseignées, le fournisseur est limité à 60 tentatives par jour UTC et deux en parallèle par processus. En production, la présence d’une clé seule n’active pas le fournisseur. Les vérifications locales continuent à fonctionner sans lui.

1. En recette, renseigner **côté serveur** `OLLAMA_API_KEY` et `AI_PROVIDER=ollama`. Ne pas utiliser `NEXT_PUBLIC_*`, ni coller la clé dans un chat ou un ticket. En production, renseigner les deux limites par processus du fichier d’exemple et mettre `AI_PROVIDER_LIMITS_CONFIRMED=true` seulement après vérification d’un plafond indépendant en amont et des conditions de traitement des données. Définir aussi `AI_PUBLIC_RATE_LIMIT_CONFIRMED=true` uniquement après avoir vérifié un quota effectivement bloquant par client à la passerelle. Le limiteur local par instance ne remplace ni cette protection ni le plafond financier. Le test localhost ne valide pas ces protections de production.
2. En production, GPT-OSS 120B est le défaut pour le texte et Qwen3-VL 235B pour les captures. En développement sans réglage, Gemma reste le défaut. On peut régler séparément `OLLAMA_TEXT_MODEL` et `OLLAMA_VISION_MODEL`. Utiliser l’identifiant direct de l’API du modèle, pas le suffixe de la CLI locale `:cloud`.
3. En production, la vision est désactivée séparément tant que OLLAMA_VISION_ENABLED n’est pas explicitement activée. Faire un essai privé sur données fictives. Pour lancer la comparaison dédiée sous PowerShell après avoir chargé la clé par un canal sécurisé dans l’environnement de la commande :

```powershell
$env:OLLAMA_RUN_SYNTHETIC_BENCH = '1'
npm.cmd test -- --runInBand --coverage=false --runTestsByPath lib/analyzer/__tests__/ollama-benchmark.test.ts
Remove-Item Env:OLLAMA_RUN_SYNTHETIC_BENCH
```

Cette commande volontaire peut consommer des crédits Ollama. Elle n’utilise que six messages et une capture générée pour le test ; elle compare GPT-OSS, Gemma et Qwen sur les textes, et Gemma et Qwen sur la capture, et relève séparément le signal probabiliste de Clef 2 sur le texte. Une réponse absente ou invalide n’est pas un verdict. La comparaison est illustrative, pas un score de qualité en conditions réelles. En CI, la suite est ignorée et tous les appels d’intégration sont simulés. Valider notamment l’accès au modèle Qwen sur le compte de recette avant de le choisir pour le site.

L’adaptateur d’analyse ne journalise pas les messages, accepte seulement l’hôte attendu et n’envoie pas l’OCR à nouveau au fournisseur. Les captures peuvent néanmoins contenir des informations directement identifiantes : masquer les données inutiles avant l’envoi.

Références : [API Chat Ollama](https://docs.ollama.com/api/chat), [Gemma 4 Cloud](https://ollama.com/library/gemma4:31b-cloud), [Qwen3-VL](https://ollama.com/library/qwen3-vl), [Clef 2](https://ollama.com/library/clef-2).

## Signal expérimental Clef 2 en développement

Avec OLLAMA_CLEF_ENABLED=true dans .env.local et le serveur npm run dev, Clef 2 peut examiner en parallèle certains textes déjà éligibles à Ollama, sans contexte additionnel ni image. Le modèle principal conserve son rôle. Un signal élevé ajoute une observation à vérifier, pas un score ni une probabilité d’arnaque. Seul le texte minimisé est envoyé à la même API Ollama ; une analyse peut utiliser deux tentatives du même quota si deux créneaux sont libres. Si Clef est indisponible ou sans créneau, l’analyse reste inchangée. Aucun appel Clef sur Vercel ou sous NODE_ENV=production, même si le drapeau y est défini. Tester en développement avec des exemples fictifs, sans données personnelles.

Voir le [harnais de vérification IA](./HARNAIS_IA.md) pour les modèles par défaut en production, les limites du score et la recette.
