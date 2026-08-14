import { ACCENT_COLORS, usePreferencesStore } from '@/device/preferences-store';
import { Colors } from '@/ui/theme';
import { useResolvedColorScheme } from '@/ui/use-color-scheme-preference';

export function useTheme() {
  const resolvedScheme = useResolvedColorScheme();
  const accent = usePreferencesStore((state) => state.accent);

  return {
    ...Colors[resolvedScheme],
    accent: ACCENT_COLORS[accent],
  };
}
