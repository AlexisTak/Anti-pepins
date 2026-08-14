import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useReportMutation } from '@/api/use-report';
import { ReportScamTypeLabels, type ReportScamType } from '@/domain/report-types';
import { MaxContentWidth, Spacing } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';

const SCAM_TYPE_ORDER: ReportScamType[] = [
  'phishing',
  'sms-livraison',
  'romance',
  'investment',
  'tech-support',
  'fake-shop',
  'lottery',
  'fake-job',
  'identity',
  'harassment',
  'other',
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ReportScreen() {
  const router = useRouter();
  const theme = useTheme();
  const params = useLocalSearchParams<{ description?: string; scamType?: string }>();
  const mutation = useReportMutation();

  const [scamType, setScamType] = useState<ReportScamType>(
    (params.scamType as ReportScamType | undefined) ?? 'other',
  );
  const [incidentDate, setIncidentDate] = useState(todayIso());
  const [description, setDescription] = useState(params.description ?? '');
  const [amount, setAmount] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [consent, setConsent] = useState(false);

  const canSubmit = consent && description.trim().length >= 20 && incidentDate.trim().length > 0;

  function handleSubmit() {
    if (!canSubmit) return;
    mutation.mutate({
      scamType,
      incidentDate: incidentDate.trim(),
      description: description.trim(),
      amount: amount.trim() ? Number(amount.trim()) : undefined,
      contactEmail: contactEmail.trim() || undefined,
    });
  }

  if (mutation.isSuccess) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={[styles.safeArea, styles.centered]}>
          <Ionicons name="checkmark-circle" size={48} color={theme.accent} />
          <ThemedText style={styles.confirmationTitle}>Signalement envoyé</ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.confirmationText}>
            Merci, votre signalement aide à protéger d’autres personnes.
          </ThemedText>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            style={[styles.submitButton, { backgroundColor: theme.accent }]}
          >
            <ThemedText style={styles.submitLabel}>Retour</ThemedText>
          </Pressable>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <ThemedText type="title" style={styles.title}>
            Signaler
          </ThemedText>

          <ThemedText type="small" themeColor="textSecondary">
            Type d’arnaque
          </ThemedText>
          <View style={styles.chipRow}>
            {SCAM_TYPE_ORDER.map((type) => {
              const selected = type === scamType;
              return (
                <Pressable
                  key={type}
                  onPress={() => setScamType(type)}
                  accessibilityRole="button"
                  accessibilityLabel={ReportScamTypeLabels[type]}
                  style={[
                    styles.chip,
                    { backgroundColor: selected ? theme.accent : theme.backgroundElement },
                  ]}
                >
                  <ThemedText type="small" style={selected ? styles.chipLabelSelected : undefined}>
                    {ReportScamTypeLabels[type]}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          <ThemedText type="small" themeColor="textSecondary">
            Date de l’incident
          </ThemedText>
          <TextInput
            value={incidentDate}
            onChangeText={setIncidentDate}
            placeholder="AAAA-MM-JJ"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Date de l’incident"
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />

          <ThemedText type="small" themeColor="textSecondary">
            Description (minimum 20 caractères)
          </ThemedText>
          <TextInput
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            placeholder="Décrivez ce qui s’est passé…"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Description"
            style={[styles.input, styles.multiline, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />

          <ThemedText type="small" themeColor="textSecondary">
            Montant perdu en euros (optionnel)
          </ThemedText>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Montant perdu"
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />

          <ThemedText type="small" themeColor="textSecondary">
            Votre e-mail, si vous souhaitez être recontacté (optionnel)
          </ThemedText>
          <TextInput
            value={contactEmail}
            onChangeText={setContactEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="vous@exemple.fr"
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="E-mail de contact"
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />

          <Pressable
            onPress={() => setConsent((value) => !value)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consent }}
            accessibilityLabel="J’accepte que ces informations soient transmises pour analyse"
            style={styles.consentRow}
          >
            <Ionicons
              name={consent ? 'checkbox' : 'square-outline'}
              size={22}
              color={consent ? theme.accent : theme.textSecondary}
            />
            <ThemedText type="small" style={styles.consentText}>
              J’accepte que ces informations soient transmises pour aider à identifier et bloquer
              cette arnaque.
            </ThemedText>
          </Pressable>

          {mutation.isError && (
            <ThemedText style={styles.errorText}>{mutation.error.message}</ThemedText>
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={!canSubmit || mutation.isPending}
            accessibilityRole="button"
            accessibilityLabel="Envoyer le signalement"
            style={[
              styles.submitButton,
              { backgroundColor: theme.accent, opacity: canSubmit && !mutation.isPending ? 1 : 0.5 },
            ]}
          >
            <ThemedText style={styles.submitLabel}>
              {mutation.isPending ? 'Envoi…' : 'Envoyer le signalement'}
            </ThemedText>
          </Pressable>
        </ScrollView>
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
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  form: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    paddingBottom: Spacing.six,
    gap: Spacing.one,
  },
  title: {
    marginBottom: Spacing.two,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.four,
  },
  chipLabelSelected: {
    color: '#FFFFFF',
  },
  input: {
    minHeight: 44,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    marginBottom: Spacing.three,
  },
  multiline: {
    minHeight: 100,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    marginVertical: Spacing.three,
  },
  consentText: {
    flex: 1,
  },
  errorText: {
    color: '#C2273D',
    marginBottom: Spacing.two,
  },
  submitButton: {
    minHeight: 44,
    borderRadius: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  submitLabel: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  confirmationTitle: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  confirmationText: {
    textAlign: 'center',
  },
});
