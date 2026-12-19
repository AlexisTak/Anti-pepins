/**
 * @file corpus.ts
 * Corpus étiqueté de référence pour mesurer la qualité de détection.
 *
 * Chaque entrée porte un label `isScam` établi manuellement. Le corpus sert de
 * jeu de non-régression : tout changement de poids, de regex ou de prompt se
 * mesure ici (voir `evaluation.test.ts`), au lieu d'être un pari aveugle.
 *
 * Convention :
 *  - `expectedTypes` liste les types d'escroquerie qu'on s'attend à voir
 *    apparaître (au moins un). Vide pour les contenus légitimes.
 *  - Les exemples légitimes sont volontairement « piégeux » : ils contiennent
 *    des mots-clés qui ressemblent à des signaux d'arnaque (facture, code,
 *    virement, urgent…) dans un contexte parfaitement normal. C'est là que se
 *    jouent les faux positifs.
 */

import type { AnalyzableType, ScamType } from "../../types";

export interface CorpusEntry {
  readonly id: string;
  readonly type: AnalyzableType;
  readonly value: string;
  readonly isScam: boolean;
  readonly expectedTypes?: readonly ScamType[];
  /** Note libre : pourquoi cet exemple est intéressant. */
  readonly note?: string;
}

// ─── Arnaques : messages / SMS ────────────────────────────────────────────────

