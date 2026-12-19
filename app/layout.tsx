import type { Metadata } from "next/types";
import { SITE_URL as BASE_URL } from '@/lib/seo/site-url';
import { Lexend, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster, type ToasterProps } from "react-hot-toast";
import ConsentAwareVercelScripts from "@/components/ConsentAwareVercelScripts";
import CookieBanner from "@/components/CookieBanner";
import { blogListingOgImageUrl } from "@/lib/blog/og";

// Lexend : conÃ§u pour rÃ©duire la charge de lecture (sÃ©niors, dyslexie).
const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  weight: ["400", "500", "600", "700"],
});

// Inter : hauteur d'x Ã©levÃ©e, chiffres tabulaires, rendu en petites tailles.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  weight: ["400", "500", "600", "700"],
});

// JetBrains Mono : scores, IDs, hashs dans les rÃ©sultats techniques.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  weight: ["400", "500"],
});

// â”€â”€â”€ Constantes rÃ©utilisables â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const SITE_NAME = "Anti-PÃ©pins";
const DESCRIPTION =
  "Signalez et analysez les escroqueries en ligne gratuitement. Anti-PÃ©pins protÃ¨ge les citoyens franÃ§ais contre les escroqueries, phishing et fraudes.";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),

  // â”€â”€ Titres â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  title: {
    default: `${SITE_NAME} â€” Signalement d'escroquerie en ligne`,
    template: `%s | ${SITE_NAME}`,
  },

  // â”€â”€ Description (155 chars max, avec mots-clÃ©s cibles) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  description: DESCRIPTION,

  // â”€â”€ Mots-clÃ©s (signal faible mais utile pour Bing/DuckDuckGo) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

  // â”€â”€ Auteur / Ã©diteur â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  authors: [{ name: SITE_NAME, url: BASE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,

  // â”€â”€ Canonique par dÃ©faut â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  alternates: {
    canonical: "/",
    languages: { "fr-FR": "/" },
  },

  // â”€â”€ Open Graph â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  openGraph: {
    siteName: SITE_NAME,
    locale: "fr_FR",
    type: "website",
    url: BASE_URL,
    title: `${SITE_NAME} â€” Signalement d'escroquerie en ligne`,
    description: DESCRIPTION,
    images: [
      {
        url: blogListingOgImageUrl({
          title: `${SITE_NAME}`,
          subtitle: 'Signalement d\'escroquerie en ligne',
        }),
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} â€” Plateforme de signalement d'escroquerie`,
      },
    ],
  },

  // â”€â”€ Twitter / X â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  twitter: {
    card: "summary_large_image",
    site: "@AntiPepins",
    creator: "@AntiPepins",
    title: `${SITE_NAME} â€” Signalement d'escroquerie en ligne`,
    description: DESCRIPTION,
    images: [
      blogListingOgImageUrl({
        title: `${SITE_NAME}`,
        subtitle: 'Signalement d\'escroquerie en ligne',
      }),
    ],
  },

  // â”€â”€ IcÃ´nes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  icons: {
    icon: [{ url: "/favicon.ico" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },

  // â”€â”€ Manifest PWA â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  manifest: "/site.webmanifest",

  // â”€â”€ Robots â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

  // â”€â”€ VÃ©rification Search Console â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  verification: {
    google: "RgBuILYHQpTI3BBydduFxtS11wi6UOeC7VTzwr33w6k",
  },

  // â”€â”€ CatÃ©gorie du site â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

// `@id` stable : les pages du cocon (lib/seo/cocon) et /securite dÃ©clarent
// `isPartOf: { "@id": BASE_URL + "#website" }`. Sans cet identifiant ici, la
// rÃ©fÃ©rence pointerait dans le vide et le graphe resterait fragmentÃ©.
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
    icon: "âœ“",
    style: { background: "#10B981", color: "white" },
  },
  error: {
    icon: "âœ—",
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
        {/* Schema.org â€” Organization */}
        <script
          id="schema-organization"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_SCHEMA) }}
        />

        {/* Schema.org â€” WebSite + SearchAction */}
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
