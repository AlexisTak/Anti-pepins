import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
import { useAnalyzeMutation } from '@/api/use-analyze';
import { ANALYZE_WEB_URL, ficheUrlForScamType } from '@/domain/learn-links';
import { MaxContentWidth, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';
import { openSms33700 } from './sms-transfer';
import { usePendingAnalysisValue } from './pending-analysis';
import { VerdictSummary } from './VerdictSummary';

export function ResultScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const analysisId = typeof id === 'string' ? id : undefined;
  const value = usePendingAnalysisValue(analysisId);
  const router = useRouter();
  const theme = useTheme();
  const mutation = useAnalyzeMutation();
  const [webOpenFailed, setWebOpenFailed] = useState(false);
  const offerWeb = mutation.error instanceof ApiError && mutation.error.kind === 'unavailable';
  const startedId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!analysisId || !value || startedId.current === analysisId) return;
    startedId.current = analysisId;
    mutation.mutate(value);
    // Use the transient id and value, not the new mutation object each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisId, value]);

  if (!value) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ThemedText style={styles.centered}>Aucune analyse en cours.</ThemedText>
          <Pressable
            onPress={() => router.replace('/')}
            accessibilityRole="button"
            style={styles.retryButton}
          >
            <ThemedText style={styles.retryLabel}>Retour à l’accueil</ThemedText>
          </Pressable>
        </SafeAreaView>
      </ThemedView>
    );
  }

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
            {offerWeb && (
              <>
                <Pressable
                  onPress={() => {
                    setWebOpenFailed(false);
                    Linking.openURL(ANALYZE_WEB_URL).catch(() => setWebOpenFailed(true));
                  }}
                  accessibilityRole="button"
                  style={styles.retryButton}
                >
                  <ThemedText style={styles.retryLabel}>Vérifier sur le site</ThemedText>
                </Pressable>
                <ThemedText type="small" themeColor="textSecondary">
                  Vous pouvez copier votre saisie ci-dessous et la coller sur le site. Elle ne s’y ouvre pas automatiquement.
                </ThemedText>
                <ThemedText selectable type="small" themeColor="textSecondary">{value}</ThemedText>
                {webOpenFailed && (
                  <ThemedText type="small" accessibilityLiveRegion="polite">Impossible d’ouvrir le navigateur.</ThemedText>
                )}
              </>
            )}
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
                  router.push('/report')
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
