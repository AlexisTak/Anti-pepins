import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useCallScreening, BlockedCall } from '../hooks/useCallScreening';
import { colors, spacing } from '../theme';

export function CallProtectionScreen() {
  const {
    hasRole,
    settings,
    loading,
    error,
    requestRole,
    updateSettings,
    getBlockedCalls,
    clearBlockedCalls,
    addToWhitelist,
    getWhitelist,
    removeFromWhitelist,
  } = useCallScreening();

  const [blockedCalls, setBlockedCalls] = useState<BlockedCall[]>([]);
  const [whitelist, setWhitelist] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [calls, wl] = await Promise.all([getBlockedCalls(), getWhitelist()]);
    setBlockedCalls(calls);
    setWhitelist(wl);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRequestRole = async () => {
    setBusy(true);
    try {
      await requestRole();
    } catch (err) {
      Alert.alert(
        'Rôle non disponible',
        "Votre appareil ne supporte pas le blocage d'appels ou une autre app utilise déjà cette fonctionnalité."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMain = async (enabled: boolean) => {
    setBusy(true);
    try {
      if (!hasRole && enabled) {
        await handleRequestRole();
        return;
      }
      await updateSettings({ enabled });
    } catch (err) {
      Alert.alert('Erreur', "Impossible de modifier le paramètre");
    } finally {
      setBusy(false);
    }
  };

  const handleUnblock = async (number: string) => {
    setBusy(true);
    try {
      await addToWhitelist(number);
      setBlockedCalls((prev) => prev.filter((c) => c.number !== number));
      setWhitelist((prev) => [...prev, number]);
    } catch (err) {
      Alert.alert('Erreur', "Impossible de débloquer le numéro");
    } finally {
      setBusy(false);
    }
  };

  const handleClearLog = () => {
    Alert.alert(
      'Effacer le journal',
      "Voulez-vous vraiment effacer l'historique des appels bloqués ?",
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Effacer',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await clearBlockedCalls();
              setBlockedCalls([]);
            } catch (err) {
              Alert.alert('Erreur', "Impossible d'effacer le journal");
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const handleReblock = async (number: string) => {
    setBusy(true);
    try {
      await removeFromWhitelist(number);
      setWhitelist((prev) => prev.filter((n) => n !== number));
    } catch (err) {
      Alert.alert('Erreur', "Impossible de rebloquer le numéro");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Chargement...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Protection appels</Text>

      <View style={styles.card}>
        <View style={styles.switchRow}>
          <View style={styles.switchTexts}>
            <Text style={styles.switchLabel}>Activer le blocage</Text>
            <Text style={styles.hint}>
              {!hasRole
                ? 'Nécessite la permission "Gestion des appels"'
                : 'Les appels correspondants seront rejetés silencieusement'}
            </Text>
          </View>
          <Switch
            value={settings.enabled && hasRole}
            onValueChange={handleToggleMain}
            disabled={busy}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Règles de blocage</Text>

        <View style={styles.switchRow}>
          <View style={styles.switchTexts}>
            <Text style={styles.ruleLabel}>Démarchage commercial (ARCEP)</Text>
            <Text style={styles.hint}>
              Bloque les préfixes réservés : 0162, 0163, 0270, 0271, 0377, 0378,
              0424, 0425, 0568, 0569, 0948, 0949
            </Text>
          </View>
          <Switch
            value={settings.blockArcep}
            onValueChange={(v) => updateSettings({ blockArcep: v })}
            disabled={!settings.enabled || busy}
            trackColor={{ true: colors.primary }}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchTexts}>
            <Text style={styles.ruleLabel}>Numéros signalés</Text>
            <Text style={styles.hint}>
              Bloque les numéros confirmés par la communauté Anti-Pépins
            </Text>
          </View>
          <Switch
            value={settings.blockBlacklist}
            onValueChange={(v) => updateSettings({ blockBlacklist: v })}
            disabled={!settings.enabled || busy}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>Appels bloqués</Text>
          {blockedCalls.length > 0 && (
            <Pressable onPress={handleClearLog}>
              <Text style={styles.clearLink}>Effacer</Text>
            </Pressable>
          )}
        </View>

        {blockedCalls.length === 0 ? (
          <Text style={styles.emptyText}>Aucun appel bloqué pour le moment</Text>
        ) : (
          <FlatList
            data={blockedCalls}
            keyExtractor={(item) => `${item.number}-${item.timestamp}`}
            renderItem={({ item }) => (
              <View style={styles.callRow}>
                <View style={styles.callInfo}>
                  <Text style={styles.callNumber}>{item.number}</Text>
                  <Text style={styles.callMeta}>
                    {new Date(item.timestamp).toLocaleString('fr-FR')} •{' '}
                    {item.reason === 'arcep_prefix' ? 'Démarchage' : 'Signalé'}
                  </Text>
                </View>
                <Pressable
                  style={styles.unblockButton}
                  onPress={() => handleUnblock(item.number)}
                >
                  <Text style={styles.unblockText}>Débloquer</Text>
                </Pressable>
              </View>
            )}
          />
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Numéros débloqués</Text>
        {whitelist.length === 0 ? (
          <Text style={styles.emptyText}>Aucun numéro débloqué</Text>
        ) : (
          <FlatList
            data={whitelist}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <View style={styles.callRow}>
                <Text style={styles.callNumber}>{item}</Text>
                <Pressable
                  style={styles.unblockButton}
                  onPress={() => handleReblock(item)}
                >
                  <Text style={styles.unblockText}>Rebloquer</Text>
                </Pressable>
              </View>
            )}
          />
        )}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Comment ça marche ?</Text>
        <Text style={styles.infoText}>
          • Les appels correspondant aux règles sont rejetés avant la sonnerie.
          {'\n'}
          • Aucun appel n'est passé — tout le traitement est local.
          {'\n'}
          • Les numéros débloqués sont ajoutés à la liste blanche.
          {'\n'}
          • Ne bloque pas les appels VoIP (WhatsApp, Messenger, etc.).
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    padding: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  switchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  switchTexts: {
    flex: 1,
    gap: spacing.xs,
  },
  switchLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  ruleLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  hint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  clearLink: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
    fontStyle: 'italic',
  },
  callRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  callInfo: {
    flex: 1,
  },
  callNumber: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  callMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  unblockButton: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  unblockText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  infoTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  infoText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    color: colors.risk.critical,
    fontSize: 14,
  },
});
