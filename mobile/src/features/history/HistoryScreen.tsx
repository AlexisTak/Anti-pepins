import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { HistoryEntry } from '@/db/types';
import { MaxContentWidth, RiskColors, RiskLabels, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';
import { useClearHistoryMutation, useDeleteHistoryEntryMutation, useHistoryQuery } from './use-history';

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HistoryScreen() {
  const router = useRouter();
  const theme = useTheme();
  const historyQuery = useHistoryQuery();
  const deleteMutation = useDeleteHistoryEntryMutation();
  const clearMutation = useClearHistoryMutation();
  const [search, setSearch] = useState('');

  const entries = historyQuery.data;
  const entryCount = entries?.length ?? 0;
  const filtered = useMemo(() => {
    if (!entries) return [];
    const query = search.trim().toLowerCase();
    if (!query) return entries;
    return entries.filter((entry) => entry.inputValue.toLowerCase().includes(query));
  }, [entries, search]);

  function confirmClearAll() {
    if (entryCount === 0) return;
    Alert.alert(
      'Tout effacer ?',
      "L'historique local sera définitivement supprimé de cet appareil.",
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Tout effacer', style: 'destructive', onPress: () => clearMutation.mutate() },
      ],
    );
  }

  function confirmDelete(entry: HistoryEntry) {
    Alert.alert('Supprimer cette entrée ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => deleteMutation.mutate(entry.id) },
    ]);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Historique
          </ThemedText>
          <Pressable
            onPress={confirmClearAll}
            disabled={entryCount === 0}
            accessibilityRole="button"
            accessibilityLabel="Tout effacer"
          >
            <ThemedText themeColor={entryCount === 0 ? 'textSecondary' : undefined} style={styles.clearAll}>
              Tout effacer
            </ThemedText>
          </Pressable>
        </View>

        {entryCount > 0 && (
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Rechercher…"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Rechercher dans l'historique"
            style={[styles.search, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />
        )}

        {entryCount === 0 && !historyQuery.isPending && (
          <ThemedText themeColor="textSecondary" style={styles.empty}>
            Aucune analyse pour l’instant. Les vérifications que vous faites apparaîtront ici.
          </ThemedText>
        )}

        <FlatList
          data={filtered}
          keyExtractor={(entry) => entry.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/history/[id]', params: { id: item.id } })}
              accessibilityRole="button"
              accessibilityLabel={`Voir le détail, ${RiskLabels[item.risk]}`}
              style={[styles.row, { backgroundColor: theme.backgroundElement }]}
            >
              <View style={[styles.riskDot, { backgroundColor: RiskColors[item.risk] }]} />
              <View style={styles.rowText}>
                <ThemedText numberOfLines={1} style={styles.rowValue}>
                  {item.inputValue}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {RiskLabels[item.risk]} · {formatDate(item.createdAt)}
                </ThemedText>
              </View>
              <Pressable
                onPress={() => confirmDelete(item)}
                accessibilityRole="button"
                accessibilityLabel="Supprimer"
                hitSlop={8}
              >
                <Ionicons name="trash-outline" size={20} color={theme.textSecondary} />
              </Pressable>
            </Pressable>
          )}
        />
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
  title: {
    fontSize: 28,
  },
  clearAll: {
    fontSize: 14,
    fontWeight: '600',
  },
  search: {
    minHeight: 44,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  empty: {
    textAlign: 'center',
    marginTop: Spacing.six,
  },
  list: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.two,
  },
  riskDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowValue: {
    fontSize: 15,
  },
});
