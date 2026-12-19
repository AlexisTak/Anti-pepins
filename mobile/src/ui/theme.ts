/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import type { ComponentProps } from 'react';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

// Un niveau de risque = une couleur ET une icône, jamais la couleur seule
// (contrainte d'accessibilité, plan_mobile.md section 6).
export type RiskLevel = 'uncertain' | 'safe' | 'low' | 'suspicious' | 'dangerous' | 'critical';

export const RiskColors: Record<RiskLevel, string> = {
  uncertain: '#854D0E',
  safe: '#1B8A5A',
  low: '#4C8DFF',
  suspicious: '#D68A00',
  dangerous: '#E0562B',
  critical: '#C2273D',
};

type IoniconsName = ComponentProps<typeof Ionicons>['name'];

export const RiskIcons: Record<RiskLevel, IoniconsName> = {
  uncertain: 'help-circle',
  safe: 'checkmark-circle',
  low: 'information-circle',
  suspicious: 'help-circle',
  dangerous: 'warning',
  critical: 'alert-circle',
};

export const RiskLabels: Record<RiskLevel, string> = {
  uncertain: 'Impossible de conclure',
  safe: 'Aucun signal détecté',
  low: 'Risque faible',
  suspicious: 'Suspect',
  dangerous: 'Dangereux',
  critical: 'Danger critique',
};
