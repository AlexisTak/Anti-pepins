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
> • Historique local — jamais envoyé nulle part
> • Transfert en un geste au 33700 (service officiel anti-arnaque SMS)
> • Signalement en un formulaire court
> • Fiches pour apprendre à reconnaître les arnaques courantes
>
> Anti-Pépins est un outil d'analyse, pas un antivirus : il ne bloque rien
> automatiquement, il vous donne l'information pour décider.
>
> Gratuit, sans compte, sans publicité. Porté par l'association Biscuits IA
> (loi 1901).

**Catégorie** : Outils

**Politique de confidentialité** : https://anti-pepins.biscuits-ia.com/mentions-legales
(couvre déjà RGPD/confidentialité pour le site — à vérifier qu'elle mentionne
explicitement le traitement mobile avant soumission)

## Data Safety — ce qui est réellement transmis

Vérifié dans le code, pas supposé :

| Donnée | Collectée ? | Transmise à qui | Pourquoi |
| --- | --- | --- | --- |
| Contenu analysé (SMS/e-mail/lien/numéro) | Oui | Serveur Anti-Pépins | Nécessaire pour produire le verdict (`POST /api/sdk/v1/analyze`) |
| — même contenu, **masqué** | Oui, stocké | Table `analysis_history` (Supabase) | Tableau de bord admin — voir `lib/analyzer/database.ts:addToHistory`, masquage via `maskValue` avant écriture |
| Identifiant d'appareil (UUID aléatoire) | Oui | Serveur, avec un signalement uniquement | Limiter les abus par appareil (`POST /api/mobile/v1/report`) — jamais un identifiant publicitaire, jamais lié à un compte |
| Contenu d'un signalement (description, date, type, montant) | Oui, si l'utilisateur signale | Table `reports` (Supabase) | Signalement volontaire, avec consentement explicite dans l'app |
| E-mail de contact | Optionnel | Table `reports`, si fourni | Seulement si l'utilisateur veut être recontacté |
| Historique des vérifications | Oui, **local uniquement** | Jamais transmis | SQLite sur l'appareil (`mobile/src/db/`) |
| Identifiants publicitaires, localisation, contacts | Non | — | Jamais demandés |

Conséquence pour le formulaire Data Safety de Play Console : répondre **oui**
à « l'app collecte des données utilisateur », détailler le contenu analysé et
l'e-mail de contact optionnel comme partagés avec le développeur (pas de
tiers), et préciser qu'aucune donnée n'est vendue ni utilisée à des fins
publicitaires.

## Checklist de sortie

- [ ] Icône + splash définitifs
- [ ] Clé API applicative provisionnée (`EXPO_PUBLIC_API_KEY`, plan section 5)
- [ ] Politique de confidentialité relue pour couvrir explicitement le mobile
- [ ] `eas build --profile production --platform android`
- [ ] Compte Google Play Console + fiche store remplie
- [ ] Formulaire Data Safety rempli à partir du tableau ci-dessus
- [ ] Test interne (petit groupe) avant test fermé
- [ ] Prévoir le délai de review Google (irrégulier, plan section 8)
