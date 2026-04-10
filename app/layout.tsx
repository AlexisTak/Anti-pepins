import type { Metadata } from "next/types";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Toaster, type ToasterProps } from "react-hot-toast";
import { Analytics } from "@vercel/analytics/next";
import CookieBanner from "@/components/CookieBanner";
import Script from "next/script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false, // Mono uniquement pour le code, pas critique
});

// ─── Constantes réutilisables ────────────────────────────────────────────────
const BASE_URL = "https://anti-pepins.biscuits-ia.com";
const SITE_NAME = "Anti-Pépins";
const DESCRIPTION =
  "Signalez et analysez les arnaques en ligne gratuitement. Anti-Pépins protège les citoyens français contre les escroqueries, phishing et fraudes.";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  // ── Titres ──────────────────────────────────────────────────────────────────
  title: {
    default: `${SITE_NAME} — Signalement d'arnaques en ligne`,
    template: `%s | ${SITE_NAME}`,
  },

  // ── Description (155 chars max, avec mots-clés cibles) ──────────────────────
  description: DESCRIPTION,

  // ── Mots-clés (signal faible mais utile pour Bing/DuckDuckGo) ───────────────
  keywords: [
    "arnaque en ligne",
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
    title: `${SITE_NAME} — Signalement d'arnaques en ligne`,
    description: DESCRIPTION,
    images: [
      {
        url: "/og-image.png", // 1200×630 recommandé
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — Plateforme de signalement d'arnaques`,
      },
    ],
  },

  // ── Twitter / X ──────────────────────────────────────────────────────────────
  twitter: {
    card: "summary_large_image",
    site: "@AntiPepins",
    creator: "@AntiPepins",
    title: `${SITE_NAME} — Signalement d'arnaques en ligne`,
    description: DESCRIPTION,
    images: ["/og-image.png"],
  },

  // ── Icônes ───────────────────────────────────────────────────────────────────
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" }, // SVG scalable
    ],
    apple: "/apple-touch-icon.png", // 180×180
    shortcut: "/favicon-32x32.png",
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

  // ── Vérification Search Console / Bing ───────────────────────────────────────
    verification: {
    google: "RgBuILYHQpTI3BBydduFxtS11wi6UOeC7VTzwr33w6k",
    other: { "msvalidate.01": "VOTRE_TOKEN_BING" },
    },

  // ── Catégorie du site ─────────────────────────────────────────────────────────
  category: "security",
};

// ─── Schema.org ──────────────────────────────────────────────────────────────
const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  url: BASE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${BASE_URL}/logo.webp`,
    width: 512,
    height: 512,
  },
  description:
    "Collectif contre les arnaques en ligne. Signalement et analyse des arnaques pour protéger les citoyens français.",
  foundingDate: "2023",
  address: {
    "@type": "PostalAddress",
    addressCountry: "FR",
  },
  sameAs: [
    "https://twitter.com/biscuits-ia",
    "https://github.com/Biscuits-Dev",
  ],
};

const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: BASE_URL,
  inLanguage: "fr-FR",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${BASE_URL}/recherche?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

const TOASTER_OPTIONS: ToasterProps["toastOptions"] = {
  className: "bg-white border border-gray-200 shadow-lg",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      data-theme="light"
    >
      <head>
        {/* Préconnexion aux origines tierces critiques */}
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        {/* Schema.org — Organization */}
        <Script
          id="schema-organization"
          type="application/ld+json"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_SCHEMA) }}
        />

        {/* Schema.org — WebSite + SearchAction */}
        <Script
          id="schema-website"
          type="application/ld+json"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_SCHEMA) }}
        />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <CookieBanner />
        <SpeedInsights />
        <Analytics />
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