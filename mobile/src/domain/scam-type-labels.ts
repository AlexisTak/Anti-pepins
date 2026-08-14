import type { ScamType } from './types';

// Libellés courts pour affichage (chips écran Résultat). Les descriptions longues
// restent sur le site (fiches pédagogiques en WebView, lot F) — pas dupliquées ici.
export const ScamTypeLabels: Readonly<Record<ScamType, string>> = {
  phishing: 'Hameçonnage',
  'fake-website': 'Site frauduleux',
  'scam-call': 'Appel frauduleux',
  investment: "Arnaque à l'investissement",
  romance: 'Arnaque sentimentale',
  'social-engineering': 'Manipulation psychologique',
  'tech-support': 'Faux support technique',
  'fake-delivery': 'Arnaque au colis',
  brouteur: 'Brouteur',
  lottery: 'Fausse loterie/héritage',
  'crypto-scam': 'Arnaque cryptomonnaie',
  impersonation: "Usurpation d'identité",
  'fake-company': 'Fausse entreprise',
  'gaming-scam': 'Arnaque jeux vidéo',
  unknown: 'Type non identifié',
};
