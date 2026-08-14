import { ACCENT_COLORS, ACCENT_LABELS, type AccentKey, usePreferencesStore } from './preferences-store';

const ACCENT_KEYS: AccentKey[] = ['emerald', 'blue', 'indigo', 'violet', 'rose', 'cyan'];

describe('usePreferencesStore', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ themeMode: 'system', accent: 'emerald' });
  });

  it('defaults to system theme and the emerald accent', () => {
    const state = usePreferencesStore.getState();
    expect(state.themeMode).toBe('system');
    expect(state.accent).toBe('emerald');
  });

  it('updates the theme mode', () => {
    usePreferencesStore.getState().setThemeMode('dark');
    expect(usePreferencesStore.getState().themeMode).toBe('dark');
  });

  it('updates the accent color', () => {
    usePreferencesStore.getState().setAccent('violet');
    expect(usePreferencesStore.getState().accent).toBe('violet');
  });

  it('never offers a risk color (red/orange) as an accent', () => {
    // RiskColors.dangerous/critical (ui/theme.ts) sont dans cette famille — un accent
    // dans la même gamme se confondrait avec un bandeau de risque élevé.
    for (const key of ACCENT_KEYS) {
      expect(ACCENT_COLORS[key].toLowerCase()).not.toMatch(/^#(e0|c2|d6)/);
    }
  });

  it('has a label for every accent color', () => {
    for (const key of ACCENT_KEYS) {
      expect(ACCENT_LABELS[key]).toBeTruthy();
    }
  });
});
