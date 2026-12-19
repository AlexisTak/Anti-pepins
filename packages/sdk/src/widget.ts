/**
 * @file widget.ts
 *
 * Widget Anti-Pépins — Custom Element Web Component.
 * Open Source (MIT)
 *
 * Utilisation :
 * ```html
 * <anti-pepins-widget
 *   api-key="ap_sk_..."
 *   theme="light"
 *   language="fr">
 * </anti-pepins-widget>
 *
 * <script type="module">
 *   import { Widget } from '@anti-pepins/sdk';
 *   Widget.init();
 * </script>
 * ```
 */

import type { WidgetConfig, AnalysisResult } from './types';
import { analyze } from './index';

// ─── CSS du widget ────────────────────────────────────────────────────────────

const WIDGET_STYLES = `
  :host {
    all: initial;
    display: block;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    --ap-primary: #FF6B35;
    --ap-primary-hover: #E55A2B;
    --ap-bg: #FFFFFF;
    --ap-text: #1A1A1A;
    --ap-text-muted: #666666;
    --ap-border: #E0E0E0;
    --ap-radius: 12px;
    --ap-safe: #10B981;
    --ap-low: #F59E0B;
    --ap-suspicious: #F97316;
    --ap-dangerous: #EF4444;
    --ap-critical: #DC2626;
  }

  :host([theme="dark"]) {
    --ap-bg: #1A1A1A;
    --ap-text: #FFFFFF;
    --ap-text-muted: #999999;
    --ap-border: #333333;
  }

  .ap-widget {
    background: var(--ap-bg);
    border: 1px solid var(--ap-border);
    border-radius: var(--ap-radius);
    padding: 24px;
    max-width: 600px;
    margin: 0 auto;
  }

  .ap-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--ap-border);
  }

  .ap-logo {
    width: 40px;
    height: 40px;
    background: var(--ap-primary);
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-weight: bold;
    font-size: 20px;
  }

  .ap-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--ap-text);
    margin: 0;
  }

  .ap-subtitle {
    font-size: 13px;
    color: var(--ap-text-muted);
    margin: 4px 0 0 0;
  }

  .ap-input-group {
    margin-bottom: 16px;
  }

  .ap-label {
    display: block;
    font-size: 14px;
    font-weight: 500;
    color: var(--ap-text);
    margin-bottom: 8px;
  }

  .ap-input {
    width: 100%;
    padding: 12px 16px;
    border: 2px solid var(--ap-border);
    border-radius: calc(var(--ap-radius) - 4px);
    font-size: 15px;
    background: var(--ap-bg);
    color: var(--ap-text);
    transition: border-color 0.2s;
    box-sizing: border-box;
  }

  .ap-input:focus {
    outline: none;
    border-color: var(--ap-primary);
  }

  .ap-input::placeholder {
    color: var(--ap-text-muted);
  }

  .ap-select {
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 12px center;
    padding-right: 36px;
  }

  .ap-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px 24px;
    border: none;
    border-radius: calc(var(--ap-radius) - 4px);
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }

  .ap-btn-primary {
    background: var(--ap-primary);
    color: white;
    width: 100%;
  }

  .ap-btn-primary:hover {
    background: var(--ap-primary-hover);
  }

  .ap-btn-primary:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .ap-result {
    margin-top: 20px;
    padding: 20px;
    border-radius: calc(var(--ap-radius) - 4px);
    border: 2px solid;
  }

  .ap-result-safe {
    background: #ECFDF5;
    border-color: var(--ap-safe);
  }

  .ap-result-low {
    background: #FFFBEB;
    border-color: var(--ap-low);
  }

  .ap-result-suspicious {
    background: #FFF7ED;
    border-color: var(--ap-suspicious);
  }

  .ap-result-dangerous,
  .ap-result-critical {
    background: #FEF2F2;
    border-color: var(--ap-dangerous);
  }

  :host([theme="dark"]) .ap-result-safe { background: #064E3B; }
  :host([theme="dark"]) .ap-result-low { background: #78350F; }
  :host([theme="dark"]) .ap-result-suspicious { background: #7C2D12; }
  :host([theme="dark"]) .ap-result-dangerous,
  :host([theme="dark"]) .ap-result-critical { background: #7F1D1D; }

  .ap-result-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
  }

  .ap-score {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: bold;
    color: white;
  }

  .ap-score-safe { background: var(--ap-safe); }
  .ap-score-low { background: var(--ap-low); }
  .ap-score-suspicious { background: var(--ap-suspicious); }
  .ap-score-dangerous { background: var(--ap-dangerous); }
  .ap-score-critical { background: var(--ap-critical); }

  .ap-risk-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--ap-text);
    margin: 0;
  }

  .ap-risk-desc {
    font-size: 14px;
    color: var(--ap-text-muted);
    margin: 4px 0 0 0;
  }

  .ap-triggers {
    list-style: none;
    padding: 0;
    margin: 16px 0;
  }

  .ap-triggers li {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px 0;
    font-size: 14px;
    color: var(--ap-text);
    border-bottom: 1px solid var(--ap-border);
  }

  .ap-triggers li:last-child {
    border-bottom: none;
  }

  .ap-trigger-icon {
    color: var(--ap-suspicious);
    flex-shrink: 0;
  }

  .ap-actions {
    margin-top: 16px;
  }

  .ap-actions-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--ap-text);
    margin: 0 0 12px 0;
  }

  .ap-actions-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .ap-actions-list li {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 6px 0;
    font-size: 13px;
    color: var(--ap-text);
  }

  .ap-actions-icon {
    color: var(--ap-primary);
    flex-shrink: 0;
  }

  .ap-footer {
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid var(--ap-border);
    text-align: center;
    font-size: 12px;
    color: var(--ap-text-muted);
  }

  .ap-footer a {
    color: var(--ap-primary);
    text-decoration: none;
  }

  .ap-footer a:hover {
    text-decoration: underline;
  }

  .ap-loading {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px;
    color: var(--ap-text-muted);
  }

  .ap-spinner {
    width: 24px;
    height: 24px;
    border: 3px solid var(--ap-border);
    border-top-color: var(--ap-primary);
    border-radius: 50%;
    animation: ap-spin 1s linear infinite;
    margin-right: 12px;
  }

  @keyframes ap-spin {
    to { transform: rotate(360deg); }
  }

  .ap-hidden {
    display: none !important;
  }

  .ap-compact .ap-widget {
    padding: 16px;
  }

  .ap-compact .ap-title {
    font-size: 16px;
  }

  .ap-compact .ap-input {
    padding: 10px 14px;
    font-size: 14px;
  }
`;

