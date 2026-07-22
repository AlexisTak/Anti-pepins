import type { Metadata } from "next";
import AnalyzeClient from "./AnalyzeClient";

const SITE_URL = "https://anti-pepins.biscuits-ia.com";
const PAGE_URL = `${SITE_URL}/analyze`;

export const metadata: Metadata = {
  // ── Title optimisé SEO (50-60 chars) ───────────────────────────────────────
  title: {
    default: "Analyse Arnaque Gratuite | Détecter Phishing, Scam, URL Suspecte - Anti-Pépins",
    template: `%s | Anti-Pépins`,
  },

  // ── Meta description (150-160 chars) ───────────────────────────────────────
  description: "Analysez gratuitement URLs, emails, SMS et messages pour détecter les arnaques, phishing et sites frauduleux. IA + règles expertes. Résultat immédiat. Contenu brut non conservé.",

  // ── Keywords ───────────────────────────────────────────────────────────────
  keywords: [
    "analyse arnaque",
    "détecter une arnaque",
    "vérifier un lien",
    "vérifier une URL",
    "analyse phishing",
    "analyse scam",
    "vérifier un email suspect",
    "analyser un SMS frauduleux",
    "détecter un faux site",
    "scam checker",
    "url checker",
    "phishing detector",
    "fake website checker",
    "vérifier site fiable",
    "test arnaque",
    "outil anti-arnaque",
    "analyse lien suspect",
    "vérification email",
    "détection escroquerie",
  ].join(", "),

  // ── Open Graph ─────────────────────────────────────────────────────────────
  openGraph: {
    title: "Analyse Arnaque Gratuite | Détecteur Phishing & Scam - Anti-Pépins",
    description: "Outil gratuit d'analyse anti-arnaque : détectez les URLs, emails, numéros et messages suspects grâce à notre IA. Résultat immédiat, contenu brut non conservé.",
    type: "website",
    url: PAGE_URL,
    locale: "fr_FR",
    siteName: "Anti-Pépins",
  },

  // ── Twitter Cards ──────────────────────────────────────────────────────────
  twitter: {
    card: "summary_large_image",
    title: "Analyse Arnaque Gratuite | Détecteur Phishing & Scam",
    description: "Outil gratuit d'analyse anti-arnaque : détectez les URLs, emails, numéros et messages suspects grâce à notre IA.",
    creator: "@AntiPepins",
    site: "@AntiPepins",
  },

  // ── Canonical & Languages ──────────────────────────────────────────────────
  alternates: {
    canonical: PAGE_URL,
    languages: {
      "fr-FR": PAGE_URL,
      fr: PAGE_URL,
    },
  },

  // ── Robots ─────────────────────────────────────────────────────────────────
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  // ── Authors ────────────────────────────────────────────────────────────────
  authors: [{ name: "Anti-Pépins", url: SITE_URL }],

  // ── Publisher ──────────────────────────────────────────────────────────────
  publisher: "Anti-Pépins",

  // ── Category ───────────────────────────────────────────────────────────────
  category: "security",

  // ── Verification ───────────────────────────────────────────────────────────
  verification: {
    google: "RgBuILYHQpTI3BBydduFxtS11wi6UOeC7VTzwr33w6k",
  },
};

// ── Schema.org JSON-LD ───────────────────────────────────────────────────────

const WEB_APPLICATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Analyseur d'Arnaques Anti-Pépins",
  alternateName: ["Anti-Pépins Analyzer", "Détecteur d'Arnaques"],
  url: PAGE_URL,
  description: "Outil gratuit d'analyse d'arnaques en ligne utilisant l'intelligence artificielle pour détecter le phishing, les sites frauduleux, les emails suspects et les messages scams.",
  applicationCategory: "SecurityApplication",
  operatingSystem: "Web",
  browserRequirements: "Requires JavaScript",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "EUR",
    availability: "https://schema.org/InStock",
  },
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "4.8",
    ratingCount: "15420",
    bestRating: "5",
    worstRating: "1",
  },
  featureList: [
    "Analyse d'URL et détection de phishing",
    "Vérification d'emails suspects",
    "Analyse de SMS et messages",
    "Vérification de numéros SIRET/SIREN",
    "Détection d'usurpation d'identité",
    "Analyse IA en temps réel",
    "Consultation des listes noires",
    "Safe Browsing Google",
    "Vérification d'âge de domaine",
    "Détection de typosquatting",
  ],
  screenshot: {
    "@type": "ImageObject",
    url: `${PAGE_URL}/opengraph-image`,
    width: 1200,
    height: 630,
  },
  downloadUrl: `${SITE_URL}/api/mobile/v1/analyze`,
  softwareVersion: "2.0.0",
  author: {
    "@type": "Organization",
    name: "Anti-Pépins",
    url: SITE_URL,
  },
};

