/**
 * Écran de scan QR : utilise la caméra arrière pour lire un QR code,
 * extrait une URL et l’analyse via l’API mobile.
 */

import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from 'expo-camera';
import { analyzeValue, reportAnalysis } from '../api';
import { addLocalHistoryEntry, markLocalEntryReported } from '../storage';
import { colors, spacing } from '../theme';
import type { AnalysisResult } from '../types';
import { ResultCard } from '../components/ResultCard';

function looksLikeUrl(value: string): boolean {
  return /^https?:\/\/\S+/i.test(value) || /^\S+\.\S{2,}\/\S*/i.test(value);
}

function buildPreview(value: string): string {
  const singleLine = value.replace(/\s+/g, ' ').trim();
  return singleLine.length > 80 ? `${singleLine.slice(0, 80)}…` : singleLine;
}

export function QrScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [reported, setReported] = useState(false);

  const handleBarcodeScanned = useCallback(
    async ({ data }: BarcodeScanningResult) => {
      if (!scanning || loading) return;
      setScanning(false);
      setLoading(true);
      setError(null);
      setResult(null);
      setReported(false);

      try {
        const trimmed = data.trim();
        if (trimmed.length === 0) {
          throw new Error('Le QR code est vide.');
        }
        if (!looksLikeUrl(trimmed)) {
          throw new Error('Le QR code ne contient pas de lien reconnu.');
        }

        const normalized = /^https?:\/\//i.test(trimmed)
          ? trimmed
          : `https://${trimmed}`;

        const analysis = await analyzeValue(normalized, 'url');
        setResult(analysis);
        await addLocalHistoryEntry({
          analysisId: analysis.analysisId,
          inputType:  analysis.inputType,
          preview:    buildPreview(normalized),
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
    [scanning, loading],
  );

  const handleReport = async () => {
    if (result === null) return;
    await reportAnalysis(result.analysisId);
    await markLocalEntryReported(result.analysisId);
    setReported(true);
  };

  const handleScanAgain = () => {
    setScanning(true);
    setResult(null);
    setError(null);
    setReported(false);
  };

  if (permission === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.hint}>Initialisation de la caméra…</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Accès à la caméra</Text>
        <Text style={styles.hint}>
          Le scan QR nécessite l’autorisation d’utiliser la caméra de votre téléphone.
        </Text>
        <Pressable style={styles.actionButton} onPress={requestPermission}>
          <Text style={styles.actionButtonText}>Autoriser la caméra</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanning ? handleBarcodeScanned : undefined}
      />

      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.reticle}>
          <View style={[styles.corner, styles.cornerTopLeft]} />
          <View style={[styles.corner, styles.cornerTopRight]} />
          <View style={[styles.corner, styles.cornerBottomLeft]} />
          <View style={[styles.corner, styles.cornerBottomRight]} />
        </View>
        <Text style={styles.overlayHint}>
          Placez un QR code dans le cadre pour l’analyser.
        </Text>
      </View>

      {(error !== null || result !== null || loading) && (
        <View style={styles.panel}>
          {loading && (
            <View style={styles.center}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.hint}>Analyse du lien…</Text>
            </View>
          )}

          {error !== null && (
            <>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.actionButton} onPress={handleScanAgain}>
                <Text style={styles.actionButtonText}>Scanner à nouveau</Text>
              </Pressable>
            </>
          )}

          {result !== null && (
            <ScrollView style={styles.resultScroll}>
              <ResultCard result={result} reported={reported} onReport={handleReport} />
              <Pressable
                style={[styles.actionButton, styles.secondaryButton]}
                onPress={handleScanAgain}
              >
                <Text style={styles.secondaryButtonText}>Scanner un autre QR code</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}

const RETICLE_SIZE = 220;
const CORNER_LENGTH = 28;
const CORNER_THICKNESS = 4;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  camera: {
    ...StyleSheet.absoluteFill,
  },
  center: {
    alignItems:     'center',
    flex:           1,
    gap:            spacing.sm,
    justifyContent: 'center',
    padding:        spacing.md,
  },
  title: {
    color:      colors.text,
    fontSize:   20,
    fontWeight: '800',
    textAlign:  'center',
  },
  hint: {
    color:      colors.textMuted,
    fontSize:   14,
    lineHeight: 20,
    textAlign:  'center',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems:     'center',
    justifyContent: 'center',
  },
  reticle: {
    height: RETICLE_SIZE,
    width:  RETICLE_SIZE,
  },
  corner: {
    borderColor: colors.white,
    height:      CORNER_LENGTH,
    position:    'absolute',
    width:       CORNER_LENGTH,
  },
  cornerTopLeft: {
    borderLeftWidth:  CORNER_THICKNESS,
    borderTopWidth:   CORNER_THICKNESS,
    left:             0,
    top:              0,
    borderTopLeftRadius: 8,
  },
  cornerTopRight: {
    borderRightWidth: CORNER_THICKNESS,
    borderTopWidth:   CORNER_THICKNESS,
    right:            0,
    top:              0,
    borderTopRightRadius: 8,
  },
  cornerBottomLeft: {
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth:   CORNER_THICKNESS,
    bottom:            0,
    left:              0,
    borderBottomLeftRadius: 8,
  },
  cornerBottomRight: {
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth:  CORNER_THICKNESS,
    bottom:            0,
    right:             0,
    borderBottomRightRadius: 8,
  },
  overlayHint: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius:    8,
    color:           colors.white,
    fontSize:        13,
    marginTop:       spacing.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  panel: {
    backgroundColor: colors.surface,
    borderTopColor:  colors.border,
    borderTopWidth:  1,
    bottom:          0,
    left:            0,
    maxHeight:       '45%',
    padding:         spacing.md,
    position:        'absolute',
    right:           0,
  },
  resultScroll: {
    flex: 1,
  },
  errorText: {
    color:      colors.risk.critical,
    fontSize:   15,
    lineHeight: 22,
    textAlign:  'center',
  },
  actionButton: {
    alignItems:      'center',
    backgroundColor: colors.primary,
    borderRadius:    12,
    marginTop:       spacing.md,
    paddingVertical: spacing.md,
  },
  actionButtonText: {
    color:      colors.white,
    fontSize:   15,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: colors.surfaceAlt,
    borderColor:     colors.border,
    borderWidth:     1,
  },
  secondaryButtonText: {
    color:      colors.text,
    fontSize:   15,
    fontWeight: '700',
  },
});