// ─── Template HTML ────────────────────────────────────────────────────────────

function renderWidgetHTML(config: WidgetConfig): string {
  const isCompact = config.compact ? 'ap-compact' : '';
  const hideLogo = config.hideLogo ? 'ap-hidden' : '';
  const hideFooter = config.hideFooter ? 'ap-hidden' : '';

  return `
    <div class="ap-widget ${isCompact}">
      <div class="ap-header ${hideLogo}">
        <div class="ap-logo">AP</div>
        <div>
          <h2 class="ap-title">Anti-Pépins</h2>
          <p class="ap-subtitle">Détecteur d'arnaques</p>
        </div>
      </div>

      <div class="ap-input-group">
        <label class="ap-label" for="ap-input">Que voulez-vous vérifier ?</label>
        <select id="ap-type" class="ap-input ap-select">
          <option value="auto">🔄 Détection automatique</option>
          <option value="url">🔗 Un lien internet</option>
          <option value="email">📧 Un email</option>
          <option value="phone">📞 Un numéro de téléphone</option>
          <option value="message">💬 Un message</option>
        </select>
      </div>

      <div class="ap-input-group">
        <label class="ap-label" for="ap-input">Collez le contenu à analyser</label>
        <textarea
          id="ap-input"
          class="ap-input"
          rows="4"
          placeholder="Exemple : https://site-suspect.com ou le texte du message..."
        ></textarea>
      </div>

      <button id="ap-analyze" class="ap-btn ap-btn-primary">
        🔍 Analyser
      </button>

      <div id="ap-loading" class="ap-loading ap-hidden">
        <div class="ap-spinner"></div>
        <span>Analyse en cours...</span>
      </div>

      <div id="ap-result" class="ap-hidden"></div>

      <div class="ap-footer ${hideFooter}">
        Propulsé par <a href="https://anti-pepins.vercel.app" target="_blank" rel="noopener">Anti-Pépins</a>
      </div>
    </div>
  `;
}

// ─── Custom Element ───────────────────────────────────────────────────────────

// Allow the SDK entry point to be imported outside a browser.
const WidgetElementBase = globalThis.HTMLElement ?? (class {} as unknown as typeof HTMLElement);

class AntiPepinsWidget extends WidgetElementBase {
  private config: WidgetConfig | null = null;
  private shadow: ShadowRoot;
  private result: AnalysisResult | null = null;