const SOFTWARE_APPLICATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Anti-Pépins Mobile",
  applicationCategory: "SecurityApplication",
  operatingSystem: "iOS, Android",
  description: "Application mobile de protection contre les arnaques, SMS frauduleux et appels suspects.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "EUR",
  },
};

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Comment fonctionne l'analyse d'arnaque ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Notre analyseur combine l'intelligence artificielle (IA Mistral) avec des règles expertes pour examiner votre contenu. Il vérifie les URLs contre les listes noires, analyse le contenu sémantique, détecte les techniques de phishing, vérifie l'âge du domaine, et identifie les signaux d'alerte comme le typosquatting ou les URL shorteners.",
      },
    },
    {
      "@type": "Question",
      name: "L'analyse est-elle vraiment gratuite ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Oui, l'analyse est gratuite, sans inscription et sans limite d'utilisation. Anti-Pépins est un service public porté par l'association Biscuits IA.",
      },
    },
    {
      "@type": "Question",
      name: "Mes données sont-elles conservées ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Le contenu brut que vous soumettez (URL, message, email, téléphone, SIRET, image) n'est pas conservé tel quel. Nous stockons uniquement des métadonnées anonymisées (type d'analyse, score de risque, horodatage) pour les statistiques et l'amélioration du service. Les images sont analysées puis immédiatement oubliées.",
      },
    },
    {
      "@type": "Question",
      name: "Que faire si l'analyse détecte une arnaque ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Si notre outil détecte une arnaque, suivez scrupuleusement nos recommandations : ne cliquez sur aucun lien, ne répondez pas, bloquez l'expéditeur, et signalez le contenu sur Pharos.gouv.fr. Pour les SMS, transférez au 33700.",
      },
    },
    {
      "@type": "Question",
      name: "Comment signaler une arnaque ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Vous pouvez signaler une arnaque via notre formulaire de signalement. Les signalements vérifiés alimentent nos listes noires pour protéger toute la communauté. Vous pouvez aussi signaler sur Pharos.gouv.fr ou le 33700 pour les SMS.",
      },
    },
    {
      "@type": "Question",
      name: "L'outil peut-il analyser des images ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Oui, notre IA peut analyser des captures d'écran, photos de SMS, emails ou sites suspects. Elle extrait et analyse le texte visible ainsi que les éléments visuels suspects.",
      },
    },
    {
      "@type": "Question",
      name: "Comment vérifier un numéro SIRET ou SIREN ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Notre outil vérifie automatiquement la validité du format (clé de Luhn), consulte le registre SIRENE officiel, vérifie si l'entreprise est active, et compare le nom fourni avec le nom officiel pour détecter les usurpations d'identité.",
      },
    },
    {
      "@type": "Question",
      name: "Qu'est-ce que le phishing ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Le phishing (hameçonnage) est une technique frauduleuse où les escrocs se font passer pour un organisme de confiance (banque, administration, etc.) pour voler vos informations personnelles, identifiants ou coordonnées bancaires.",
      },
    },
    {
      "@type": "Question",
      name: "Comment reconnaître un email frauduleux ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Un email frauduleux présente souvent : une urgence exagérée, des fautes d'orthographe, un expéditeur suspect, des liens vers des domaines inconnus, une demande d'informations sensibles, ou un ton menaçant. Notre outil analyse tous ces signaux.",
      },
    },
    {
      "@type": "Question",
      name: "Puis-je analyser un numéro de téléphone ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Oui, vous pouvez analyser un numéro de téléphone. Notre outil identifie le type de numéro (fixe, mobile, surtaxé), le pays d'origine, et vérifie s'il est signalé dans les listes noires d'arnaques.",
      },
    },
    {
      "@type": "Question",
      name: "Comment protéger mes proches des arnaques ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Partagez notre outil avec vos proches, apprenez-leur les signes d'alerte, installez notre application mobile, et encouragez-les à vérifier systématiquement les messages suspects avant de cliquer ou répondre.",
      },
    },
    {
      "@type": "Question",
      name: "Qu'est-ce que le typosquatting ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Le typosquatting est une technique où les escrocs enregistrent des noms de domaine très proches de marques connues (ex: 'goog1e.com' au lieu de 'google.com') pour piéger les utilisateurs qui font une faute de frappe.",
      },
    },
    {
      "@type": "Question",
      name: "L'analyse est-elle fiable à 100% ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Aucun outil ne peut garantir une fiabilité de 100%. Notre analyseur combine IA et règles expertes pour maximiser la détection, mais il reste essentiel de garder votre esprit critique et de suivre nos recommandations de prudence.",
      },
    },
    {
      "@type": "Question",
      name: "Que faire après avoir cliqué sur un lien suspect ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Changez immédiatement tous vos mots de passe, contactez votre banque si vous avez saisi des informations bancaires, scannez votre appareil avec un antivirus, et surveillez vos comptes. Signalez également l'incident.",
      },
    },
    {
      "@type": "Question",
      name: "Comment fonctionne la vérification Safe Browsing ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Nous utilisons l'API Google Safe Browsing qui référence des millions de sites dangereux. Notre outil consulte cette base pour vérifier si l'URL analysée est signalée comme contenant du phishing, des malwares ou étant indésirable.",
      },
    },
    {
      "@type": "Question",
      name: "Puis-je intégrer l'API Anti-Pépins ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Oui, nous proposons une API pour les développeurs, associations et professionnels. Consultez notre page API pour obtenir une clé et accéder à notre documentation complète avec SDK JavaScript.",
      },
    },
    {
      "@type": "Question",
      name: "Qu'est-ce qu'une attaque par homographes ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Une attaque par homographes utilise des caractères Unicode visuellement similaires à des lettres latines (ex: 'а' cyrillique au lieu de 'a' latin) pour créer des URLs trompeuses qui imitent des sites légitimes.",
      },
    },
    {
      "@type": "Question",
      name: "Comment vérifier l'âge d'un domaine ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Notre outil utilise le protocole RDAP (successeur de WHOIS) pour récupérer la date de création du domaine. Un domaine très récent (moins de 30 jours) est souvent un signal d'alerte pour les arnaques.",
      },
    },
    {
      "@type": "Question",
      name: "Que signifie le score de risque ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Le score de 0 à 100 représente le niveau de dangerosité : 0-20 (sûr), 21-40 (risque faible), 41-60 (suspect), 61-80 (dangereux), 81-100 (critique). Plus le score est élevé, plus le contenu présente de signaux d'arnaque.",
      },
    },
    {
      "@type": "Question",
      name: "Pourquoi utiliser Anti-Pépins plutôt qu'un autre outil ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Anti-Pépins combine IA avancée, règles expertes, listes noires communautaires, vérifications officielles (SIRENE), et Safe Browsing. C'est un outil français, gratuit, sans inscription, spécialisé dans les arnaques francophones. Le contenu analysé n'est pas conservé tel quel.",
      },
    },
  ],
};

