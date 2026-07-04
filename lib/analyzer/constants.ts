/**
 * @file constants.ts
 */

import type { RiskLevel, ScamType } from "./types";

// ─── Seuils de risque ─────────────────────────────────────────────────────────

export const RISK_SCORE_THRESHOLDS: Readonly<Record<RiskLevel, readonly [number, number]>> = {
  safe:       [0,  15],
  low:        [16, 29],
  suspicious: [30, 50],
  dangerous:  [51, 75],
  critical:   [76, 100],
} as const;

/**
 * Détermine le niveau de risque à partir d'un score.
 * O(n) sur 5 entrées = pratiquement O(1).
 */
export function scoreToRisk(score: number): RiskLevel {
  for (const [level, [min, max]] of Object.entries(RISK_SCORE_THRESHOLDS) as [RiskLevel, readonly [number, number]][]) {
    if (score >= min && score <= max) return level;
  }
  return "critical";
}

// ─── Niveaux de sévérité ──────────────────────────────────────────────────────

export const SEVERITY_SCORES = {
  critical: 25,
  high:     15,
  medium:    8,
  low:       3,
} as const;

// ─── Types d'Escroquerie valides ──────────────────────────────────────────────────

export const VALID_SCAM_TYPES = new Set<ScamType>([
  "phishing", "fake-website", "scam-call", "investment", "romance",
  "social-engineering", "tech-support", "fake-delivery", "brouteur",
  "lottery", "crypto-scam", "impersonation", "unknown", "fake-company",
]);

export const VALID_RISK_LEVELS = new Set<RiskLevel>([
  "safe", "low", "suspicious", "dangerous", "critical",
]);

// ─── TLDs de confiance ────────────────────────────────────────────────────────

export const TRUSTED_TLDS = new Set([
  "com", "org", "net", "edu", "gov", "mil",
  "fr", "de", "uk", "it", "es", "be", "ch", "ca", "us", "eu",
]);

// ─── Domaines de confiance ────────────────────────────────────────────────────

export const TRUSTED_DOMAINS = new Set([
  // Domaines officiels Biscuits IA / Anti-Pépins
  "biscuits-ia.com", "anti-pepins.biscuits-ia.com",
  // Autres domaines de confiance
  "google.com", "google.fr", "gmail.com",
  "apple.com", "icloud.com",
  "microsoft.com", "outlook.com", "hotmail.com", "live.com",
  "amazon.com", "amazon.fr",
  "facebook.com", "fb.com", "instagram.com", "whatsapp.com",
  "twitter.com", "x.com",
  "linkedin.com",
  "paypal.com",
  "netflix.com",
  "spotify.com",
  "github.com",
  "wikipedia.org",
  "lemonde.fr", "lefigaro.fr", "france24.com",
  "impots.gouv.fr", "ameli.fr", "service-public.fr",
  "laposte.fr", "colissimo.fr",
  "orange.fr", "sfr.fr", "bouygues-telecom.fr", "free.fr",
  "boursorama.com", "credit-agricole.fr", "bnpparibas.fr", "societe-generale.fr",
  "leboncoin.fr",
  "cdiscount.com", "fnac.com", "darty.com",
]);

// ─── Domaines email de confiance ──────────────────────────────────────────────

export const TRUSTED_EMAIL_DOMAINS = new Set([
  // Domaines officiels Biscuits IA / Anti-Pépins
  "biscuits-ia.com",
  // Autres domaines de confiance
  "gmail.com", "yahoo.com", "yahoo.fr", "outlook.com", "hotmail.com", "live.com",
  "icloud.com", "me.com", "mac.com",
  "protonmail.com", "proton.me",
  "laposte.net", "orange.fr", "sfr.fr", "free.fr", "wanadoo.fr",
]);

// ─── Domaines d'emails jetables ───────────────────────────────────────────────

export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "tempmail.com", "throwaway.email", "guerrillamail.com", "mailinator.com",
  "yopmail.com", "sharklasers.com", "guerrillamailblock.com", "grr.la",
  "dispostable.com", "fakeinbox.com", "temp-mail.org", "tempail.com",
  "mohmal.com", "burnermail.io", "maildrop.cc", "harakirimail.com",
  "trashmail.com", "wegwerfmail.de", "spamgourmet.com", "mytemp.email",
  "10minutemail.com", "minutemail.com", "getairmail.com", "mailnesia.com",
  "mailcatch.com", "nada.email", "emkei.cz", "crazymailing.com",
  "tempinbox.com", "trash-mail.at", "trash-mail.com", "tempr.email",
  "emailondeck.com", "getnada.com", "moakt.com", "inboxbear.com",
  "mailsac.com", "mailtemp.net", "jetable.org", "tempomail.fr",
]);

// ─── Domaines connus d'Escroquerie ────────────────────────────────────────────────

