/**
 * @file app/api/sdk/v1/config/route.ts
 *
 * Endpoint de configuration pour le widget SDK.
 * Permet aux intégrations de récupérer la configuration (thèmes, langues, feature flags).
 *
 * GET /api/sdk/v1/config
 *
 * Réponse:
 * {
 *   "success": true,
 *   "data": {
 *     "version": "1.0.0",
 *     "themes": ["light", "dark", "auto"],
 *     "languages": ["fr", "en"],
 *     "features": {
 *       "analyze": true,
 *       "report": false,
 *       "history": false
 *     },
 *     "customization": {
 *       "primaryColor": "#FF6B35",
 *       "borderRadius": "12px",
 *       "fontFamily": "system-ui"
 *     }
 *   }
 * }
 */

import { NextResponse } from 'next/server';
import { isSdkAnalysisEnabled } from '@/lib/api-keys';

// ─── Configuration du SDK ─────────────────────────────────────────────────────

const SDK_CONFIG = {
  version: '1.0.0',

  // Thèmes supportés
  themes: ['light', 'dark', 'auto'] as const,

  // Langues supportées
  languages: ['fr', 'en'] as const,

  // Feature flags
  features: {
    analyze: true,
    report: false,
    history: false, // Bientôt
    blacklistSync: false, // Non exposé aux intégrateurs du SDK
    customBranding: true,
  },

  // Personnalisation par défaut
  customization: {
    primaryColor: '#FF6B35', // Orange Anti-Pépins
    borderRadius: '12px',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },

  // Types d'analyse supportés
  analyzableTypes: ['url', 'email', 'phone', 'message', 'text'] as const,

  // Niveaux de risque
  riskLevels: ['uncertain', 'safe', 'low', 'suspicious', 'dangerous', 'critical'] as const,

  // Limites
  limits: {
    maxValueLength: 10000,
    maxContextLength: 5000,
    maxLinksInEmail: 10,
  },
} as const;

// ─── Handler GET ──────────────────────────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    success: true,
    data: { ...SDK_CONFIG, features: { ...SDK_CONFIG.features, remoteAnalyze: isSdkAnalysisEnabled() } },
  });
}
