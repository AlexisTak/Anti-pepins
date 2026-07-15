/**
 * Historique local des analyses — stocké uniquement sur l'appareil
 * (AsyncStorage), jamais synchronisé vers le serveur.
 */

import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { clearLocalHistory, getLocalHistory } from '../storage';
import { colors, riskLabels, spacing } from '../theme';
import type { LocalHistoryEntry } from '../types';

const TYPE_LABELS: Record<string, string> = {
  url:     'Lien',
  email:   'E-mail',
  phone:   'Téléphone',
  message: 'Message',
  text:    'Texte',
};

interface HistoryScreenProps {
  /** L'écran est re-rendu quand l'onglet devient actif (clé de rafraîchissement). */
  refreshKey: number;
}

export function HistoryScreen({ refreshKey }: HistoryScreenProps) {
  const [entries, setEntries] = useState<LocalHistoryEntry[]>([]);
  const [loadedKey, setLoadedKey] = useState(-1);

  const load = useCallback(async () => {
    setEntries(await getLocalHistory());
  }, []);

  // Recharge quand l'onglet redevient actif (refreshKey change à chaque visite).
  if (loadedKey !== refreshKey) {
    setLoadedKey(refreshKey);
    void load();
  }

  const handleClear = async () => {
    await clearLocalHistory();
    setEntries([]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Historique local</Text>
        {entries.length > 0 && (
          <Pressable onPress={handleClear}>
            <Text style={styles.clearText}>Tout effacer</Text>
          </Pressable>
        )}
      </View>
      <Text style={styles.subtitle}>
        Conservé uniquement sur cet appareil.
      </Text>

      {entries.length === 0 ? (
        <Text style={styles.emptyText}>Aucune analyse pour le moment.</Text>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.analysisId}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const riskColor = colors.risk[item.risk] ?? colors.risk.suspicious;
            return (
              <View style={styles.row}>
                <View style={[styles.riskDot, { backgroundColor: riskColor }]} />
                <View style={styles.rowBody}>
                  <Text style={styles.rowPreview} numberOfLines={1}>
                    {item.preview}
                  </Text>
                  <Text style={styles.rowMeta}>
                    {TYPE_LABELS[item.inputType] ?? item.inputType} ·{' '}
                    {riskLabels[item.risk] ?? item.risk} · {item.score}/100
                    {item.reported ? ' · Signalé' : ''}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex:    1,
    gap:     spacing.sm,
    padding: spacing.md,
  },
  header: {
    alignItems:     'center',
    flexDirection:  'row',
    justifyContent: 'space-between',
  },
  title: {
    color:      colors.text,
    fontSize:   22,
    fontWeight: '800',
  },
  clearText: {
    color:    colors.primary,
    fontSize: 14,
  },
  subtitle: {
    color:    colors.textMuted,
    fontSize: 13,
  },
  emptyText: {
    color:     colors.textMuted,
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  list: {
    gap:           spacing.sm,
    paddingBottom: spacing.lg,
  },
  row: {
    alignItems:      'center',
    backgroundColor: colors.surface,
    borderRadius:    12,
    flexDirection:   'row',
    gap:             spacing.sm,
    padding:         spacing.md,
  },
  riskDot: {
    borderRadius: 999,
    height:       12,
    width:        12,
  },
  rowBody: {
    flex: 1,
    gap:  2,
  },
  rowPreview: {
    color:    colors.text,
    fontSize: 14,
  },
  rowMeta: {
    color:    colors.textMuted,
    fontSize: 12,
  },
});
