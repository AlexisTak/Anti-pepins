import type { NextConfig } from 'next'
import { withBotId } from 'botid/next/config';

const nextConfig: NextConfig = {
  //output: 'export',
  async headers() {
    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-XSS-Protection', value: '1; mode=block' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
    ];

    return [
      {
        source: '/(.*)',
        headers: [
          ...securityHeaders,
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        source: '/admin/:path*',
        headers: [
          ...securityHeaders,
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
  images: {
    unoptimized: false,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        port: '',
        pathname: '/images/**',
      },
    ],
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 jours
  },
  // Optimisation pour la production
  productionBrowserSourceMaps: false,
  // Configuration pour améliorer les performances
  // Note: Pour optimiser le CSS, assurez-vous que:
  // 1. tailwind.config.js est correctement configuré avec les chemins 'content'
  // 2. Le build est exécuté en mode production: npm run build
  // 3. Les classes Tailwind non utilisées seront automatiquement purgées
}

export default withBotId(nextConfig);