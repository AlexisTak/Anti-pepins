import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AccentKey = 'emerald' | 'blue' | 'indigo' | 'violet' | 'rose' | 'cyan';

// Palette volontairement séparée de RiskColors (ui/theme.ts) : la couleur de risque
// d'un verdict n'est jamais personnalisable, elle doit rester reconnaissable partout.
// Ni rouge ni orange ici, pour ne jamais se confondre avec un bandeau "dangereux".
export const ACCENT_COLORS: Readonly<Record<AccentKey, string>> = {
  emerald: '#14B8A6',
  blue: '#2563EB',
  indigo: '#4F46E5',
  violet: '#7C3AED',
  rose: '#DB2777',
  cyan: '#06B6D4',
};

export const ACCENT_LABELS: Readonly<Record<AccentKey, string>> = {
  emerald: 'Émeraude',
  blue: 'Bleu',
  indigo: 'Indigo',
  violet: 'Violet',
  rose: 'Rose',
  cyan: 'Cyan',
};

interface PreferencesState {
  themeMode: ThemeMode;
  accent: AccentKey;
  setThemeMode: (mode: ThemeMode) => void;
  setAccent: (accent: AccentKey) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      themeMode: 'system',
      accent: 'emerald',
      setThemeMode: (themeMode) => set({ themeMode }),
      setAccent: (accent) => set({ accent }),
    }),
    {
      name: 'anti-pepins.preferences',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