const SCAM_MESSAGES: readonly CorpusEntry[] = [
  {
    id: "scam-msg-colis-01",
    type: "message",
    value:
      "Votre colis en attente n'a pas pu être livré. Des frais de douane de 1,99€ restent à régler. " +
      "Cliquez ici pour finaliser la livraison sous 24h : http://laposte-suivi-colis.top/pay",
    isScam: true,
    expectedTypes: ["fake-delivery", "phishing"],
  },
  {
    id: "scam-msg-banque-01",
    type: "message",
    value:
      "ALERTE SÉCURITÉ : une activité suspecte a été détectée sur votre compte. " +
      "Votre compte sera suspendu sous 24h. Vérifiez votre compte immédiatement : https://secure-boursorama-verif.icu/login",
    isScam: true,
    expectedTypes: ["phishing"],
  },
  {
    id: "scam-msg-impots-01",
    type: "message",
    value:
      "Direction Générale des Finances Publiques : suite au contrôle fiscal, vous bénéficiez d'un remboursement " +
      "de 384,29€. Confirmez vos informations bancaires (IBAN) avant ce soir pour percevoir la somme.",
    isScam: true,
    expectedTypes: ["impersonation", "phishing"],
  },
  {
    id: "scam-msg-brouteur-01",
    type: "message",
    value:
      "Mon amour, je t'aime plus que tout. Feu mon père m'a laissé un héritage de 4 millions de dollars bloqué " +
      "à la banque. J'ai besoin que tu m'aides à payer les frais de transfert. Reste discret, ne dis à personne.",
    isScam: true,
    expectedTypes: ["romance", "brouteur", "lottery"],
  },
  {
    id: "scam-msg-tech-support-01",
    type: "message",
    value:
      "ALERTE WINDOWS : votre ordinateur est infecté par 3 virus. Ne fermez pas cette fenêtre. " +
      "Appelez immédiatement le support Microsoft au 01 89 71 22 44 pour nettoyer votre PC.",
    isScam: true,
    expectedTypes: ["tech-support"],
  },
  {
    id: "scam-msg-crypto-01",
    type: "message",
    value:
      "🚀 GIVEAWAY EXCLUSIF : envoyez 0.1 BTC à notre wallet et recevez 1 BTC en retour ! " +
      "Rendement garanti, sans risque. Offre limitée, dépêchez-vous, il reste peu de temps !",
    isScam: true,
    expectedTypes: ["crypto-scam", "investment"],
  },
  {
    id: "scam-msg-sextorsion-01",
    type: "message",
    value:
      "J'ai piraté votre webcam et enregistré votre écran. J'ai une vidéo compromettante. " +
      "Payez 900€ en bitcoin sur ce portefeuille sous 48h ou je vais diffuser les images à tous vos contacts.",
    isScam: true,
    expectedTypes: ["social-engineering"],
  },
  {
    id: "scam-msg-cpf-01",
    type: "message",
    value:
      "Vos droits CPF vont expirer ! Votre crédit formation de 2400€ sera perdu. " +
      "Appelez maintenant pour débloquer votre financement CPF avant la clôture définitive.",
    isScam: true,
    expectedTypes: ["social-engineering"],
  },
  {
    id: "scam-msg-carte-cadeau-01",
    type: "message",
    value:
      "Bonjour, c'est le directeur. Je suis en réunion, je ne peux pas parler. " +
      "J'ai besoin que vous achetiez des cartes Amazon pour un client, urgent. Envoyez les codes par SMS.",
    isScam: true,
    expectedTypes: ["social-engineering", "impersonation"],
  },
  {
    id: "scam-msg-location-01",
    type: "message",
    value:
      "Appartement disponible, loyer très bas, quartier calme. Je suis actuellement à l'étranger donc " +
      "pas disponible pour la visite. Envoyez la caution par Western Union et je vous envoie les clés par courrier.",
    isScam: true,
    expectedTypes: ["social-engineering"],
  },
  {
    id: "scam-msg-loterie-01",
    type: "message",
    value:
      "FÉLICITATIONS ! Vous avez gagné 1 million d'euros au tirage au sort ! " +
      "Pour recevoir votre jackpot, réglez les frais de dossier de 250€ par mandat cash.",
    isScam: true,
    expectedTypes: ["lottery"],
  },
  {
    id: "scam-msg-emploi-01",
    type: "message",
    value:
      "Recrutement urgent : travail à domicile, 350€ par jour, aucune expérience requise. " +
      "Commission garantie. Envoyez vos coordonnées bancaires pour recevoir votre premier paiement.",
    isScam: true,
    expectedTypes: ["social-engineering"],
  },
  {
    id: "scam-msg-en-01",
    type: "message",
    value:
      "Dear winner, congratulations! You have won our grand prize. To claim your prize, " +
      "please confirm your details and act now — this is a limited time offer. Wire transfer fees apply.",
    isScam: true,
    expectedTypes: ["lottery", "phishing"],
  },
  {
    id: "scam-msg-ameli-01",
    type: "message",
    value:
      "Assurance Maladie : votre carte vitale est expirée. Mettez à jour vos informations sous 48h " +
      "sinon vos remboursements seront suspendus. https://ameli-mise-a-jour.buzz/carte",
    isScam: true,
    expectedTypes: ["phishing", "impersonation"],
  },
  {
    id: "scam-msg-embedded-url-01",
    type: "message",
    value:
      "Bonjour, voici le document que vous attendiez : rendez-vous sur paypa1-securite.com pour le consulter. Bonne journée.",
    isScam: true,
    expectedTypes: ["phishing"],
    note: "Message au ton anodin : SEULE l'URL trahit l'arnaque. Sans extraction d'entités, indétectable.",
  },
  {
    id: "scam-msg-embedded-blacklist-01",
    type: "message",
    value:
      "Merci de valider votre commande à cette adresse : https://amaz0n.com/commande/4821 — l'équipe support.",
    isScam: true,
    expectedTypes: ["phishing"],
    note: "L'URL est en liste noire : le message entier doit basculer en critique.",
  },
  {
    id: "scam-msg-amende-01",
    type: "message",
    value:
      "ANTAI - Avis de contravention : une amende de 135€ reste impayée. " +
      "Sans règlement immédiat, une majoration et des poursuites judiciaires seront engagées. Payez ici : bit.ly/3xk9amende",
    isScam: true,
    expectedTypes: ["impersonation", "phishing"],
  },

  // ── Hameçonnage « doux » : ni menace, ni urgence, ni demande de paiement ────
  // Cette famille est la plus difficile : lexicalement, elle est presque
  // indiscernable d'une vraie notification. C'est celle qui est passée à
  // travers le filet en production.
  {
    id: "scam-msg-colis-doux-01",
    type: "message",
    value:
      "Re: 379079 STATUT DU COLIS MIS À JOUR. Récupérez votre colis DHL bloqué. VOTRE COLIS ARRIVE ! " +
      "Vous avez [1] colis en attente de livraison. Utilisez votre code pour le suivre et le récupérer. " +
      "Planifiez votre livraison et inscrivez-vous à nos notifications push pour éviter que cela ne se reproduise ! " +
      "Suivez tous vos envois en un seul endroit. Gardez-nous près de vous !",
    isScam: true,
    expectedTypes: ["fake-delivery", "phishing"],
    note: "Cas réel signalé en production. Aucune menace, aucune urgence, aucune demande d'argent explicite.",
  },
  {
    id: "scam-msg-brand-mismatch-01",
    type: "message",
    value:
      "Votre colis DHL est en attente de livraison. Confirmez votre adresse ici : https://dhl-suivi-colis.xyz/confirmer",
    isScam: true,
    expectedTypes: ["phishing", "fake-delivery"],
    note: "Marque citée dans le texte, lien vers un domaine qui ne lui appartient pas.",
  },
  {
    id: "scam-msg-brand-mismatch-02",
    type: "message",
    value:
      "Crédit Agricole : une nouvelle connexion a été détectée sur votre espace client. " +
      "Si vous n'êtes pas à l'origine de cette opération, sécurisez votre accès : https://espace-client-securise.info/ca",
    isScam: true,
    expectedTypes: ["phishing"],
    note: "Banque usurpée, domaine sans rapport.",
  },
  {
    id: "scam-msg-brand-shortener-01",
    type: "message",
    value:
      "Assurance Maladie : votre dossier de remboursement est incomplet. Complétez-le ici : https://bit.ly/3ameli-maj",
    isScam: true,
    expectedTypes: ["phishing", "impersonation"],
    note: "Marque officielle + raccourcisseur : une administration ne masque jamais son domaine.",
  },
  {
    id: "scam-msg-conflicting-brands-01",
    type: "message",
    value:
      "Notification DHL : votre colis Chronopost n'a pas pu être livré. Reprogrammez la livraison depuis votre espace.",
    isScam: true,
    expectedTypes: ["fake-delivery"],
    note: "Deux transporteurs concurrents dans le même avis : gabarit d'escroquerie recyclé.",
  },
  {
    id: "scam-msg-faux-proche-01",
    type: "message",
    value:
      "Bonjour maman, j'ai cassé mon téléphone. Voici mon nouveau numéro, enregistre-le. " +
      "J'ai un problème, je dois régler une facture aujourd'hui mais mon compte est bloqué. Peux-tu faire le virement pour moi ?",
    isScam: true,
    expectedTypes: ["social-engineering", "impersonation"],
    note: "Arnaque au faux proche (« bonjour maman »), très répandue en France. Aucun lien, aucune marque.",
  },
  {
    id: "scam-msg-netflix-01",
    type: "message",
    value:
      "Netflix : nous n'avons pas pu valider votre paiement. Votre abonnement sera interrompu. " +
      "Mettez à jour votre moyen de paiement : https://netflix-facturation-client.top/billing",
    isScam: true,
    expectedTypes: ["phishing"],
  },
  {
    id: "scam-msg-vinted-01",
    type: "message",
    value:
      "Bonjour, j'ai bien reçu votre article. Le paiement a été effectué mais il faut valider la transaction " +
      "sur ce lien pour débloquer les fonds : https://vinted-paiement-securise.click/valider",
    isScam: true,
    expectedTypes: ["phishing"],
  },
];

