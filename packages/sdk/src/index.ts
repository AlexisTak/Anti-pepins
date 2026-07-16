/**
 * @file index.ts
 *
 * SDK Anti-Pépins — Point d'entrée principal.
 * Open Source (MIT)
 *
 * Utilisation :
 * ```ts
 * import { analyze, analyzeURL, Widget } from '@anti-pepins/sdk';
 *
 * // Analyse locale (sans API)
 * const result = analyze('https://site-suspect.com');
 *
 * // Analyse via API (avec IA)
 * const result = await analyze('https://site-suspect.com', {
 *   apiKey: 'ap_sk_...',
 *   apiEndpoint: 'https://anti-pepins.biscuits-ia.com/api/sdk/v1',
 * });
 * ```
 */

export type {
  AnalyzableType,
  RiskLevel,
  ScamType,
  AnalysisResult,
  RegexResult,
  RegexTrigger,
  AIResult,
  AnalyzeOptions,
  WidgetConfig,
  AntiPepinsSDK,
} from './types';

export {
  detectType,
  analyzeURL,
  analyzeEmail,
  analyzePhone,
  analyzeMessage,
  analyzeLocal,
  scoreToRisk,
  getRecommendations,
} from './analyzer';

export { Widget } from './widget';

// ─── Fonctions publiques ──────────────────────────────────────────────────────

import type { AnalyzeOptions, AnalysisResult } from './types';
import { analyzeLocal } from './analyzer';

/**
 * Analyse une valeur (URL, email, phone, message, text).
 *
 * Si `options.apiKey` et `options.apiEndpoint` sont fournis,
 * utilise l'API backend pour une analyse complète (IA + threat intel).
 * Sinon, utilise l'analyseur local (regex uniquement).
 */
export async function analyze(
  value: string,
  options: AnalyzeOptions = {},
): Promise<AnalysisResult> {
  // Analyse via API si configurée
  if (options.apiKey && options.apiEndpoint) {
    return analyzeWithAPI(value, options);
  }

  // Analyse locale par défaut
  return analyzeLocal(value, options);
}

/**
 * Analyse une URL.
 */
export async function analyzeURL(value: string, options?: AnalyzeOptions): Promise<AnalysisResult> {
  return analyze(value, { ...options, type: 'url' });
}

/**
 * Analyse un email.
 */
export async function analyzeEmail(value: string, options?: AnalyzeOptions): Promise<AnalysisResult> {
  return analyze(value, { ...options, type: 'email' });
}

/**
 * Analyse un numéro de téléphone.
 */
export async function analyzePhone(value: string, options?: AnalyzeOptions): Promise<AnalysisResult> {
  return analyze(value, { ...options, type: 'phone' });
}

/**
 * Analyse un SMS (numéro + message).
 */
export async function analyzeSMS(
  phone: string,
  message: string,
  options?: AnalyzeOptions,
): Promise<AnalysisResult> {
  const combined = `${message}\n\nExpéditeur : ${phone}`;
  return analyze(combined, { ...options, type: 'message' });
}

/**
 * Analyse un message.
 */
export async function analyzeMessage(value: string, options?: AnalyzeOptions): Promise<AnalysisResult> {
  return analyze(value, { ...options, type: 'message' });
}

// ─── Helper API ───────────────────────────────────────────────────────────────

async function analyzeWithAPI(
  value: string,
  options: AnalyzeOptions,
): Promise<AnalysisResult> {
  const endpoint = options.apiEndpoint ?? 'https://anti-pepins.biscuits-ia.com/api/sdk/v1/analyze';
  const timeout = options.timeout ?? 10000;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${options.apiKey}`,
      },
      body: JSON.stringify({
        type: options.type,
        value,
        context: options.context,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Erreur API' }));
      throw new Error(error.error ?? 'Échec de l\'analyse API');
    }

    const result = await response.json();
    return result.data as AnalysisResult;
  } catch (error) {
    clearTimeout(timeoutId);

    // Fallback sur l'analyse locale en cas d'erreur API
    console.warn('[SDK] API error, falling back to local analysis:', error);
    return analyzeLocal(value, options);
  }
}

// ─── Version ──────────────────────────────────────────────────────────────────

export const VERSION = '1.0.0';
