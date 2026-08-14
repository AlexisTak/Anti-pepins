import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { openSms33700 } from '@/features/analyze/sms-transfer';
import { VerdictSummary } from '@/features/analyze/VerdictSummary';
import { mapToReportScamType } from '@/domain/map-scam-type';
import type { HistoryEntry } from '@/db/types';
import { MaxContentWidth, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';
import { useDeleteHistoryEntryMutation, useHistoryEntryQuery } from './use-history';

export function HistoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const entryQuery = useHistoryEntryQuery(id);
  const deleteMutation = useDeleteHistoryEntryMutation();

  function confirmDelete() {
    if (!id) return;
    Alert.alert('Supprimer cette entrée ?', undefined, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(id, { onSuccess: () => router.back() }),
      },
    ]);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {entryQuery.isPending && <ThemedText style={styles.centered}>Chargement…</ThemedText>}

        {entryQuery.isSuccess && !entryQuery.data && (
          <ThemedText style={styles.centered}>Cette entrée n’existe plus.</ThemedText>
        )}

        {entryQuery.data && <EntryDetails entry={entryQuery.data} onDelete={confirmDelete} />}
      </SafeAreaView>
    </ThemedView>
  );
}

function EntryDetails({ entry, onDelete }: { entry: HistoryEntry; onDelete: () => void }) {
  const router = useRouter();
  const theme = useTheme();

  return (
    <>
      <ThemedText style={styles.inputValue}>{entry.inputValue}</ThemedText>

      <VerdictSummary
        score={entry.score}
        risk={entry.risk}
        scamTypes={entry.scamTypes}
        recommendation={entry.recommendation}
      />

      <View style={styles.actions}>
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/report',
              params: { description: entry.inputValue, scamType: mapToReportScamType(entry.scamTypes) },
            })
          }
          accessibilityRole="button"
          accessibilityLabel="Signaler"
          style={[styles.transferButton, { backgroundColor: theme.accent }]}
        >
          <ThemedText style={styles.transferLabel}>Signaler</ThemedText>
        </Pressable>

        <Pressable
          onPress={() => openSms33700(entry.inputValue)}
          accessibilityRole="button"
          accessibilityLabel="Transférer au 33700"
          style={[styles.transferButton, { backgroundColor: theme.accent }]}
        >
          <ThemedText style={styles.transferLabel}>Transférer au 33700</ThemedText>
        </Pressable>

        <Pressable
          onPress={onDelete}
          accessibilityRole="button"
          accessibilityLabel="Supprimer cette entrée"
          style={styles.deleteButton}
        >
          <ThemedText style={styles.deleteLabel}>Supprimer</ThemedText>
        </Pressable>
      </View>
    </>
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
  centered: {
    textAlign: 'center',
    marginTop: Spacing.six,
  },
  inputValue: {
    fontSize: 16,
  },
  actions: {
    gap: Spacing.two,
    marginTop: 'auto',
    marginBottom: Spacing.four,
  },
  transferButton: {
    minHeight: 44,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transferLabel: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  deleteButton: {
    minHeight: 44,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(194,39,61,0.12)',
  },
  deleteLabel: {
    color: '#C2273D',
    fontWeight: '600',
  },
});