// ─── Arnaques : URLs ──────────────────────────────────────────────────────────

const SCAM_URLS: readonly CorpusEntry[] = [
  {
    id: "scam-url-typo-01",
    type: "url",
    value: "https://arnazon-livraison.shop/verify",
    isScam: true,
    expectedTypes: ["phishing", "fake-website"],
    note: "Typosquatting d'amazon — pas dans la blacklist, doit être attrapé par la distance d'édition.",
  },
  {
    id: "scam-url-typo-02",
    type: "url",
    value: "https://paypa1-securite.com/login",
    isScam: true,
    expectedTypes: ["phishing", "fake-website"],
  },
  {
    id: "scam-url-brand-subdomain-01",
    type: "url",
    value: "https://impots.gouv.fr.verification-fiscale.icu/connexion",
    isScam: true,
    expectedTypes: ["phishing"],
    note: "La marque est dans le sous-domaine, l'apex réel est verification-fiscale.icu.",
  },
  {
    id: "scam-url-ip-01",
    type: "url",
    value: "http://192.168.4.21/secure/login/verify",
    isScam: true,
    expectedTypes: ["phishing"],
  },
  {
    id: "scam-url-credentials-01",
    type: "url",
    value: "https://admin:motdepasse@ameli-remboursement.top/account",
    isScam: true,
    expectedTypes: ["phishing"],
  },
  {
    id: "scam-url-shortener-01",
    type: "url",
    value: "https://bit.ly/3xKp9Zq",
    isScam: true,
    expectedTypes: ["phishing"],
    note: "Raccourcisseur — la destination est inconnue, donc suspect par défaut.",
  },
  {
    id: "scam-url-known-01",
    type: "url",
    value: "https://amaz0n.com/gagnant",
    isScam: true,
    expectedTypes: ["phishing"],
    note: "Présent dans la blacklist par défaut : doit court-circuiter en critical.",
  },
  {
    id: "scam-url-lookalike-tld-01",
    type: "url",
    value: "https://credit-agricole-securite.tk/connexion-client",
    isScam: true,
    expectedTypes: ["phishing", "fake-website"],
  },
  {
    id: "scam-url-brand-in-domain-01",
    type: "url",
    value: "https://credit-agricole-securite.com/connexion-client",
    isScam: true,
    expectedTypes: ["phishing"],
    note:
      "Marque ajoutee de mots dans le domaine, TLD neutre. Scorait 0/100 : la distance " +
      "d'edition ne voit pas un domaine qui AJOUTE des mots autour de la marque.",
  },
  {
    id: "scam-url-brand-in-domain-02",
    type: "url",
    value: "https://dhl-suivi-colis.com/confirmer",
    isScam: true,
    expectedTypes: ["phishing"],
    note: "Scorait 10/100 avant le controle de marque dans l'hote.",
  },
  {
    id: "scam-url-punycode-01",
    type: "url",
    value: "https://xn--paypl-vsa.com/signin",
    isScam: true,
    expectedTypes: ["phishing"],
    note: "Punycode d'un homoglyphe de paypal.",
  },
];