export const KNOWN_SCAM_DOMAINS = new Set([
  // Homoglyphes de grandes marques
  "amaz0n.com", "paypaI.com", "g00gle.com",
  "amaz0n.fr", "amaz0n.de", "amaz0n.co.uk",
  "paypa1.com", "paypaI.fr", "paypa1.fr",
  "g00gle.fr", "go0gle.com", "gooogle.com",
  "faceb00k.com", "facebo0k.com",
  "micros0ft.com", "micr0soft.com",
  "app1e.com", "appIe.com",
  "netf1ix.com", "netfIix.com",
  // Homoglyphes de banques françaises
  "credit-agric0le.fr", "bnpparibas.xyz", "bnpparibas.top",
  "societe-genera1e.fr", "soci3te-generale.fr",
  "banque-popu1aire.fr", "labanquepostale.xyz",
  "boursorama.top", "bours0rama.com",
  "credit-mutu3l.fr", "lcl-banque.xyz",
  // Homoglyphes de services gouvernementaux français
  "ameli-cpam.com", "ameli-sante.com", "ameli.top",
  "impots-gouv.fr", "imp0ts.gouv.fr",
  "caf-allocations.com", "caf.top",
  "pole-emploi.top", "pole-emp1oi.fr",
  "service-pub1ic.fr", "service-public.top",
  // Homoglyphes de services de livraison
  "la-p0ste.fr", "lap0ste.fr", "colissim0.fr",
  "chronopost.top", "chron0post.fr",
  // Homoglyphes de FAI/Télécom
  "0range.fr", "sfr-mobile.top", "free-mobile.top",
  "bouygues-tel.top",
  // Domaines frauduleux génériques
  "login-secure.com", "account-verify.com", "secure-update.com",
  "verification-required.com", "update-account.com",
]);

// ─── Descriptions des types d'Escroquerie ────────────────────────────────────────

export const SCAM_TYPE_DESCRIPTIONS: Readonly<Record<ScamType, string>> = {
  "phishing":           "🎣 Phishing — Tentative de vol d'identifiants (email, mot de passe, codes). L'escroc se fait passer pour une banque, un site de confiance, ou un service. Il vous demande de cliquer sur un lien vers un faux site identique à l'original. RISQUE: Accès à votre compte, vol de données bancaires.",
  "fake-website":       "🌐 Faux site web — Site web qui imite parfaitement un vrai site (Amazon, eBay, PayPal...) pour vous voler vos identifiants ou votre argent. INDICATEUR: URL légèrement différente, site sans HTTPS, design mal traduit.",
  "scam-call":          "☎️ Escroquerie par appel — Escroc qui vous appelle en se prétendant être une autorité (police, banque, support technique). Il crée une urgence factice pour vous extorquer de l'argent. RISQUE: Transferts bancaires immédiats, accès à l'ordinateur.",
  "investment":         "💰 Faux investissement — Promesse de rendement garanti (Bitcoin, forex, actions...). 'Doublez votre argent en 30 jours!'. Vous envoyez de l'argent et disparaissent avec. RISQUE: Perte d'argent irréversible, endettement.",
  "romance":            "💔 Arnaque sentimentale (brouteur) — Escroc qui se crée un profil sur un site de rencontre et prétend tomber amoureux. Après quelques messages affectueux, il vous demande de l'argent pour une urgence (accident, visa, héritage...). RISQUE: Perte de plusieurs milliers d'euros, trauma émotionnel.",
  "social-engineering": "🧠 Manipulation psychologique — Escroc qui utilise des tactiques psychologiques pour vous faire baisser votre garde: créer de l'urgence artificielle, prétendre être un ami/collègue, jouer sur la peur. RISQUE: Vol d'argent, données personnelles compromises.",
  "tech-support":       "🖥️ Faux support technique — Pop-up ou appel disant que votre ordinateur est infecté par un virus. 'Appelez ce numéro NOW!'. Un 'technicien' vous fait payer pour un nettoyage qui n'existe pas. RISQUE: Malware réel installé, accès à votre PC compromis.",
  "fake-delivery":      "📦 Faux colis — Email ou SMS disant qu'un colis est en attente, bloqué aux douanes, ou qu'il y a des frais de livraison. Vous cliquez sur le lien = hameçon. RISQUE: Données bancaires volées, installation de malware.",
  "brouteur":           "🌍 Brouteur — Escroquerie venant d'Afrique de l'Ouest (Côte d'Ivoire, Nigeria, Cameroun...). Combine romance + business fake pour vous extorquer. Les conversations durent des semaines pour créer une relation de confiance. RISQUE: Perte de sommes importantes, endettement.",
  "lottery":            "🎰 Fausse loterie/héritage — 'Vous avez gagné 1 million €!' ou 'Un parent lointain vous a légué sa fortune!'. Pour récupérer, vous devez payer des 'frais'. L'argent est volé, rien ne vient jamais. RISQUE: Perte d'argent, identité utilisée à d'autres fins.",
  "crypto-scam":        "₿ Arnaque cryptomonnaie — Faux giveaway Bitcoin, promesse de 'mining' qui rapporte, ou plateforme de trading fictive. Vous versez de l'argent en crypto qui disparaît. RISQUE: Perte totale et irréversible de l'argent investi.",
  "impersonation":      "🎭 Usurpation d'identité — Escroc qui se fait passer pour une autorité (police, fisc, gendarme, banque, huissier) pour vous intimider. 'Vous avez une amende!', 'Procès en cours!'. But: Paiement immédiat en virement ou crypto. RISQUE: Perte d'argent, stress intense.",
  "fake-company":       "🏢 Fausse entreprise — Entreprise fictive qui vous contacte pour une 'opportunité' ou 'remboursement'. URL professionnelle mais fausse, numéro de SIRET fictif. RISQUE: Vol d'argent ou données, usurpation d'identité.",
  "unknown":            "❓ Type inconnu — Analyse a détecté des risques mais le type exact n'a pas pu être identifié. Soyez prudent et signalez-le pour améliorer nos outils.",
} as const;

