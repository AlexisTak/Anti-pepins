# Lot G — Sortie Play Store

> **Brouillon de travail.** Ce document est un point de départ factuel, pas une
> déclaration finale — à relire et valider avant toute soumission (une
> déclaration Data Safety inexacte est un motif de retrait Play Store, voir
> plan_mobile.md section 7). Rien ici n'a été soumis à Google.

## Ce que ce lot ne peut pas être fait par du code

- **Icône et splash screen** : l'app tourne encore avec les assets par défaut
  du template Expo (`assets/images/icon.png`, `splash-icon.png`). Travail de
  design visuel, pas d'ingénierie — à fournir séparément puis glisser dans
  `assets/images/`.
- **Compte Google Play Console** et **soumission réelle** : action externe
  nécessitant vos identifiants, je ne peux pas la faire à votre place.
- **`eas build --profile production`** puis **`eas submit`** : à lancer
  vous-même une fois connecté (`eas login`).

## Fiche store (brouillon)

**Nom** : Anti-Pépins

**Description courte** (≤ 80 caractères) :
> Vérifiez en secondes si un SMS, un e-mail ou un lien est une arnaque.

**Description longue** — respecte la contrainte de la section 11 du plan :
jamais « antivirus », jamais « bloque les arnaques », toujours « analyse » /
« vérifie » / « aide à repérer » :

> Anti-Pépins vous aide à vérifier en quelques secondes si un SMS, un e-mail,
> un lien ou un numéro de téléphone est une tentative d'arnaque.
>
> Collez le contenu suspect (ou partagez-le directement depuis Messages) et
> obtenez une analyse claire : niveau de risque, type d'arnaque probable,
> recommandation.
>
> • Analyse de SMS, e-mails, liens et numéros
> • Partage direct depuis vos autres applications
> • Vérification sans historique des analyses
> • Transfert en un geste au 33700 (service officiel anti-arnaque SMS)
> • Orientation vers les services officiels de signalement
> • Fiches pour apprendre à reconnaître les arnaques courantes
>
> Anti-Pépins est un outil d'analyse, pas un antivirus : il ne bloque rien
> automatiquement, il vous donne l'information pour décider.
>
> Gratuit, sans compte, sans publicité. Porté par l'association Biscuits IA
> (loi 1901).

**Catégorie** : Outils

**Politique de confidentialité** : https://anti-pepins.vercel.app/mentions-legales
(couvre déjà RGPD/confidentialité pour le site — à vérifier qu'elle mentionne
explicitement le traitement mobile avant soumission)

## Data Safety — ce qui est réellement transmis

Vérifié dans le code, pas supposé :

| Donnée | Collectée ? | Transmise à qui | Pourquoi |
| --- | --- | --- | --- |
| Contenu analysé (SMS/e-mail/lien/numéro) | Oui | Serveur Anti-Pépins | Nécessaire pour produire le verdict si le service distant est activé (`POST /api/sdk/v1/analyze`) ; pas d’écriture en base par la route |
| Signalements, e-mail associé, identifiant d’appareil | Non | Aucun destinataire via l’application | Le formulaire n’existe plus ; lien vers des services officiels sans transmettre d’information d’analyse |
| Historique des vérifications | Non | Aucun | L’app ne crée plus d’historique ; les anciens fichiers ne sont pas purgés par cette version |
| Identifiants publicitaires, localisation, contacts | Non | — | Jamais demandés |

L’analyse distante ne fonctionne que lorsque l’exploitant l’a activée et peut faire intervenir un prestataire d’analyse selon la configuration. Si elle est indisponible, l’app peut ouvrir la page web d’analyse sans joindre la saisie. Vérifier les flux, journaux de l’hébergement et prestataires réels avant de renseigner la section Sécurité des données de Play Console. L’orientation vers un service officiel ne transmet aucun contenu automatiquement.

## Checklist de sortie

- [ ] Icône + splash définitifs
- [ ] Accès mobile contrôlé par une passerelle avec quotas globaux ; ne pas embarquer une clé privée dans une application publique
- [ ] Politique de confidentialité relue pour couvrir explicitement le mobile
- [ ] `eas build --profile production --platform android`
- [ ] Compte Google Play Console + fiche store remplie
- [ ] Formulaire Data Safety rempli à partir du tableau ci-dessus
- [ ] Test interne (petit groupe) avant test fermé
- [ ] Prévoir le délai de review Google (irrégulier, plan section 8)