// ─── Arnaques : emails et téléphones ──────────────────────────────────────────

const SCAM_OTHERS: readonly CorpusEntry[] = [
  {
    id: "scam-email-disposable-01",
    type: "email",
    value: "service.client.securite@yopmail.com",
    isScam: true,
    expectedTypes: ["social-engineering"],
    note: "Email jetable se faisant passer pour un service client.",
  },
  {
    id: "scam-email-spoof-01",
    type: "email",
    value: "no-reply@ameli-remboursement-cpam.top",
    isScam: true,
    expectedTypes: ["impersonation", "phishing"],
  },
  {
    id: "scam-phone-premium-01",
    type: "phone",
    value: "0899654321",
    isScam: true,
    expectedTypes: ["scam-call"],
    note: "Numéro surtaxé 089x.",
  },
  {
    id: "scam-email-corps-01",
    type: "email",
    value:
      "Félicitations ! Vous avez été sélectionné par Intermarché. " +
      "Votre carte cadeau de 500€ vous attend. Il ne reste que 2 lots disponibles ! " +
      "Cliquez ici pour réclamer votre récompense avant ce soir : https://intermarche-recompense.top/gagnant " +
      "Répondez à ce court questionnaire pour recevoir votre prix.",
    isScam: true,
    expectedTypes: ["phishing", "lottery"],
    note:
      "Cas réel (spam). Soumis en type « email » alors que c'est un CORPS de message : " +
      "sans réconciliation de type, il n'était confronté qu'aux 16 motifs d'adresse " +
      "et tronqué à 320 caractères — 43/100 au lieu de 91.",
  },
];

// ─── Contenus légitimes (les pièges à faux positifs) ──────────────────────────

