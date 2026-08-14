import { usePreferencesStore } from '@/device/preferences-store';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Résout le mode clair/sombre effectif : la préférence utilisateur l'emporte sur
 * le système, sauf en mode "system" (comportement historique par défaut). */
export function useResolvedColorScheme(): 'light' | 'dark' {
  const systemScheme = useColorScheme();
  const themeMode = usePreferencesStore((state) => state.themeMode);

  if (themeMode !== 'system') return themeMode;
  return systemScheme === 'unspecified' ? 'light' : systemScheme;
}
