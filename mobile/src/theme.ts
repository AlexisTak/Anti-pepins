/**
 * Thème Anti-Pépins mobile — palette alignée sur les niveaux de risque
 * renvoyés par l'API (safe / low / suspicious / dangerous / critical).
 */

import type { RiskLevel } from '@anti-pepins/shared';
import { RISK_LABELS } from '@anti-pepins/shared';

export const colors = {
  background: '#0f1115',
  surface:    '#1a1d24',
  surfaceAlt: '#232733',
  border:     '#2e3340',
  text:       '#f2f4f8',
  textMuted:  '#9aa3b2',
  primary:    '#4f8cff',
  primaryDark:'#2f6ae0',
  white:      '#ffffff',

  risk: {
    safe:       '#2ecc71',
    low:        '#a3d977',
    suspicious: '#f5a623',
    dangerous:  '#f0642f',
    critical:   '#e53935',
  } as const,
};

export type { RiskLevel };
export { RISK_LABELS as riskLabels };

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};