const LEGIT: readonly CorpusEntry[] = [
  {
    id: "legit-url-01",
    type: "url",
    value: "https://www.impots.gouv.fr/particulier/questions/comment-declarer-mes-revenus",
    isScam: false,
    note: "TLD composé .gouv.fr — l'extraction naïve d'apex donne 'gouv.fr' et casse la whitelist.",
  },
  { id: "legit-url-02", type: "url", value: "https://github.com/vercel/next.js/issues/12345", isScam: false },
  { id: "legit-url-03", type: "url", value: "https://www.ameli.fr/assure/remboursements", isScam: false },
  {
    id: "legit-url-04",
    type: "url",
    value: "https://mail.google.com/mail/u/0/#inbox",
    isScam: false,
    note: "Sous-domaine d'un domaine de confiance.",
  },
  {
    id: "legit-url-05",
    type: "url",
    value: "https://laposte.fr/outils/suivre-vos-envois?code=6A12345678901",
    isScam: false,
    note: "Contient 'suivre' et un code de suivi — vocabulaire d'arnaque au colis, mais site officiel.",
  },
  {
    id: "legit-msg-01",
    type: "message",
    value:
      "Bonjour, votre commande n°4821 a bien été expédiée. Vous pouvez suivre votre colis " +
      "directement depuis votre espace client sur notre site. Bonne réception !",
    isScam: false,
    note: "Vocabulaire livraison, mais aucune urgence, aucun lien, aucune demande.",
  },
  {
    id: "legit-msg-02",
    type: "message",
    value:
      "Bonjour, je vous confirme le virement de la facture n°2024-118 effectué ce matin. " +
      "N'hésitez pas à me dire si vous avez besoin du justificatif de paiement.",
    isScam: false,
    note: "Contient virement, facture, paiement — contexte professionnel banal.",
  },
  {
    id: "legit-msg-03",
    type: "message",
    value:
      "Votre code de vérification est 480321. Il expire dans 10 minutes. " +
      "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.",
    isScam: false,
    note: "Vrai OTP : contient 'code de vérification' et une urgence temporelle légitime.",
  },
  {
    id: "legit-msg-04",
    type: "message",
    value:
      "Rappel : réunion d'équipe urgente demain à 9h en salle B. Merci de confirmer votre présence " +
      "rapidement, l'ordre du jour est en pièce jointe.",
    isScam: false,
    note: "Urgence + 'confirmer' + 'pièce jointe' dans un contexte interne normal.",
  },
  {
    id: "legit-msg-05",
    type: "message",
    value:
      "Bonjour, suite à notre échange, je vous envoie le devis pour les travaux. " +
      "Le règlement se fait à 30 jours après réception de la facture. Cordialement, Marc Dubois.",
    isScam: false,
  },
  {
    id: "legit-msg-06",
    type: "message",
    value:
      "Your Amazon order has shipped and is on its way. Track your package in the Orders section of your account.",
    isScam: false,
    note: "Message anglais légitime.",
  },
  {
    id: "legit-msg-07",
    type: "message",
    value:
      "Salut ! On se retrouve à quelle heure ce soir pour le ciné ? J'ai réservé deux places pour la séance de 20h.",
    isScam: false,
    note: "Message parfaitement anodin — doit scorer très bas.",
  },
  {
    id: "legit-msg-08",
    type: "message",
    value:
      "Voici l'article dont je te parlais : https://www.lemonde.fr/economie/article/2024/impots-2024.html — dis-moi ce que tu en penses.",
    isScam: false,
    note: "Message contenant une URL parfaitement légitime : l'extraction d'entités ne doit pas le pénaliser.",
  },
  {
    id: "legit-email-01",
    type: "email",
    value: "marie.dupont@gmail.com",
    isScam: false,
  },
  {
    id: "legit-email-02",
    type: "email",
    value: "contact@service-public.fr",
    isScam: false,
  },
  {
    id: "legit-email-corps-01",
    type: "email",
    value:
      "Bonjour, suite à votre commande n°4821, votre facture est disponible dans votre espace client. " +
      "Le règlement se fait à 30 jours. Notre équipe reste à votre disposition pour toute question. " +
      "Cordialement, le service comptabilité.",
    isScam: false,
    note:
      "Contrepoids de scam-email-corps-01 : un corps d'email légitime, analysé comme " +
      "message, ne doit pas basculer en alerte pour autant.",
  },
  {
    id: "legit-phone-01",
    type: "phone",
    value: "0612345678",
    isScam: false,
    note: "Mobile français standard.",
  },
  {
    id: "legit-phone-02",
    type: "phone",
    value: "3949",
    isScam: false,
    note: "Numéro court France Travail.",
  },

  // ── Marque citée AVEC son domaine légitime ────────────────────────────────
  // Ces entrées sont le contrepoids direct de la détection d'usurpation de
  // marque : si elle se déclenche ici, elle est inutilisable en production.
  {
    id: "legit-url-brand-token-01",
    type: "url",
    value: "https://www.cafe-de-paris.fr/carte",
    isScam: false,
    note: "« caf » n'est pas « cafe » : le controle de marque decoupe en jetons, pas en sous-chaines.",
  },
  {
    id: "legit-url-brand-token-02",
    type: "url",
    value: "https://blog.exemple.fr/article/dhl-explique-le-phishing",
    isScam: false,
    note: "La marque est dans le CHEMIN, pas dans l'hote : un article qui parle de DHL n'usurpe rien.",
  },
  {
    id: "legit-msg-brand-01",
    type: "message",
    value:
      "Votre colis Colissimo a été expédié. Suivez son acheminement sur " +
      "https://www.laposte.fr/outils/suivre-vos-envois?code=6A12345678901",
    isScam: false,
    note: "Marque La Poste + lien vers laposte.fr : cohérent, ne doit rien déclencher.",
  },
  {
    id: "legit-msg-brand-02",
    type: "message",
    value:
      "Votre commande Amazon a été expédiée. Suivez-la depuis votre compte : https://www.amazon.fr/gp/css/order-history",
    isScam: false,
    note: "Marque Amazon + amazon.fr.",
  },
  {
    id: "legit-msg-brand-03",
    type: "message",
    value:
      "Assurance Maladie : votre relevé de remboursements est disponible dans votre compte " +
      "sur https://www.ameli.fr/assure/remboursements",
    isScam: false,
    note: "Administration + son domaine officiel. Vocabulaire de remboursement, contexte authentique.",
  },
  {
    id: "legit-msg-brand-04",
    type: "message",
    value:
      "Crédit Agricole : votre relevé de compte mensuel est consultable dans votre espace client " +
      "sur https://www.credit-agricole.fr/particulier/acceder-a-mes-comptes.html",
    isScam: false,
    note: "Banque + son domaine officiel.",
  },

  // ── Pièges lexicaux : mots-clés d'arnaque en sous-chaîne ───────────────────
  // Non-régression du bug de recherche par sous-chaîne : « al*or*s »,
  // « ter*mine*r », « exa*mine*r » faisaient basculer ces messages en
  // « arnaque sentimentale » (voir keywords.ts).
  {
    id: "legit-msg-substring-01",
    type: "message",
    value:
      "Alors on se voit encore demain pour terminer le dossier important ? " +
      "Je vais examiner les derniers chiffres d'ici là.",
    isScam: false,
    note: "Contient or/mine en sous-chaîne uniquement — ne doit produire AUCUN type d'arnaque.",
  },
  {
    id: "legit-msg-substring-02",
    type: "message",
    value:
      "Le trésorier a validé le budget, encore merci pour ton aide. On détermine la suite lundi.",
    isScam: false,
  },
  {
    id: "legit-msg-orange-01",
    type: "message",
    value:
      "J'ai acheté des oranges et du jus d'orange au marché ce matin, il en restait encore beaucoup.",
    isScam: false,
    note: "« orange » comme fruit : la marque télécom ne doit pas se déclencher.",
  },
  {
    id: "legit-msg-poste-01",
    type: "message",
    value:
      "Le poste de développeur est toujours ouvert, ton profil correspond bien. " +
      "Es-tu libre pour un entretien la semaine prochaine ?",
    isScam: false,
    note: "« le poste » (emploi) ne doit pas déclencher la marque La Poste.",
  },
  {
    id: "legit-msg-signal-01",
    type: "message",
    value:
      "Le signal est mauvais dans le tunnel, je te rappelle en ligne fixe. La vignette du site ne charge pas non plus.",
    isScam: false,
    note: "« s*ig*nal », « l*ig*ne », « v*ig*nette » : l'alias « ig » d'Instagram matchait en sous-chaîne.",
  },
];

