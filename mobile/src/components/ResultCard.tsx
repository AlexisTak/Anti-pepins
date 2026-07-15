/**
 * Carte de résultat d'analyse : verdict coloré par niveau de risque,
 * recommandation, actions conseillées, signaux détectés et bouton
 * de signalement communautaire.
 */

import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, riskLabels, spacing } from '../theme';
import type { AnalysisResult } from '../types';

interface ResultCardProps {
  result: AnalysisResult;
  reported: boolean;
  onReport: () => Promise<void>;
}

export function ResultCard({ result, reported, onReport }: ResultCardProps) {
  const [reporting, setReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const riskColor = colors.risk[result.risk] ?? colors.risk.suspicious;

  const handleReport = async () => {
    setReporting(true);
    setReportError(null);
    try {
      await onReport();
    } catch (error) {
      setReportError(error instanceof Error ? error.message : 'Échec du signalement.');
    } finally {
      setReporting(false);
    }
  };

  return (
    <View style={[styles.card, { borderColor: riskColor }]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: riskColor }]}>
          <Text style={styles.badgeText}>{riskLabels[result.risk] ?? result.risk}</Text>
        </View>
        <Text style={styles.score}>{result.score}/100</Text>
      </View>

      <Text style={styles.recommendation}>{result.recommendation}</Text>

      {result.actions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Que faire ?</Text>
          {result.actions.map((action, index) => (
            <Text key={index} style={styles.listItem}>
              {'•'} {action}
            </Text>
          ))}
        </View>
      )}

      {result.triggers.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Signaux détectés</Text>
          {result.triggers.map((trigger, index) => (
            <Text key={index} style={styles.listItem}>
              {'•'} {trigger}
            </Text>
          ))}
        </View>
      )}

      {result.risk !== 'safe' && (
        <View style={styles.section}>
          {reported ? (
            <Text style={styles.reportedText}>✓ Signalé — merci de protéger la communauté</Text>
          ) : (
            <Pressable
              style={({ pressed }) => [styles.reportButton, pressed && styles.pressed]}
              onPress={handleReport}
              disabled={reporting}
            >
              {reporting ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.reportButtonText}>Signaler cette arnaque</Text>
              )}
            </Pressable>
          )}
          {reportError !== null && <Text style={styles.errorText}>{reportError}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius:    16,
    borderWidth:     1,
    padding:         spacing.md,
    gap:             spacing.sm,
  },
  header: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
  },
  badge: {
    borderRadius:      999,
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.xs,
  },
  badgeText: {
    color:      colors.white,
    fontWeight: '700',
  },
  score: {
    color:      colors.textMuted,
    fontSize:   16,
    fontWeight: '600',
  },
  recommendation: {
    color:      colors.text,
    fontSize:   15,
    lineHeight: 22,
  },
  section: {
    gap:       spacing.xs,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    color:      colors.textMuted,
    fontSize:   13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listItem: {
    color:      colors.text,
    fontSize:   14,
    lineHeight: 20,
  },
  reportButton: {
    alignItems:      'center',
    backgroundColor: colors.risk.dangerous,
    borderRadius:    12,
    paddingVertical: spacing.sm + 4,
  },
  reportButtonText: {
    color:      colors.white,
    fontSize:   15,
    fontWeight: '700',
  },
  reportedText: {
    color:      colors.risk.safe,
    fontWeight: '600',
  },
  errorText: {
    color: colors.risk.critical,
  },
  pressed: {
    opacity: 0.8,
  },
});
