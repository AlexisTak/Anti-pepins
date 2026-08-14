import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAnalyzeMutation } from '@/api/use-analyze';
import { insertHistoryEntry } from '@/db/history-repository';
import { ficheUrlForScamType } from '@/domain/learn-links';
import { mapToReportScamType } from '@/domain/map-scam-type';
import { MaxContentWidth, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';
import { openSms33700 } from './sms-transfer';
import { VerdictSummary } from './VerdictSummary';

export function ResultScreen() {
  const { value } = useLocalSearchParams<{ value: string }>();
  const router = useRouter();
  const theme = useTheme();
  const mutation = useAnalyzeMutation();
  const db = useSQLiteContext();
  const hasStarted = useRef(false);
  const hasSaved = useRef(false);

  useEffect(() => {
    if (hasStarted.current || !value) return;
    hasStarted.current = true;
    mutation.mutate(value);
    // useAnalyzeMutation() returns a new object each render; only `value` should
    // re-trigger this effect, and hasStarted guards against StrictMode double-invoke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    if (!mutation.isSuccess || hasSaved.current) return;
    hasSaved.current = true;
    insertHistoryEntry(db, mutation.data).catch(() => {
      /* l'historique est un confort, pas une garantie — le verdict reste affiché même si la sauvegarde échoue */
    });
  }, [mutation.isSuccess, mutation.data, db]);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {mutation.isPending && (
          <ThemedText style={styles.centered}>Analyse en cours…</ThemedText>
        )}

        {mutation.isError && (
          <View style={styles.centeredBlock}>
            <ThemedText style={styles.centered}>{mutation.error.message}</ThemedText>
            <Pressable
              onPress={() => value && mutation.mutate(value)}
              accessibilityRole="button"
              accessibilityLabel="Réessayer"
              style={styles.retryButton}
            >
              <ThemedText style={styles.retryLabel}>Réessayer</ThemedText>
            </Pressable>
          </View>
        )}

        {mutation.isSuccess && (
          <>
            <VerdictSummary
              score={mutation.data.score}
              risk={mutation.data.risk}
              scamTypes={mutation.data.scamTypes}
              recommendation={mutation.data.recommendation}
            />

            {mutation.data.actions.length > 0 && (
              <View style={styles.actionsList}>
                {mutation.data.actions.map((action, index) => (
                  <ThemedText key={index} type="small" themeColor="textSecondary" style={styles.actionItem}>
                    • {action}
                  </ThemedText>
                ))}
              </View>
            )}

            {mutation.data.scamTypes.length > 0 && (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/learn',
                    params: { url: ficheUrlForScamType(mutation.data.scamTypes[0]) },
                  })
                }
                accessibilityRole="button"
                accessibilityLabel="En savoir plus sur ce type d’arnaque"
              >
                <ThemedText type="linkPrimary" style={styles.learnMoreLink}>
                  En savoir plus sur ce type d’arnaque →
                </ThemedText>
              </Pressable>
            )}

            <View style={styles.actionsRow}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/report',
                    params: { description: value ?? '', scamType: mapToReportScamType(mutation.data.scamTypes) },
                  })
                }
                accessibilityRole="button"
                accessibilityLabel="Signaler"
                style={[styles.transferButton, styles.reportButton, { backgroundColor: theme.accent }]}
              >
                <ThemedText style={styles.transferLabel}>Signaler</ThemedText>
              </Pressable>

              <Pressable
                onPress={() => openSms33700(value ?? '')}
                accessibilityRole="button"
                accessibilityLabel="Transférer au 33700"
                style={[styles.transferButton, styles.reportButton, { backgroundColor: theme.accent }]}
              >
                <ThemedText style={styles.transferLabel}>Transférer au 33700</ThemedText>
              </Pressable>
            </View>
          </>
        )}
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
  centered: {
    textAlign: 'center',
    marginTop: Spacing.six,
  },
  centeredBlock: {
    alignItems: 'center',
    gap: Spacing.three,
  },
  actionsList: {
    gap: Spacing.one,
  },
  actionItem: {
    lineHeight: 20,
  },
  learnMoreLink: {
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 44,
    paddingHorizontal: Spacing.four,
    justifyContent: 'center',
    borderRadius: Spacing.two,
    backgroundColor: 'rgba(128,128,128,0.15)',
  },
  retryLabel: {
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: 'auto',
    marginBottom: Spacing.four,
  },
  reportButton: {
    flex: 1,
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
});
