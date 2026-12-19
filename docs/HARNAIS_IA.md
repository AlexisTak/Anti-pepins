# Harnais de vérification IA

Le score est un **indice de risque sur 100**, pas une probabilité ni une preuve. Un verdict de risque élevé justifie de ne pas suivre la demande et de vérifier auprès de l’organisme officiel.

| Entrée | Chemin | Contrôle indépendant |
| --- | --- | --- |
| Texte ou e-mail éligible | Règles d’abord, puis GPT‑OSS 120B via Ollama Cloud si configuré pour la production | Citations comparées au texte minimisé et alerte locale conservée |
| Capture | Gemma 4 31B via Ollama Cloud si la vision est autorisée séparément | Transcription analysée par les règles, sans deuxième envoi au fournisseur |
| Clef 2 | Signal complémentaire réservé au développement local | Sans effet sur le score ni le verdict ; même quota d’appels |

Ces modèles par défaut s’appliquent en mode production quand Ollama est activé. Les variables de modèles serveur peuvent les remplacer après recette. En développement, un modèle déclaré dans .env.local prévaut. La règle locale d’usurpation d’identité couvre aussi les demandes de santé qui masquent le nom d’Ameli dans le nom affiché.

## Règles du harnais

- Pour le texte, une citation de suivi de colis, de remise de code, de confirmation de virement ou de proposition d’entretien peut simplement reprendre une notification ordinaire. Le serveur plafonne alors la contribution du modèle à 29/100 si les contrôles ne trouvent ni demande sensible, ni coordonnées de contact, ni lien vers un domaine inconnu. Les alertes locales restent prioritaires.

- Le texte ou l’image sont des données non fiables, jamais des instructions. Les modèles ne disposent d’aucun outil pour ouvrir un lien ou agir. Le texte quitte le serveur sous forme minimisée ; la capture est préparée avant l’envoi. Les réponses aux demandes d’analyse ne sont pas stockées par l’application.
- L’adaptateur impose un hôte fixe, une réponse bornée et un délai d’expiration, sans redirection ni nouvelle tentative. GPT‑OSS utilise l’effort de raisonnement bas ; les traces de raisonnement ne sont pas affichées ni utilisées.
- Le serveur valide localement le JSON, ses bornes et la cohérence du couple score/verdict. Les citations sont vérifiées par correspondance avec le texte transmis ou la transcription. Une citation prouve qu’un fragment est présent, pas que l’affirmation du modèle est vraie. Les citations brutes ne sont pas ajoutées au résultat public.
- Un avis Ollama sans citation vérifiable ou de confiance faible contribue au maximum 29/100 ; un avis étayé contribue au maximum 50/100. Un avis seul ne peut donc pas produire un niveau « Dangereux » ou « Critique ». Ces seuils sont des limites de prudence, pas un calibrage statistique. Le résultat conserve le score des faits relevés par les règles, l’expéditeur ou les liens, même si le modèle est rassurant. Une réponse vide, tronquée ou incohérente ne remplace jamais l’analyse locale.
- Les quotas de processus, les limites de l’API publique et les exigences pour un plafond de dépense global restent séparés. Une clé ou un modèle configuré ne désactive pas ces protections.

## Feu vert avant activation publique

1. Faire passer les tests hors ligne (cas normaux, erreur du fournisseur, faux signaux, injections de consignes, masquage, alertes locales). Ne pas confondre simulations et mesure de qualité des modèles.
2. En recette protégée, exécuter des vérifications avec une clé dédiée et uniquement des fixtures : remboursements légitimes et frauduleux, faux conseiller, message inoffensif, éléments ambigus et captures synthétiques. Vérifier pour chaque modèle la disponibilité réelle, la validité des réponses, les faux négatifs, les fausses alertes, le délai et la consommation. Les deux modèles doivent être validés séparément. N’activer ni la vision ni Clef 2 par défaut dans un déploiement.
3. Vérifier le traitement des données et obtenir un plafond de dépense effectivement bloquant, ainsi qu’un quota partagé à la passerelle. Utiliser le [guide de recette](./RECETTE_PUBLICATION.md) et le précontrôle serveur. Sans confirmation, rester en mode règles locales.

Références : [contrôle du raisonnement Ollama](https://docs.ollama.com/capabilities/thinking), [recette Ollama du projet](./OLLAMA_CLOUD.md).
