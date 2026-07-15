import type { NextConfig } from "next";
import path from "path";
import { withBotId } from "botid/next/config";

function buildContentSecurityPolicy(): string {
  const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseConnectSources = supabaseOrigin
    ? [supabaseOrigin, supabaseOrigin.replace(/^https/i, "wss")]
    : ["https://*.supabase.co", "wss://*.supabase.co"];

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self'",
    [
      "script-src 'self'",
      "'unsafe-inline'",
      "'unsafe-eval'",
      "https://challenges.cloudflare.com",
      "https://va.vercel-scripts.com",
    ].join(" "),
    ["style-src 'self'", "'unsafe-inline'"].join(" "),
    ["img-src 'self'", "data:", "blob:", "https:"].join(" "),
    ["font-src 'self'", "data:", "https://fonts.gstatic.com"].join(" "),
    [
      "connect-src 'self'",
      "https://challenges.cloudflare.com",
      "https://vitals.vercel-insights.com",
      ...supabaseConnectSources,
    ].join(" "),
    ["frame-src 'self'", "https://challenges.cloudflare.com"].join(" "),
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

const contentSecurityPolicy = buildContentSecurityPolicy();

const nextConfig: NextConfig = {
  //output: 'export',
  turbopack: {
    resolveAlias: {
      "@anti-pepins/shared": "./packages/shared/src/index.ts",
    },
  },
  // Kept for `next build --webpack` fallback; Turbopack uses `turbopack.resolveAlias`.
  webpack(config) {
    config.resolve.alias["@anti-pepins/shared"] = path.join(
      __dirname,
      "packages/shared/src/index.ts",
    );
    return config;
  },
  async headers() {
    const securityHeaders = [
      { key: "Content-Security-Policy", value: contentSecurityPolicy },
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
          ...securityHeaders,
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          ...securityHeaders,
          { key: "X-Frame-Options", value: "DENY" },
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