// ─── Recommandations par niveau de risque ─────────────────────────────────────

export const RECOMMENDATIONS: Readonly<Record<RiskLevel, { text: string; actions: readonly string[] }>> = {
  safe: {
    text: "✅ Aucun risque détecté. Ce contenu semble légitime.",
    actions: [
      "✓ Vous pouvez interagir en toute confiance avec ce contenu",
      "💡 Rappelez-vous: restez toujours vigilant aux faux domaines et liens suspects",
      "🛡️ Signalez-nous toute Escroquerie que vous rencontrez pour améliorer nos systèmes",
    ],
  },
  low: {
    text: "⚠️ Risque FAIBLE. Quelques indices mineurs ont été détectés, mais probablement faux positif.",
    actions: [
      "🔍 Vérifiez la source : domaine officiel? Email connu?",
      "⛔ Soyez prudent : ne cliquez pas sur les liens si vous avez le moindre doute",
      "📞 Contactez directement l'entreprise avec un numéro que VOUS trouvez (pas celui du message)",
      "💬 Vous avez un doute? Utilisez notre chat pour vérifier avec un expert",
    ],
  },
  suspicious: {
    text: "🚨 Risque MODÉRÉ. Cette arnaque présente plusieurs indices suspects — Prudence requise!",
    actions: [
      "❌ NE répondez PAS au message",
      "🚫 NE cliquez sur AUCUN lien",
      "🤐 NE fournissez AUCUNE information personnelle, financière ou d'identification",
      "🔒 Utilisez uniquement les coordonnées officielles (site + téléphone vérifiés)",
      "📸 Conservez une copie (capture d'écran, SMS...) pour preuve",
      "📧 Signalez le contenu : Pharos.gouv.fr ou signal-escroqueries.gouv.fr",
      "💬 En cas de doute, parlez-nous dans le chat avant d'agir",
    ],
  },
  dangerous: {
    text: "⚠️⚠️ Risque ÉLEVÉ. TRÈS probablement une Escroquerie — Action immédiate recommandée!",
    actions: [
      "🚨 BLOQUEZ l'expéditeur/numéro IMMÉDIATEMENT",
      "🗑️ SUPPRIMEZ le message",
      "🚫 N'APPELEZ JAMAIS le numéro fourni",
      "❌ NE cliquez sur AUCUN lien — même par curiosité",
      "📸 CONSERVEZ une copie (screenshot) comme preuve",
      "📞 Si vous avez réagi: contactez votre banque EN UTILISANT le numéro officiel",
      "🚨 SIGNALEZ aux autorités: Pharos.gouv.fr ou signal-escroqueries.gouv.fr",
      "👥 Prévenez vos proches si c'est une arnaque connue",
      "📞 APPELEZ 117 si vous suspectez une tentative de fraude active",
    ],
  },
  critical: {
    text: "🚨🚨🚨 DANGER CRITIQUE! C'EST UNE ESCROQUERIE — AGISSEZ MAINTENANT!",
    actions: [
      "🛑 SUPPRIMER ce message MAINTENANT",
      "📵 BLOQUER l'expéditeur",
      "💳 SI vous avez entré des données bancaires: APPELEZ votre banque IMMÉDIATEMENT",
      "💰 SI vous avez transféré de l'argent: SIGNALEZ immédiatement à votre banque",
      "🚨 APPELEZ 17 (Gendarmerie) ou 112 en cas d'urgence",
      "📋 SIGNALEZ OFFICIELLEMENT: Pharos.gouv.fr (cybercriminalité) ou signal-escroqueries.gouv.fr",
      "⏰ TEMPS CRITIQUE: Les escrocs agissent vite — agissez vite aussi",
      "📸 Conservez TOUTES les preuves (messages, emails, screenshots, numéros de transaction)",
      "📞 Consultez la plateforme Signal-Escroqueries (0 805 805 817) pour conseils",
      "👥 Signalez-le aussi sur le site de la source (ex: Facebook si c'est un faux profil)",
    ],
  },
} as const;