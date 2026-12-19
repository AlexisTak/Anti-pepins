import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useShareIntentContext } from 'expo-share-intent';
import { stageAnalysis } from './pending-analysis';

// "Partager -> Anti-Pépins" depuis Google Messages (lot C, plan_mobile.md section 8) :
// dès qu'un texte partagé arrive, on saute directement à l'écran Résultat, comme si
// l'utilisateur l'avait collé et avait appuyé sur Analyser.
export function useShareIntentRedirect() {
  const router = useRouter();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();

  useEffect(() => {
    if (!hasShareIntent || !shareIntent.text?.trim()) return;

    const id = stageAnalysis(shareIntent.text);
    resetShareIntent();
    router.push({ pathname: '/result', params: { id } });
  }, [hasShareIntent, shareIntent.text, resetShareIntent, router]);
}
