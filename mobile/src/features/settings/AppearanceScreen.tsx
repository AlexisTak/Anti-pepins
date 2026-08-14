import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ACCENT_COLORS,
  ACCENT_LABELS,
  type AccentKey,
  type ThemeMode,
  usePreferencesStore,
} from '@/device/preferences-store';
import { MaxContentWidth, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';

const THEME_MODE_OPTIONS: { mode: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { mode: 'light', label: 'Clair', icon: 'sunny-outline' },
  { mode: 'dark', label: 'Sombre', icon: 'moon-outline' },
  { mode: 'system', label: 'Système', icon: 'phone-portrait-outline' },
];

const ACCENT_ORDER: AccentKey[] = ['emerald', 'blue', 'indigo', 'violet', 'rose', 'cyan'];

export function AppearanceScreen() {
  const theme = useTheme();
  const themeMode = usePreferencesStore((state) => state.themeMode);
  const accent = usePreferencesStore((state) => state.accent);
  const setThemeMode = usePreferencesStore((state) => state.setThemeMode);
  const setAccent = usePreferencesStore((state) => state.setAccent);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="title" style={styles.title}>
          Apparence
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.subtitle}>
          Personnalisez Anti-Pépins comme vous voulez — ça ne change rien à l’analyse.
        </ThemedText>

        <View style={[styles.previewCard, { backgroundColor: theme.accent }]}>
          <Ionicons name="shield-checkmark" size={28} color="#FFFFFF" />
          <ThemedText style={styles.previewText}>Aperçu en direct</ThemedText>
        </View>

        <ThemedText type="small" themeColor="textSecondary" style={styles.sectionTitle}>
          THÈME
        </ThemedText>
        <View style={styles.modeRow}>
          {THEME_MODE_OPTIONS.map(({ mode, label, icon }) => {
            const selected = mode === themeMode;
            return (
              <Pressable
                key={mode}
                onPress={() => setThemeMode(mode)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Thème ${label}`}
                style={[
                  styles.modeCard,
                  {
                    backgroundColor: theme.backgroundElement,
                    borderColor: selected ? theme.accent : 'transparent',
                  },
                ]}
              >
                <Ionicons name={icon} size={26} color={selected ? theme.accent : theme.textSecondary} />
                <ThemedText type="small" style={selected ? { color: theme.accent, fontWeight: '600' } : undefined}>
                  {label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        <ThemedText type="small" themeColor="textSecondary" style={styles.sectionTitle}>
          COULEUR D’ACCENT
        </ThemedText>
        <View style={styles.accentRow}>
          {ACCENT_ORDER.map((key) => {
            const selected = key === accent;
            return (
              <Pressable
                key={key}
                onPress={() => setAccent(key)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Accent ${ACCENT_LABELS[key]}`}
                style={styles.swatchWrapper}
              >
                <View style={[styles.swatch, { backgroundColor: ACCENT_COLORS[key] }]}>
                  {selected && <Ionicons name="checkmark" size={20} color="#FFFFFF" />}
                </View>
                <ThemedText type="small" themeColor="textSecondary">
                  {ACCENT_LABELS[key]}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  title: {
    marginBottom: Spacing.one,
  },
  subtitle: {
    marginBottom: Spacing.four,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Spacing.three,
    paddingVertical: Spacing.four,
    marginBottom: Spacing.five,
  },
  previewText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  sectionTitle: {
    letterSpacing: 0.5,
    marginBottom: Spacing.two,
  },
  modeRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.five,
  },
  modeCard: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    borderWidth: 2,
  },
  accentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  swatchWrapper: {
    alignItems: 'center',
    gap: Spacing.one,
    width: 64,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
