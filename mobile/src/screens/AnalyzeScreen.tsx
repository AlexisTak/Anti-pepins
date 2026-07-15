/**
 * Écran principal : coller un lien, un message, un e-mail ou un numéro,
 * choisir le type (ou laisser la détection auto côté serveur) et analyser.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { analyzeValue, reportAnalysis } from '../api';
import { addLocalHistoryEntry, markLocalEntryReported } from '../storage';
import { colors, spacing } from '../theme';
import type { AnalysisResult, AnalyzableType } from '../types';
import type { MobileConfigFeatures } from '@anti-pepins/shared';
import { ResultCard } from '../components/ResultCard';

interface AnalyzeScreenProps {
  features?: MobileConfigFeatures;
  /** Contenu reçu via le partage système (share intent) — analysé automatiquement. */
  sharedValue?: string | null;
  /** Appelé une fois le contenu partagé pris en compte (évite les relances). */
  onSharedValueConsumed?: () => void;
}

const TYPE_OPTIONS: Array<{ value: AnalyzableType | undefined; label: string }> = [
  { value: undefined, label: 'Auto' },
  { value: 'url',     label: 'Lien' },
  { value: 'message', label: 'Message' },
  { value: 'email',   label: 'E-mail' },
  { value: 'phone',   label: 'Téléphone' },
];

function buildPreview(value: string): string {
  const singleLine = value.replace(/\s+/g, ' ').trim();
  return singleLine.length > 80 ? `${singleLine.slice(0, 80)}…` : singleLine;
}

export function AnalyzeScreen({
  features,
  sharedValue,
  onSharedValueConsumed,
}: AnalyzeScreenProps) {
  const [value, setValue] = useState('');
  const [selectedType, setSelectedType] = useState<AnalyzableType | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [reported, setReported] = useState(false);

  const analyzeEnabled = features?.analyze !== false;

  const runAnalysis = useCallback(
    async (input: string, type: AnalyzableType | undefined) => {
      const trimmed = input.trim();
      if (trimmed.length === 0 || !analyzeEnabled) return;
      Keyboard.dismiss();
      setLoading(true);
      setError(null);
      setResult(null);
      setReported(false);

      try {
        const analysis = await analyzeValue(trimmed, type);
        setResult(analysis);
        await addLocalHistoryEntry({
          analysisId: analysis.analysisId,
          inputType:  analysis.inputType,
          preview:    buildPreview(trimmed),
          score:      analysis.score,
          risk:       analysis.risk,
          analyzedAt: new Date().toISOString(),
          reported:   false,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
      } finally {
        setLoading(false);
      }
    },
    [analyzeEnabled],
  );

  // Contenu partagé depuis une autre app (share intent) : préremplir et
  // analyser immédiatement — c'est le geste clé "partage → verdict < 5 s".
  useEffect(() => {
    if (sharedValue == null || sharedValue.trim().length === 0) return;
    setValue(sharedValue);
    setSelectedType(undefined);
    onSharedValueConsumed?.();
    void runAnalysis(sharedValue, undefined);
  }, [sharedValue, onSharedValueConsumed, runAnalysis]);

  const handleAnalyze = async () => {
    if (loading) return;
    await runAnalysis(value, selectedType);
  };

  const handleReport = async () => {
    if (result === null) return;
    await reportAnalysis(result.analysisId);
    await markLocalEntryReported(result.analysisId);
    setReported(true);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Vérifier un contenu suspect</Text>
        <Text style={styles.subtitle}>
          Collez un lien, un SMS, un e-mail ou un numéro de téléphone. Aucune donnée
          n’est conservée sur votre appareil sans votre accord.
        </Text>

        <View style={styles.typeRow}>
          {TYPE_OPTIONS.map((option) => {
            const isActive = option.value === selectedType;
            return (
              <Pressable
                key={option.label}
                style={[styles.typeChip, isActive && styles.typeChipActive]}
                onPress={() => setSelectedType(option.value)}
              >
                <Text style={[styles.typeChipText, isActive && styles.typeChipTextActive]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          style={styles.input}
          multiline
          placeholder="Collez ici le contenu à vérifier…"
          placeholderTextColor={colors.textMuted}
          value={value}
          onChangeText={setValue}
          autoCapitalize="none"
          autoCorrect={false}
        />

        {!analyzeEnabled && (
          <Text style={styles.disabledText}>L’analyse est temporairement désactivée. Veuillez mettre à jour l’application.</Text>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.analyzeButton,
            (pressed || loading || value.trim().length === 0 || !analyzeEnabled) && styles.analyzeButtonDim,
          ]}
          onPress={handleAnalyze}
          disabled={loading || value.trim().length === 0 || !analyzeEnabled}
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.analyzeButtonText}>Analyser</Text>
          )}
        </Pressable>

        {error !== null && <Text style={styles.errorText}>{error}</Text>}

        {result !== null && (
          <ResultCard result={result} reported={reported} onReport={handleReport} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    gap:     spacing.md,
    padding: spacing.md,
  },
  title: {
    color:      colors.text,
    fontSize:   22,
    fontWeight: '800',
  },
  subtitle: {
    color:      colors.textMuted,
    fontSize:   14,
    lineHeight: 20,
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           spacing.sm,
  },
  typeChip: {
    backgroundColor:   colors.surfaceAlt,
    borderColor:       colors.border,
    borderRadius:      999,
    borderWidth:       1,
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.xs + 2,
  },
  typeChipActive: {
    backgroundColor: colors.primary,
    borderColor:     colors.primary,
  },
  typeChipText: {
    color:    colors.textMuted,
    fontSize: 13,
  },
  typeChipTextActive: {
    color:      colors.white,
    fontWeight: '700',
  },
  input: {
    backgroundColor:   colors.surface,
    borderColor:       colors.border,
    borderRadius:      12,
    borderWidth:       1,
    color:             colors.text,
    fontSize:          15,
    minHeight:         120,
    padding:           spacing.md,
    textAlignVertical: 'top',
  },
  analyzeButton: {
    alignItems:      'center',
    backgroundColor: colors.primary,
    borderRadius:    12,
    paddingVertical: spacing.md,
  },
  analyzeButtonDim: {
    opacity: 0.6,
  },
  analyzeButtonText: {
    color:      colors.white,
    fontSize:   16,
    fontWeight: '700',
  },
  errorText: {
    color: colors.risk.critical,
  },
  disabledText: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});
