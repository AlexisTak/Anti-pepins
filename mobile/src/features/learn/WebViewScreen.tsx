import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { LEARN_HUB_URL } from '@/domain/learn-links';
import { Spacing } from '@/ui/theme';
import { ThemedView } from '@/ui/themed-view';
import { useTheme } from '@/ui/use-theme';

/** Fiches pédagogiques, quiz et aide : contenu du site en WebView pour la V1
 * (plan_mobile.md lot F — contenu natif prévu en V2). */
export function WebViewScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { url } = useLocalSearchParams<{ url?: string }>();
  const [loading, setLoading] = useState(true);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            hitSlop={8}
          >
            <Ionicons name="close" size={26} color={theme.text} />
          </Pressable>
        </View>

        <View style={styles.webviewContainer}>
          <WebView
            source={{ uri: url || LEARN_HUB_URL }}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            style={styles.webview}
          />
          {loading && (
            <View style={styles.loadingOverlay} pointerEvents="none">
              <ActivityIndicator size="large" />
            </View>
          )}
        </View>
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  webviewContainer: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
