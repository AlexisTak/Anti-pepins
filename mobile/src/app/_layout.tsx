import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { ShareIntentProvider } from 'expo-share-intent';
import { StatusBar } from 'expo-status-bar';

import { useShareIntentRedirect } from '@/features/analyze/use-share-intent-redirect';
import { useResolvedColorScheme } from '@/ui/use-color-scheme-preference';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Évite de recharger la configuration entre deux ouvertures rapprochées.
      staleTime: 30_000,
    },
  },
});

function Navigation() {
  useShareIntentRedirect();
  const colorScheme = useResolvedColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ShareIntentProvider>
        <Navigation />
      </ShareIntentProvider>
    </QueryClientProvider>
  );
}
