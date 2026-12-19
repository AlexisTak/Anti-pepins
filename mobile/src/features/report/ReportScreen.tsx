import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaxContentWidth, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';

const HELP_URL = 'https://www.cybermalveillance.gouv.fr/17cyber';
const SMS_URL = 'https://www.33700.fr/';

export function ReportScreen() {
  const theme = useTheme();
  const [unavailable, setUnavailable] = useState(false);

  async function open(url: string) {
    setUnavailable(false);
    try {
      await Linking.openURL(url);
    } catch {
      setUnavailable(true);
    }
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title">Signaler une arnaque</ThemedText>
          <ThemedText themeColor="textSecondary">
            Anti-Pépins ne recueille plus les signalements. Les liens ci-dessous ouvrent des services externes, sans envoyer le contenu de votre analyse.
          </ThemedText>
          <Pressable accessibilityRole="link" onPress={() => void open(HELP_URL)}
            style={[styles.link, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="linkPrimary">Obtenir de l’aide avec 17Cyber</ThemedText>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => void open(SMS_URL)}
            style={[styles.link, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="linkPrimary">Signaler un SMS ou un appel au 33700</ThemedText>
          </Pressable>
          {unavailable && <ThemedText accessibilityRole="alert">Impossible d’ouvrir ce lien.</ThemedText>}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, maxWidth: MaxContentWidth, alignSelf: 'center', width: '100%' },
  content: { padding: Spacing.three, gap: Spacing.three },
  link: { padding: Spacing.three, borderRadius: 12 },
});
