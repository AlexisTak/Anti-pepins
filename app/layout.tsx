import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Toaster, type ToasterProps } from "react-hot-toast";
import { Analytics } from "@vercel/analytics/next";
import CookieBanner from "@/components/CookieBanner";
import Script from "next/script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  preload: true, // Preload fonts for better performance
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: true, // Preload fonts for better performance
});

export const metadata: Metadata = {
  metadataBase: new URL("https://anti-pepins.biscuits-ia.com"),
  title: {
    default: "Anti-Pépins — Collectif contre les arnaques",
    template: "%s | Anti-Pépins",
  },
  description: "Signalement et analyse des arnaques en ligne. Plateforme gratuite pour protéger les citoyens français.",
  openGraph: {
    siteName: "Anti-Pépins",
    locale: "fr_FR",
    type: "website",
  },
  icons: { icon: "./logo.webp" },
  manifest: "/site.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  twitter: {
    card: "summary_large_image",
    site: "@AntiPepins",
    creator: "@AntiPepins",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      data-theme="light"
    >
      <head>
        {/* Organization Schema.org structured data */}
        <Script
          id="organization-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              "name": "Anti-Pépins",
              "url": "https://anti-pepins.biscuits-ia.com",
              "logo": "https://anti-pepins.biscuits-ia.com/logo.webp",
              "description": "Collectif contre les arnaques en ligne. Signalement et analyse des arnaques pour protéger les citoyens français.",
              "foundingDate": "2023",
              "address": {
                "@type": "PostalAddress",
                "addressCountry": "FR"
              },
              "sameAs": [
                "https://twitter.com/AntiPepins",
                "https://github.com/AlexisTak/Anti-pepins"
              ]
            })
          }}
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