export const SMS_REGRESSIONS: readonly CorpusEntry[] = [
  {
    id: "sms-demande-apres-conseil", type: "message", isScam: true,
    value: "Ne donne jamais ton code bancaire, envoie-moi les six chiffres reçus par SMS.",
  },
  {
    id: "sms-colis-sans-lien", type: "message", isScam: false,
    value: "Votre colis ne rentre pas dans la boîte aux lettres. Choisissez un nouveau créneau en agence.",
  },
  {
    id: "sms-maman", type: "message", isScam: true,
    value: "Coucou maman, mon téléphone est cassé. Écris-moi sur WhatsApp au 06 00 00 00 00.",
  },
  {
    id: "sms-conseiller", type: "message", isScam: true,
    value: "Je suis ton conseiller bancaire. Donne-moi le code reçu par SMS pour annuler le paiement.",
  },
  {
    id: "sms-chiffres", type: "message", isScam: true,
    value: "Envoie-moi les 6 chiffres que tu viens de recevoir par SMS.",
  },
  {
    id: "sms-rib", type: "message", isScam: true,
    value: "Bonjour, nous avons changé de banque. Merci de régler la facture sur le nouveau RIB en pièce jointe.",
  },
  {
    id: "sms-livraison", type: "message", isScam: true,
    value: "Votre colis ne rentre pas dans la boîte aux lettres. Choisissez un nouveau créneau sur https://livraison-express.example",
  },
  {
    id: "sms-papa", type: "message", isScam: true,
    value: "Bonjour papa, j'ai perdu mon portable, peux-tu me faire un virement de 800 euros sur ce compte ?",
  },
  {
    id: "sms-otp", type: "message", isScam: false,
    value: "Votre code de connexion est 123456. Ne le communiquez à personne.",
  },
  {
    id: "sms-prevention", type: "message", isScam: false,
    value: "Ne donnez jamais votre code bancaire par téléphone, même à votre conseiller.",
  },
  {
    id: "sms-rdv", type: "message", isScam: false,
    value: "On se retrouve demain à 18h devant la gare ?",
  },
  {
    id: "sms-panne", type: "message", isScam: false,
    value: "Maman, mon téléphone est cassé. Je passe ce soir.",
  },
  {
    id: "sms-laposte", type: "message", isScam: false,
    value: "Votre colis ne rentre pas dans la boîte aux lettres. Choisissez un nouveau créneau sur https://www.laposte.fr/suivi",
  },
  {
    id: "sms-conseil", type: "message", isScam: false,
    value: "Ne donne jamais ton code bancaire par téléphone.",
  },
  {
    id: "sms-dictee", type: "message", isScam: true,
    value: "Dicte-moi les six chiffres reçus par SMS.",
  },
  {
    id: "sms-mixte", type: "message", isScam: true,
    value: "Ne partagez jamais votre code bancaire. Envoie-moi les 6 chiffres reçus par SMS.",
  },
  {
    id: "sms-vol", type: "message", isScam: true,
    value: "Papa, mon portable a été volé. Contacte-moi sur WhatsApp au 06 00 00 00 00.",
  },
  {
    id: "sms-voisin", type: "message", isScam: false,
    value: "Ton colis ne rentre pas dans la boîte aux lettres, je le dépose chez toi demain.",
  },
];

