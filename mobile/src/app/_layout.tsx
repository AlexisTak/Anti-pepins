import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { ShareIntentProvider } from 'expo-share-intent';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { useShareIntentRedirect } from '@/features/analyze/use-share-intent-redirect';
import { DATABASE_NAME, migrateDatabase } from '@/db/schema';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // L'historique local (SQLite) et la config ne changent pas entre deux
      // lectures rapprochées — évite une relecture disque à chaque focus d'écran.
      staleTime: 30_000,
    },
  },
});

function Navigation() {
  useShareIntentRedirect();
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
      <QueryClientProvider client={queryClient}>
        <ShareIntentProvider>
          <Navigation />
        </ShareIntentProvider>
      </QueryClientProvider>
    </SQLiteProvider>
  );
}
