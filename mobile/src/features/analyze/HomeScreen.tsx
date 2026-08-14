import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LEARN_HUB_URL } from '@/domain/learn-links';
import { MaxContentWidth, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';

export function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [value, setValue] = useState('');

  const canAnalyze = value.trim().length > 0;

  function handleAnalyze() {
    if (!canAnalyze) return;
    router.push({ pathname: '/result', params: { value: value.trim() } });
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.push({ pathname: '/learn', params: { url: LEARN_HUB_URL } })}
            accessibilityRole="button"
            accessibilityLabel="Apprendre"
            style={styles.headerSpacer}
          >
            <Ionicons name="book-outline" size={26} color={theme.text} />
          </Pressable>
          <ThemedText type="title" style={styles.title}>
            Anti-Pépins
          </ThemedText>
          <View style={styles.headerRight}>
            <Pressable
              onPress={() => router.push('/history')}
              accessibilityRole="button"
              accessibilityLabel="Historique"
            >
              <Ionicons name="time-outline" size={26} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel="Réglages"
            >
              <Ionicons name="settings-outline" size={24} color={theme.text} />
            </Pressable>
          </View>
        </View>
        <ThemedText themeColor="textSecondary" style={styles.subtitle}>
          Collez un SMS, un e-mail ou un numéro suspect pour vérifier s’il s’agit d’une arnaque.
        </ThemedText>

        <TextInput
          value={value}
          onChangeText={setValue}
          placeholder="Collez le contenu suspect ici…"
          placeholderTextColor={theme.textSecondary}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
          accessibilityLabel="Contenu à analyser"
          style={[
            styles.input,
            { color: theme.text, backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
          ]}
        />

        <Pressable
          onPress={handleAnalyze}
          disabled={!canAnalyze}
          accessibilityRole="button"
          accessibilityLabel="Analyser"
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: canAnalyze ? theme.accent : theme.backgroundSelected, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <ThemedText style={[styles.buttonLabel, { color: canAnalyze ? '#FFFFFF' : theme.textSecondary }]}>
            Analyser
          </ThemedText>
        </Pressable>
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
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSpacer: {
    width: 26,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    width: 66,
    justifyContent: 'flex-end',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderRadius: Spacing.two,
    padding: Spacing.three,
    fontSize: 16,
  },
  button: {
    minHeight: 44,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: {
    fontWeight: '600',
  },
});