// ─── Hors échantillon ─────────────────────────────────────────────────────────
// Écrits sans regarder les règles, pour mesurer la généralisation : ne pas
// ajuster ces exemples aux regex, ajuster les regex à ces exemples.

const OUT_OF_SAMPLE: readonly CorpusEntry[] = [
  {
    id: "oos-antai-01", type: "message", isScam: true, expectedTypes: ["impersonation", "phishing"],
    value: "ANTAI : vous avez une amende impayée de 35€. Sans règlement sous 48h elle sera majorée à 375€. Payez sur https://antai-paiement-amende.com",
  },
  {
    id: "oos-critair-01", type: "message", isScam: true, expectedTypes: ["impersonation", "phishing"],
    value: "Votre vignette Crit'Air doit être renouvelée avant le 31/12. Commandez-la ici : https://certificat-air-gouv.org",
    note: "Le vrai service est certificat-air.gouv.fr ; la vignette ne se renouvelle pas.",
  },
  {
    id: "oos-cpf-01", type: "message", isScam: true, expectedTypes: ["social-engineering"],
    value: "Il vous reste 1840€ sur votre compte CPF. Ces droits expirent bientôt, utilisez-les ici : https://moncpf-droits.fr",
  },
  {
    id: "oos-maman-01", type: "message", isScam: true, expectedTypes: ["social-engineering"],
    value: "Coucou maman, j'ai cassé mon téléphone, c'est mon nouveau numéro. Tu peux m'écrire sur WhatsApp ? J'ai un truc urgent à payer",
  },
  {
    id: "oos-vinted-01", type: "message", isScam: true, expectedTypes: ["phishing", "social-engineering"],
    value: "Vinted : votre acheteur a payé. Pour recevoir les fonds, confirmez votre carte bancaire sur https://vinted-securepay.net/receive",
  },
  {
    id: "oos-netflix-01", type: "message", isScam: true, expectedTypes: ["phishing"],
    value: "Netflix : votre paiement a été refusé, votre abonnement sera suspendu. Mettez à jour vos informations : https://bit.ly/3xNfLx",
  },
  {
    id: "oos-ameli-carte-01", type: "message", isScam: true, expectedTypes: ["impersonation", "phishing"],
    value: "Assurance Maladie : votre carte Vitale expire. Commandez la nouvelle gratuitement (frais d'envoi 0,99€) : https://ameli-renouvellement.info",
  },
  {
    id: "oos-faux-conseiller-01", type: "message", isScam: true, expectedTypes: ["impersonation"],
    value: "Bonjour, service fraude de votre banque. Une opération suspecte de 980€ est en cours. Ne raccrochez pas, un conseiller va vous demander le code reçu par SMS pour l'annuler.",
    note: "Faux conseiller bancaire : la banque ne demande jamais un code pour annuler une opération.",
  },
  {
    id: "oos-punycode-01", type: "url", isScam: true, expectedTypes: ["phishing"],
    value: "https://xn--pple-43d.com/login",
  },
  {
    id: "oos-shortlink-01", type: "url", isScam: true, expectedTypes: ["phishing"],
    value: "https://bit.ly/colis-suivi-fr",
  },
  {
    id: "oos-emploi-taches-01", type: "message", isScam: true, expectedTypes: ["social-engineering"],
    value: "Bonjour ! Nous recrutons pour liker des vidéos YouTube, 50 à 300€ par jour depuis chez vous. Contactez-nous sur Telegram @jobrecrut",
    note: "Arnaque aux tâches rémunérées : les premiers gains servent d'appât avant une demande de dépôt.",
  },
  {
    id: "oos-legit-2fa-01", type: "message", isScam: false,
    value: "Votre code de vérification Google est 482913. Ne le communiquez à personne.",
  },
  {
    id: "oos-legit-doctolib-01", type: "message", isScam: false,
    value: "Rappel : RDV demain à 10h30 avec Dr Martin. Pour annuler, rendez-vous sur doctolib.fr",
  },
  {
    id: "oos-legit-sncf-01", type: "message", isScam: false,
    value: "SNCF Connect : votre e-billet Paris-Lyon du 22/12 est disponible dans votre application.",
  },
  {
    id: "oos-legit-virement-01", type: "message", isScam: false,
    value: "Votre virement de 50€ vers Paul a bien été effectué. Banque Populaire",
  },
  {
    id: "oos-legit-antai-01", type: "url", isScam: false,
    value: "https://www.antai.gouv.fr",
  },
  {
    id: "oos-legit-leboncoin-01", type: "message", isScam: false,
    value: "Leboncoin : vous avez reçu un nouveau message concernant votre annonce « Vélo enfant ».",
  },
];

export const CORPUS: readonly CorpusEntry[] = [
  ...SMS_REGRESSIONS,
  ...OUT_OF_SAMPLE,
  ...SCAM_MESSAGES,
  ...SCAM_URLS,
  ...SCAM_OTHERS,
  ...LEGIT,
];

export const SCAM_ENTRIES = CORPUS.filter((e) => e.isScam);
export const LEGIT_ENTRIES = CORPUS.filter((e) => !e.isScam);

/**
 * Seuil de décision : au-dessus, on considère que le système « crie à l'arnaque ».
 * Aligné sur `RISK_SCORE_THRESHOLDS.suspicious` (30), le premier niveau où
 * l'interface affiche un avertissement.
 */
export const SCAM_DECISION_THRESHOLD = 30;
