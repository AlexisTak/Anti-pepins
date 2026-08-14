import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useClearHistoryMutation, useHistoryQuery } from '@/features/history/use-history';
import { HELP_URL, LEGAL_URL } from '@/domain/learn-links';
import { MaxContentWidth, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';

export function SettingsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const historyQuery = useHistoryQuery();
  const clearMutation = useClearHistoryMutation();
  const [purged, setPurged] = useState(false);

  const entryCount = historyQuery.data?.length ?? 0;

  function confirmPurge() {
    if (entryCount === 0) return;
    Alert.alert(
      'Tout effacer ?',
      "L'historique local sera définitivement supprimé de cet appareil.",
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Tout effacer',
          style: 'destructive',
          onPress: () => clearMutation.mutate(undefined, { onSuccess: () => setPurged(true) }),
        },
      ],
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="title" style={styles.title}>
          Réglages
        </ThemedText>

        <Section title="Personnalisation">
          <Pressable
            onPress={() => router.push('/appearance')}
            accessibilityRole="button"
            accessibilityLabel="Apparence"
            style={[styles.row, styles.navRow]}
          >
            <ThemedText>Apparence</ThemedText>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </Pressable>
        </Section>

        <Section title="Confidentialité">
          <ThemedText type="small" themeColor="textSecondary" style={styles.paragraph}>
            Anti-Pépins ne demande aucun compte. Un identifiant d’appareil aléatoire,
            stocké uniquement sur ce téléphone, limite les abus — il n’est jamais lié à
            votre identité. Votre historique de vérifications reste local et n’est
            jamais envoyé au serveur.
          </ThemedText>
        </Section>

        <Section title="Historique">
          <Pressable
            onPress={confirmPurge}
            disabled={entryCount === 0}
            accessibilityRole="button"
            accessibilityLabel="Effacer tout l'historique"
            style={styles.row}
          >
            <ThemedText themeColor={entryCount === 0 ? 'textSecondary' : undefined}>
              {purged ? 'Historique effacé' : `Effacer tout l'historique (${entryCount})`}
            </ThemedText>
          </Pressable>
        </Section>

        <Section title="À propos">
          <Pressable
            onPress={() => router.push({ pathname: '/learn', params: { url: LEGAL_URL } })}
            accessibilityRole="button"
            accessibilityLabel="Mentions légales"
            style={styles.row}
          >
            <ThemedText>Mentions légales</ThemedText>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: '/learn', params: { url: HELP_URL } })}
            accessibilityRole="button"
            accessibilityLabel="Aide et associations spécialisées"
            style={styles.row}
          >
            <ThemedText>Aide et associations spécialisées</ThemedText>
          </Pressable>
          <View style={styles.row}>
            <ThemedText type="small" themeColor="textSecondary">
              Version {Constants.expoConfig?.version ?? '—'}
            </ThemedText>
          </View>
        </Section>
      </SafeAreaView>
    </ThemedView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.sectionTitle}>
        {title.toUpperCase()}
      </ThemedText>
      {children}
    </View>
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
    gap: Spacing.five,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  title: {
    marginBottom: Spacing.two,
  },
  section: {
    gap: Spacing.one,
  },
  sectionTitle: {
    marginBottom: Spacing.one,
    letterSpacing: 0.5,
  },
  paragraph: {
    lineHeight: 20,
  },
  row: {
    minHeight: 44,
    justifyContent: 'center',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
