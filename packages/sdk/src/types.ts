/**
 * @file types.ts
 * Types partagés pour le SDK Anti-Pépins.
 * Open Source (MIT) — peut être utilisé indépendamment du backend.
 */

// ─── Types de base ────────────────────────────────────────────────────────────

/** Types d'entrée analysables. */
export type AnalyzableType = 'url' | 'email' | 'phone' | 'message' | 'text';

/** Niveaux de risque. */
export type RiskLevel = 'uncertain' | 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';

/** Familles d'arnaques détectées. */
export type ScamType =
  | 'phishing'
  | 'fake-website'
  | 'scam-call'
  | 'investment'
  | 'romance'
  | 'social-engineering'
  | 'tech-support'
  | 'fake-delivery'
  | 'brouteur'
  | 'lottery'
  | 'crypto-scam'
  | 'impersonation'
  | 'fake-company'
  | 'gaming-scam'
  | 'unknown';

// ─── Résultat d'analyse ───────────────────────────────────────────────────────

/** Trigger individuel détecté par les regex. */
export interface RegexTrigger {
  type: string;
  pattern: string;
  match: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description?: string;
}

/** Résultat de l'analyse regex. */
export interface RegexResult {
  score: number;
  triggers: RegexTrigger[];
  details: Record<string, unknown>;
}

/** Résultat d'analyse IA (optionnel, seulement si backend appelé). */
export interface AIResult {
  explanation: string;
  indicators: string[];
  confidence: number;
}

/** Résultat complet d'une analyse. */
export interface AnalysisResult {
  /** Identifiant unique de l'analyse. */
  analysisId: string;

  /** Type d'entrée analysée. */
  inputType: AnalyzableType;

  /** Valeur analysée (tronquée si trop longue). */
  inputValue: string;

  /** Score de risque (0-100). */
  score: number;

  /** Niveau de risque. */
  risk: RiskLevel;

  /** Types d'arnaques détectés. */
  scamTypes: ScamType[];

  /** Recommandation pour l'utilisateur. */
  recommendation: string;

  /** Actions conseillées. */
  actions: string[];

  /** Triggers détectés (pour debugging). */
  triggers: string[];

  /** Résultat de l'analyse regex. */
  regex: RegexResult;

  /** Résultat IA (optionnel). */
  ai: AIResult | null;

  /** Timestamp ISO 8601. */
  timestamp: string;

  /** Si le résultat vient du cache. */
  cached?: boolean;

  /** Champs de contexte (optionnels). */
  contextFields?: Record<string, string>;
}

// ─── Options d'analyse ────────────────────────────────────────────────────────

export interface AnalyzeOptions {
  /** Type d'entrée (auto-détecté si non spécifié). */
  type?: AnalyzableType;

  /** Contexte optionnel (ex: corps d'email contenant une URL). */
  context?: string;

  /** Endpoint API pour analyse complète (avec IA). */
  apiEndpoint?: string;

  /** Clé API pour l'endpoint. */
  apiKey?: string;

  /** Timeout en ms (défaut: 10000). */
  timeout?: number;
}

// ─── Configuration du widget ──────────────────────────────────────────────────

export interface WidgetConfig {
  /** Clé API (optionnelle pour analyse locale, requise pour API). */
  apiKey?: string;

  /** Endpoint API (défaut: https://anti-pepins.vercel.app/api/sdk/v1/analyze). */
  endpoint?: string;

  /** Sélecteur DOM ou élément cible. */
  target: string | HTMLElement;

  /** Thème: 'light', 'dark', 'auto'. */
  theme?: 'light' | 'dark' | 'auto';

  /** Langue: 'fr', 'en'. */
  language?: 'fr' | 'en';

  /** Couleur primaire (CSS color). */
  primaryColor?: string;

  /** Rayon de bordure (CSS). */
  borderRadius?: string;

  /** Masquer le logo Anti-Pépins. */
  hideLogo?: boolean;

  /** Masquer le footer. */
  hideFooter?: boolean;

  /** Mode compact. */
  compact?: boolean;

  /** Largeur (CSS). */
  width?: string;

  /** Hauteur (CSS). */
  height?: string;

  /** Callback après analyse. */
  onAnalyze?: (result: AnalysisResult) => void;

  /** Callback en cas d'erreur. */
  onError?: (error: Error) => void;
}

// ─── Interface publique du SDK ────────────────────────────────────────────────

export interface AntiPepinsSDK {
  /** Initialise le widget. */
  init(config: WidgetConfig): void;

  /** Analyse une valeur (URL, email, phone, message, text). */
  analyze(value: string, options?: AnalyzeOptions): Promise<AnalysisResult>;

  /** Analyse une URL. */
  analyzeURL(url: string): Promise<AnalysisResult>;

  /** Analyse un email. */
  analyzeEmail(email: string): Promise<AnalysisResult>;

  /** Analyse un numéro de téléphone. */
  analyzePhone(phone: string): Promise<AnalysisResult>;

  /** Analyse un SMS. */
  analyzeSMS(phone: string, message: string): Promise<AnalysisResult>;

  /** Analyse un message. */
  analyzeMessage(message: string): Promise<AnalysisResult>;

  /** Détruit le widget et nettoie le DOM. */
  destroy(): void;
}
