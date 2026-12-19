import type { NextConfig } from "next";
import { withBotId } from "botid/next/config";

function buildContentSecurityPolicy(
  development: boolean,
  observeInlineScripts = false,
): string {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self'",
    [
      "script-src 'self'",
      // Next embeds bootstrapping scripts in statically generated HTML.
      // Measure a stricter script policy before changing how pages render.
      ...(observeInlineScripts ? [] : ["'unsafe-inline'"]),
      ...(development ? ["'unsafe-eval'"] : []),
      "https://va.vercel-scripts.com",
    ].join(" "),
    "script-src-attr 'none'",
    ["style-src 'self'", "'unsafe-inline'"].join(" "),
    ["img-src 'self'", "data:", "blob:", "https:"].join(" "),
    ["font-src 'self'", "data:", "https://fonts.gstatic.com"].join(" "),
    [
      "connect-src 'self'",
      "https://vitals.vercel-insights.com",
    ].join(" "),
    "frame-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

const nextConfig: NextConfig = {
  //output: 'export',
  // Slugs alternatifs demandés / diffusés hors du site. Ils redirigent au lieu
  // de dupliquer : deux URLs servant le même contenu se cannibalisent et
  // diluent le maillage. Redirections permanentes (308), qui transmettent le
  // signal de lien à la cible.
  async redirects() {
    return [
      { source: '/a-propos', destination: '/about', permanent: true },
      { source: '/association', destination: '/about', permanent: true },
      { source: '/methodologie', destination: '/transparence', permanent: true },
      { source: '/confidentialite', destination: '/rgpd', permanent: true },
      { source: '/verifier-sms', destination: '/verifier-sms-arnaque', permanent: true },
      { source: '/verifier-email', destination: '/verifier-email-arnaque', permanent: true },
      { source: '/lien-suspect', destination: '/analyse-lien-suspect', permanent: true },
      { source: '/faux-support', destination: '/faux-support-technique', permanent: true },
      { source: '/deepfake', destination: '/deepfake-arnaque', permanent: true },
      // Page SEO local retirée : l'outil est national, la page ne servait que
      // l'ancrage associatif. Redirigée vers /about plutôt que supprimée en
      // 404, pour conserver le signal des liens déjà émis vers cette URL.
      { source: '/poitiers', destination: '/about', permanent: true },
    ];
  },
  async headers() {
    const development = process.env.NODE_ENV === "development";
    const observeInlineScripts = process.env.NODE_ENV === "production"
      && process.env.CSP_STRICT_REPORT_ONLY === "1";
    const policyHeaders = [
      {
        key: "Content-Security-Policy",
        value: buildContentSecurityPolicy(development),
      },
      // Browser diagnostics only: no reporting endpoint or payload collection.
      ...(observeInlineScripts ? [{
        key: "Content-Security-Policy-Report-Only",
        value: buildContentSecurityPolicy(false, true),
      }] : []),
    ];
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-XSS-Protection", value: "1; mode=block" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
      {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      },
    ];

    return [
      {
        source: "/(.*)",
        headers: [
          ...policyHeaders,
          ...securityHeaders,
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
  images: {
    unoptimized: false,
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 jours
  },
  // Optimisation pour la production
  productionBrowserSourceMaps: false,
  // Configuration pour améliorer les performances
  // Note: Pour optimiser le CSS, assurez-vous que:
  // 1. tailwind.config.js est correctement configuré avec les chemins 'content'
  // 2. Le build est exécuté en mode production: npm run build
  // 3. Les classes Tailwind non utilisées seront automatiquement purgées
};

export default withBotId(nextConfig);