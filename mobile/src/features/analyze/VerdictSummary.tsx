import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { ScamTypeLabels } from '@/domain/scam-type-labels';
import type { RiskLevel, ScamType } from '@/domain/types';
import { RiskColors, RiskIcons, RiskLabels, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

export interface VerdictSummaryData {
  readonly score: number;
  readonly risk: RiskLevel;
  readonly scamTypes: readonly ScamType[];
  readonly recommendation: string;
}

/** Bandeau de risque + chips + recommandation — partagé entre l'écran Résultat (live) et
 * le détail d'un historique (rejoué depuis SQLite). Jamais la couleur seule pour un risque
 * (accessibilité, plan_mobile.md section 6). */
export function VerdictSummary({ score, risk, scamTypes, recommendation }: VerdictSummaryData) {
  return (
    <>
      <View style={[styles.banner, { backgroundColor: RiskColors[risk] }]}>
        <Ionicons name={RiskIcons[risk]} size={32} color="#FFFFFF" />
        <View style={styles.bannerText}>
          <ThemedText style={styles.bannerLabel}>{RiskLabels[risk]}</ThemedText>
          <ThemedText style={styles.bannerScore}>Score : {score} / 100</ThemedText>
        </View>
      </View>

      {scamTypes.length > 0 && (
        <View style={styles.chipRow}>
          {scamTypes.map((type) => (
            <View key={type} style={styles.chip}>
              <ThemedText type="small">{ScamTypeLabels[type]}</ThemedText>
            </View>
          ))}
        </View>
      )}

      <ThemedText style={styles.recommendation}>{recommendation}</ThemedText>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: Spacing.three,
    padding: Spacing.four,
  },
  bannerText: {
    flex: 1,
  },
  bannerLabel: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 18,
  },
  bannerScore: {
    color: '#FFFFFF',
    opacity: 0.9,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.four,
    backgroundColor: 'rgba(128,128,128,0.15)',
  },
  recommendation: {
    fontSize: 16,
  },
});