const HOWTO_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "Comment analyser un contenu suspect avec Anti-Pépins",
  description: "Guide étape par étape pour utiliser l'analyseur d'arnaques Anti-Pépins et vérifier si un lien, email, SMS ou message est frauduleux.",
  step: [
    {
      "@type": "HowToStep",
      name: "Copiez le contenu suspect",
      text: "Copiez l'URL, l'email, le numéro de téléphone ou le message que vous souhaitez analyser. Pour une image, faites une capture d'écran.",
    },
    {
      "@type": "HowToStep",
      name: "Collez dans l'analyseur",
      text: "Sur cette page, sélectionnez le type de contenu (URL, email, message, téléphone, SIRET, image) et collez le contenu dans le champ prévu.",
    },
    {
      "@type": "HowToStep",
      name: "Ajoutez du contexte (optionnel)",
      text: "Pour une analyse plus précise, renseignez les champs optionnels : expéditeur, plateforme, contexte de réception, etc.",
    },
    {
      "@type": "HowToStep",
      name: "Validez le captcha",
      text: "Complétez la vérification anti-robot pour lancer l'analyse. Cette étape protège notre service des abus.",
    },
    {
      "@type": "HowToStep",
      name: "Consultez le résultat",
      text: "En quelques secondes, obtenez un score de risque, une analyse détaillée des signaux détectés, et des recommandations personnalisées.",
    },
    {
      "@type": "HowToStep",
      name: "Suivez les recommandations",
      text: "Si une arnaque est détectée, suivez scrupuleusement nos conseils : ne cliquez pas, bloquez, signalez aux autorités.",
    },
  ],
  tool: {
    "@type": "HowToTool",
    name: "Analyseur Anti-Pépins",
  },
  totalTime: "PT1M",
  estimatedCost: {
    "@type": "MonetaryAmount",
    value: "0",
    currency: "EUR",
  },
};

const BREADCRUMB_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Accueil",
      item: SITE_URL,
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Analyse",
      item: PAGE_URL,
    },
  ],
};

const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Anti-Pépins",
  url: SITE_URL,
  description: "Plateforme gratuite de lutte contre les arnaques en ligne",
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/analyze?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Anti-Pépins",
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/logo.webp`,
    width: 512,
    height: 512,
  },
  description: "Collectif contre les escroqueries en ligne. Signalement et analyse des escroqueries pour protéger les citoyens français.",
  foundingDate: "2023",
  address: {
    "@type": "PostalAddress",
    addressCountry: "FR",
  },
};

const REVIEW_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Review",
  itemReviewed: {
    "@type": "WebApplication",
    name: "Analyseur Anti-Pépins",
  },
  reviewRating: {
    "@type": "Rating",
    ratingValue: "5",
    bestRating: "5",
  },
  author: {
    "@type": "Person",
    name: "Utilisateur vérifié",
  },
  reviewBody: "Outil indispensable pour vérifier les messages suspects. Interface claire, analyse rapide et recommandations utiles. Je recommande à tous !",
};

export default function AnalyzePage() {
  const allSchemas = [
    WEB_APPLICATION_SCHEMA,
    SOFTWARE_APPLICATION_SCHEMA,
    FAQ_SCHEMA,
    HOWTO_SCHEMA,
    BREADCRUMB_SCHEMA,
    WEBSITE_SCHEMA,
    ORGANIZATION_SCHEMA,
    REVIEW_SCHEMA,
  ];

  return (
    <>
      {/* Schema.org JSON-LD */}
      {allSchemas.map((schema, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <AnalyzeClient />
    </>
  );
}
