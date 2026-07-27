// app/detecteur-arnaque/page.tsx
// Page pilier du cocon sémantique. Contenu et JSON-LD : lib/seo/cocon/.

import type { Metadata } from 'next';
import { CoconPageView } from '@/components/cocon/CoconPageView';
import { buildCoconMetadata, requireCoconPage } from '@/lib/seo/cocon';

const PAGE = requireCoconPage('detecteur-arnaque');

export const metadata: Metadata = buildCoconMetadata(PAGE);

export default function DetecteurArnaquePage(): React.JSX.Element {
  return <CoconPageView page={PAGE} />;
}