  static get observedAttributes(): string[] {
    return ['api-key', 'theme', 'language', 'endpoint', 'compact'];
  }

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = WIDGET_STYLES;
    this.shadow.appendChild(style);
  }

  connectedCallback(): void {
    this.render();
    this.attachEvents();
  }

  attributeChangedCallback(): void {
    if (this.config) {
      this.render();
    }
  }

  private getConfig(): WidgetConfig {
    const apiKey = this.getAttribute('api-key') ?? undefined;
    const theme = (this.getAttribute('theme') as 'light' | 'dark' | 'auto') ?? 'light';
    const language = (this.getAttribute('language') as 'fr' | 'en') ?? 'fr';
    const endpoint = this.getAttribute('endpoint') ?? undefined;
    const compact = this.hasAttribute('compact');
    const hideLogo = this.hasAttribute('hide-logo');
    const hideFooter = this.hasAttribute('hide-footer');
    const primaryColor = this.getAttribute('primary-color') ?? undefined;
    const borderRadius = this.getAttribute('border-radius') ?? undefined;

    return {
      target: this,
      apiKey,
      theme,
      language,
      endpoint,
      compact,
      hideLogo,
      hideFooter,
      primaryColor,
      borderRadius,
    };
  }

  private render(): void {
    this.config = this.getConfig();

    // Appliquer les variables CSS personnalisées
    if (this.config.primaryColor) {
      this.style.setProperty('--ap-primary', this.config.primaryColor);
    }
    if (this.config.borderRadius) {
      this.style.setProperty('--ap-radius', this.config.borderRadius);
    }

    // Appliquer le thème
    if (this.config.theme === 'dark') {
      this.setAttribute('theme', 'dark');
    } else if (this.config.theme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.setAttribute('theme', prefersDark ? 'dark' : 'light');
    } else {
      this.setAttribute('theme', 'light');
    }

    // Appliquer le mode compact
    if (this.config.compact) {
      this.classList.add('ap-compact');
    }

    this.shadow.innerHTML = `<style>${WIDGET_STYLES}</style>${renderWidgetHTML(this.config)}`;
  }

  private attachEvents(): void {
    const analyzeBtn = this.shadow.getElementById('ap-analyze') as HTMLButtonElement;
    const input = this.shadow.getElementById('ap-input') as HTMLTextAreaElement;
    const typeSelect = this.shadow.getElementById('ap-type') as HTMLSelectElement;
    const loading = this.shadow.getElementById('ap-loading');
    const result = this.shadow.getElementById('ap-result');

    if (!analyzeBtn || !input || !typeSelect || !loading || !result) return;

    analyzeBtn.addEventListener('click', async () => {
      const value = input.value.trim();
      if (!value) {
        input.focus();
        input.style.borderColor = 'var(--ap-dangerous)';
        setTimeout(() => {
          input.style.borderColor = '';
        }, 2000);
        return;
      }

      // UI loading
      loading.classList.remove('ap-hidden');
      result.classList.add('ap-hidden');
      analyzeBtn.disabled = true;

      try {
        const type = typeSelect.value as 'url' | 'email' | 'phone' | 'message' | 'auto' | undefined;
        const analyzeOptions = type && type !== 'auto' ? { type: type as 'url' | 'email' | 'phone' | 'message' } : undefined;

        this.result = await analyze(value, {
          ...analyzeOptions,
          apiKey: this.config?.apiKey,
          apiEndpoint: this.config?.endpoint,
        });

        this.renderResult(result);

        // Callback
        if (this.config?.onAnalyze && this.result) {
          this.config.onAnalyze(this.result);
        }
      } catch (error) {
        result.innerHTML = `
          <div class="ap-result ap-result-dangerous">
            <p class="ap-risk-title">❌ Erreur lors de l'analyse</p>
            <p class="ap-risk-desc">${error instanceof Error ? error.message : 'Erreur inconnue'}</p>
          </div>
        `;
        result.classList.remove('ap-hidden');

        // Callback erreur
        if (this.config?.onError) {
          this.config.onError(error instanceof Error ? error : new Error('Erreur inconnue'));
        }
      } finally {
        loading.classList.add('ap-hidden');
        analyzeBtn.disabled = false;
      }
    });
  }

  private renderResult(container: HTMLElement): void {
    if (!this.result) return;

    const { score, risk, scamTypes, recommendation, actions, triggers } = this.result;

    const riskLabels: Record<string, string> = {
      uncertain: 'Impossible de conclure',
      safe: 'Aucun signal détecté',
      low: 'ℹ️ Risque faible',
      suspicious: '⚠️ Suspect',
      dangerous: '🚨 Dangereux',
      critical: '🚨 Très dangereux',
    };

    const riskClass = `ap-result-${risk}`;
    const scoreClass = `ap-score-${risk}`;

    container.innerHTML = `
      <div class="ap-result ${riskClass}">
        <div class="ap-result-header">
          <div class="ap-score ${scoreClass}">${risk === "uncertain" ? "?" : score}</div>
          <div>
            <h3 class="ap-risk-title">${riskLabels[risk] ?? 'Inconnu'}</h3>
            <p class="ap-risk-desc">${risk === 'uncertain' ? 'Vérifiez la demande avant d’agir.' : `Score d’arnaque : ${score}/100`}</p>
          </div>
        </div>

        ${scamTypes.filter(t => t !== 'unknown').length > 0 ? `
          <div>
            <strong>Types d'arnaque détectés :</strong>
            <div style="display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px;">
              ${scamTypes.filter(t => t !== 'unknown').map(t => `
                <span style="
                  display: inline-block;
                  padding: 4px 12px;
                  background: var(--ap-suspicious);
                  color: white;
                  border-radius: 16px;
                  font-size: 12px;
                  font-weight: 500;
                ">${this.formatScamType(t)}</span>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${triggers.length > 0 ? `
          <ul class="ap-triggers">
            ${triggers.slice(0, 5).map(trigger => `
              <li>
                <span class="ap-trigger-icon">⚠️</span>
                <span>${trigger.replace(/^[^:]+: /, '')}</span>
              </li>
            `).join('')}
          </ul>
        ` : ''}

        <div class="ap-actions">
          <h4 class="ap-actions-title">💡 Que faire ?</h4>
          <ul class="ap-actions-list">
            ${actions.slice(0, 5).map(action => `
              <li>
                <span class="ap-actions-icon">→</span>
                <span>${action}</span>
              </li>
            `).join('')}
          </ul>
        </div>

        <div style="margin-top: 16px; padding: 12px; background: rgba(0,0,0,0.05); border-radius: 8px; font-size: 13px;">
          <strong>Recommandation :</strong><br>
          ${recommendation}
        </div>
      </div>
    `;

    container.classList.remove('ap-hidden');
  }

  private formatScamType(type: string): string {
    const labels: Record<string, string> = {
      phishing: 'Hameçonnage',
      'fake-website': 'Faux site',
      'scam-call': 'Appel frauduleux',
      investment: 'Investissement',
      romance: 'Arnaque sentimentale',
      'social-engineering': 'Manipulation',
      'tech-support': 'Faux support technique',
      'fake-delivery': 'Faux colis',
      brouteur: 'Brouteur',
      lottery: 'Fausse loterie',
      'crypto-scam': 'Cryptomonnaie',
      impersonation: 'Usurpation d\'identité',
      'fake-company': 'Fausse entreprise',
      'gaming-scam': 'Jeu en ligne',
    };
    return labels[type] ?? type;
  }

  /**
   * Méthode publique pour analyser une valeur programmatiquement.
   */
  public async analyzeValue(value: string, type?: string): Promise<AnalysisResult | null> {
    const input = this.shadow.getElementById('ap-input') as HTMLTextAreaElement;
    const typeSelect = this.shadow.getElementById('ap-type') as HTMLSelectElement;

    if (input) input.value = value;
    if (typeSelect && type) typeSelect.value = type;

    const analyzeBtn = this.shadow.getElementById('ap-analyze') as HTMLButtonElement;
    if (analyzeBtn) {
      analyzeBtn.click();
      // Attendre le résultat via le callback
      return new Promise((resolve) => {
        if (this.config) {
          this.config.onAnalyze = (result) => {
            this.result = result;
            resolve(result);
          };
        } else {
          resolve(null);
        }
      });
    }

    return null;
  }
}

// ─── Initialisation ───────────────────────────────────────────────────────────

/**
 * Objet Widget pour initialiser le custom element.
 */
export const Widget = {
  /**
   * Initialise le widget Anti-Pépins.
   * À appeler une seule fois au chargement de la page.
   */
  init(config?: WidgetConfig): void {
    if (typeof customElements === 'undefined' || typeof document === 'undefined') return;
    // Définir le custom element s'il n'existe pas déjà
    if (!customElements.get('anti-pepins-widget')) {
      customElements.define('anti-pepins-widget', AntiPepinsWidget);
    }

    // Si une config est fournie, l'appliquer aux widgets existants
    if (config) {
      const widgets = document.querySelectorAll('anti-pepins-widget');
      widgets.forEach((widget) => {
        if (config.apiKey) widget.setAttribute('api-key', config.apiKey);
        if (config.theme) widget.setAttribute('theme', config.theme);
        if (config.language) widget.setAttribute('language', config.language);
        if (config.endpoint) widget.setAttribute('endpoint', config.endpoint);
        if (config.compact) widget.setAttribute('compact', '');
        if (config.hideLogo) widget.setAttribute('hide-logo', '');
        if (config.hideFooter) widget.setAttribute('hide-footer', '');
        if (config.primaryColor) widget.setAttribute('primary-color', config.primaryColor);
        if (config.borderRadius) widget.setAttribute('border-radius', config.borderRadius);
      });
    }
  },

  /**
   * Détruit tous les widgets et nettoie le DOM.
   */
  destroy(): void {
    if (typeof document === 'undefined') return;
    const widgets = document.querySelectorAll('anti-pepins-widget');
    widgets.forEach((widget) => {
      widget.remove();
    });
  },

  /**
   * Analyse une valeur sans widget UI.
   * Utility function pour usage programmatique.
   */
  analyze: analyze,
};
