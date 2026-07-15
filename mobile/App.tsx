/**
 * Anti-Pépins mobile — racine de l'app.
 *
 * Navigation par onglets volontairement manuelle (état React) pour garder le
 * MVP sans dépendance de navigation ; à migrer vers expo-router quand l'app
 * gagnera des écrans (Phase 2+ du plan, voir ../PLAN_APP_MOBILE.md).
 */

import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useShareIntent } from 'expo-share-intent';
import { AnalyzeScreen } from './src/screens/AnalyzeScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { QrScanScreen } from './src/screens/QrScanScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { UpdateRequiredScreen } from './src/screens/UpdateRequiredScreen';
import { useRemoteConfig } from './src/hooks/useRemoteConfig';
import { colors, spacing } from './src/theme';
import { CallProtectionScreen } from './src/screens/CallProtectionScreen';
import { syncCallBlacklist } from './src/blacklist-sync';
import { registerCallBlacklistSync } from './src/tasks/call-blacklist-sync';

type Tab = 'analyze' | 'scan' | 'history' | 'call-protection' | 'settings';

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'analyze',        label: 'Analyser',   icon: '🔍' },
  { id: 'scan',           label: 'Scanner',    icon: '📷' },
  { id: 'history',        label: 'Historique', icon: '🕘' },
  { id: 'call-protection', label: 'Protection', icon: '🛡️' },
  { id: 'settings',       label: 'Réglages',   icon: '⚙️' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('analyze');
  const [historyVisits, setHistoryVisits] = useState(0);
  const [sharedValue, setSharedValue] = useState<string | null>(null);
  const { config, updateRequired, currentVersion } = useRemoteConfig();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent();

  // Texte/lien partagé depuis une autre app : basculer sur Analyser avec la
  // valeur préremplie (analyse lancée automatiquement par l'écran).
  useEffect(() => {
    if (!hasShareIntent) return;
    const value = shareIntent.webUrl ?? shareIntent.text;
    if (typeof value === 'string' && value.trim().length > 0) {
      setSharedValue(value.trim());
      setActiveTab('analyze');
    }
    resetShareIntent();
  }, [hasShareIntent, shareIntent, resetShareIntent]);

  // Synchroniser la blacklist des numéros au démarrage pour le Call Screening
  useEffect(() => {
    syncCallBlacklist();
    registerCallBlacklistSync().catch(console.error);
  }, []);

  const handleTabPress = (tab: Tab) => {
    if (tab === 'history') setHistoryVisits((count) => count + 1);
    setActiveTab(tab);
  };

  if (updateRequired) {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar style="light" />
        <UpdateRequiredScreen
          currentVersion={currentVersion}
          minAppVersion={config!.minAppVersion}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />

      <View style={styles.content}>
        {activeTab === 'analyze' && (
          <AnalyzeScreen
            features={config?.features}
            sharedValue={sharedValue}
            onSharedValueConsumed={() => setSharedValue(null)}
          />
        )}
        {activeTab === 'scan' && <QrScanScreen />}
        {activeTab === 'history' && <HistoryScreen refreshKey={historyVisits} />}
        {activeTab === 'call-protection' && <CallProtectionScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </View>

      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Pressable
              key={tab.id}
              style={styles.tabButton}
              onPress={() => handleTabPress(tab.id)}
            >
              <Text style={styles.tabIcon}>{tab.icon}</Text>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.background,
    flex:            1,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor:  colors.border,
    borderTopWidth:  1,
    flexDirection:   'row',
    paddingBottom:   spacing.sm,
    paddingTop:      spacing.sm,
  },
  tabButton: {
    alignItems: 'center',
    flex:       1,
    gap:        2,
  },
  tabIcon: {
    fontSize: 18,
  },
  tabLabel: {
    color:    colors.textMuted,
    fontSize: 11,
  },
  tabLabelActive: {
    color:      colors.primary,
    fontWeight: '700',
  },
});
