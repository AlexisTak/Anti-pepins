/**
 * Réglages : URL du backend (utile en dev — pointer vers la machine locale)
 * et informations sur l'app.
 */

import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import {
  DEFAULT_API_URL,
  getApiUrl,
  getPushEnabled,
  setApiUrl,
  setPushEnabled,
} from '../storage';
import { disablePushNotifications, enablePushNotifications } from '../push';
import { colors, spacing } from '../theme';

export function SettingsScreen() {
  const [url, setUrl] = useState('');
  const [saved, setSaved] = useState(false);
  const [pushEnabled, setPushEnabledState] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);

  useEffect(() => {
    void getApiUrl().then(setUrl);
    void getPushEnabled().then(setPushEnabledState);
  }, []);

  const handleSave = async () => {
    await setApiUrl(url);
    setUrl(await getApiUrl());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTogglePush = async (enabled: boolean) => {
    if (pushBusy) return;
    setPushBusy(true);
    setPushError(null);
    try {
      if (enabled) {
        await enablePushNotifications();
      } else {
        await disablePushNotifications();
      }
      await setPushEnabled(enabled);
      setPushEnabledState(enabled);
    } catch (err) {
      setPushError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Réglages</Text>

      <Text style={styles.label}>URL de l’API</Text>
      <TextInput
        style={styles.input}
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder={DEFAULT_API_URL}
        placeholderTextColor={colors.textMuted}
      />
      <Text style={styles.hint}>
        En développement, utilisez l’adresse locale de votre machine, par exemple
        http://192.168.1.10:3000
      </Text>

      <Pressable
        style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
        onPress={handleSave}
      >
        <Text style={styles.saveButtonText}>{saved ? '✓ Enregistré' : 'Enregistrer'}</Text>
      </Pressable>

      <View style={styles.switchRow}>
        <View style={styles.switchTexts}>
          <Text style={styles.label}>Alertes arnaques</Text>
          <Text style={styles.hint}>
            Recevoir une notification lors des vagues d’arnaques en cours.
            Activation volontaire, désactivable à tout moment.
          </Text>
        </View>
        <Switch
          value={pushEnabled}
          onValueChange={handleTogglePush}
          disabled={pushBusy}
          trackColor={{ true: colors.primary }}
        />
      </View>
      {pushError !== null && <Text style={styles.errorText}>{pushError}</Text>}

      <Text style={styles.about}>
        Anti-Pépins vous aide à détecter les arnaques : liens de phishing, SMS
        frauduleux, faux numéros. La plateforme ne traite pas les dossiers
        individuels — en cas de préjudice, rapprochez-vous des associations
        spécialisées et déposez plainte.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap:     spacing.sm,
    padding: spacing.md,
  },
  title: {
    color:        colors.text,
    fontSize:     22,
    fontWeight:   '800',
    marginBottom: spacing.sm,
  },
  label: {
    color:      colors.textMuted,
    fontSize:   13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor:     colors.border,
    borderRadius:    12,
    borderWidth:     1,
    color:           colors.text,
    fontSize:        15,
    padding:         spacing.md,
  },
  hint: {
    color:    colors.textMuted,
    fontSize: 12,
  },
  saveButton: {
    alignItems:      'center',
    backgroundColor: colors.primary,
    borderRadius:    12,
    marginTop:       spacing.sm,
    paddingVertical: spacing.md,
  },
  saveButtonText: {
    color:      colors.white,
    fontSize:   15,
    fontWeight: '700',
  },
  switchRow: {
    alignItems:     'center',
    flexDirection:  'row',
    gap:            spacing.md,
    justifyContent: 'space-between',
    marginTop:      spacing.lg,
  },
  switchTexts: {
    flex: 1,
    gap:  spacing.xs,
  },
  errorText: {
    color:    colors.risk.critical,
    fontSize: 13,
  },
  about: {
    color:      colors.textMuted,
    fontSize:   13,
    lineHeight: 19,
    marginTop:  spacing.lg,
  },
  pressed: {
    opacity: 0.8,
  },
});
