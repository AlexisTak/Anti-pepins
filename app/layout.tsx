import type { Metadata } from "next/types";
import { Lexend, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster, type ToasterProps } from "react-hot-toast";
import ConsentAwareVercelScripts from "@/components/ConsentAwareVercelScripts";
import CookieBanner from "@/components/CookieBanner";
import { blogListingOgImageUrl } from "@/lib/blog/og";

// Lexend : conçu pour réduire la charge de lecture (séniors, dyslexie).
const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  weight: ["400", "500", "600", "700"],
});

// Inter : hauteur d'x élevée, chiffres tabulaires, rendu en petites tailles.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  weight: ["400", "500", "600", "700"],
});

// JetBrains Mono : scores, IDs, hashs dans les résultats techniques.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "500"],
});

// ─── Constantes réutilisables ────────────────────────────────────────────────
const BASE_URL = "https://anti-pepins.biscuits-ia.com";
const SITE_NAME = "Anti-Pépins";
const DESCRIPTION =
  "Signalez et analysez les escroqueries en ligne gratuitement. Anti-Pépins protège les citoyens français contre les escroqueries, phishing et fraudes.";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  // ── Titres ──────────────────────────────────────────────────────────────────
  title: {
    default: `${SITE_NAME} — Signalement d'escroquerie en ligne`,
    template: `%s | ${SITE_NAME}`,
  },

  // ── Description (155 chars max, avec mots-clés cibles) ──────────────────────
  description: DESCRIPTION,

  // ── Mots-clés (signal faible mais utile pour Bing/DuckDuckGo) ───────────────
  keywords: [
    "Escroquerie en ligne",
    "signalement arnaque",
    "anti-arnaque",
    "escroquerie internet",
    "phishing",
    "fraude en ligne",
    "protection consommateurs",
    "signaler une arnaque",
  ],

  // ── Auteur / éditeur ─────────────────────────────────────────────────────────
  authors: [{ name: SITE_NAME, url: BASE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,

  // ── Canonique par défaut ─────────────────────────────────────────────────────
  alternates: {
    canonical: "/",
    languages: { "fr-FR": "/" },
  },

  // ── Open Graph ───────────────────────────────────────────────────────────────
  openGraph: {
    siteName: SITE_NAME,
    locale: "fr_FR",
    type: "website",
    url: BASE_URL,
    title: `${SITE_NAME} — Signalement d'escroquerie en ligne`,
    description: DESCRIPTION,
    images: [
      {
        url: blogListingOgImageUrl({
          title: `${SITE_NAME}`,
          subtitle: 'Signalement d\'escroquerie en ligne',
        }),
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — Plateforme de signalement d'escroquerie`,
      },
    ],
  },

  // ── Twitter / X ──────────────────────────────────────────────────────────────
  twitter: {
    card: "summary_large_image",
    site: "@AntiPepins",
    creator: "@AntiPepins",
    title: `${SITE_NAME} — Signalement d'escroquerie en ligne`,
    description: DESCRIPTION,
    images: [
      blogListingOgImageUrl({
        title: `${SITE_NAME}`,
        subtitle: 'Signalement d\'escroquerie en ligne',
      }),
    ],
  },

  // ── Icônes ───────────────────────────────────────────────────────────────────
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }],
  },

  // ── Manifest PWA ─────────────────────────────────────────────────────────────
  manifest: "/site.webmanifest",

  // ── Robots ───────────────────────────────────────────────────────────────────
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  // ── Vérification Search Console ──────────────────────────────────────────────
  verification: {
    google: "RgBuILYHQpTI3BBydduFxtS11wi6UOeC7VTzwr33w6k",
  },

  // ── Catégorie du site ─────────────────────────────────────────────────────────
  category: "security",
};

// ─── Schema.org ──────────────────────────────────────────────────────────────
// `@type: "NGO"` (sous-type d'Organization) : la homepage déclarait autrefois
// une seconde entité NGO séparée, sans `@id`, dupliquant ce nœud dans le
// graphe. Tout est fusionné ici sous un `@id` stable unique — voir
// app/page.tsx qui ne déclare plus que le FAQPage.
const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "NGO",
  "@id": `${BASE_URL}#organization`,
  name: SITE_NAME,
  url: BASE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${BASE_URL}/logo.webp`,
    width: 512,
    height: 512,
  },
  description:
    "Collectif contre les escroqueries en ligne. Association loi 1901, gratuit, sans inscription. Signalement et analyse des escroqueries pour protéger les citoyens français.",
  foundingDate: "2023",
  address: {
    "@type": "PostalAddress",
    addressCountry: "FR",
  },
  parentOrganization: {
    "@type": "NGO",
    name: "Biscuits IA",
    url: "https://biscuits-ia.com/",
  },
  sameAs: [
    "https://twitter.com/antipepins",
    "https://github.com/AlexisTak/Anti-pepins",
  ],
};

// `@id` stable : les pages du cocon (lib/seo/cocon) et /securite déclarent
// `isPartOf: { "@id": BASE_URL + "#website" }`. Sans cet identifiant ici, la
// référence pointerait dans le vide et le graphe resterait fragmenté.
const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${BASE_URL}#website`,
  name: SITE_NAME,
  url: BASE_URL,
  inLanguage: "fr-FR",
  publisher: { "@id": `${BASE_URL}#organization` },
};

const TOASTER_OPTIONS: ToasterProps["toastOptions"] = {
  className: "bg-white border border-slate-200 shadow-lg",
  duration: 5000,
  success: {
    icon: "✓",
    style: { background: "#10B981", color: "white" },
  },
  error: {
    icon: "✗",
    style: { background: "#EF4444", color: "white" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <html
      lang="fr"
      dir="ltr"
      className={`${lexend.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
      data-theme="light"
    >
      <head>
        {/* Schema.org — Organization */}
        <script
          id="schema-organization"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_SCHEMA) }}
        />

        {/* Schema.org — WebSite + SearchAction */}
        <script
          id="schema-website"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_SCHEMA) }}
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <CookieBanner />
        <ConsentAwareVercelScripts />
        <Toaster
          position="top-right"
          reverseOrder={false}
          toastOptions={TOASTER_OPTIONS}
        />
        {children}
      </body>
    </html>
  );
}
